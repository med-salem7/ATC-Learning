import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { UserResponse } from '@atc/shared';
import request from 'supertest';
import sharp from 'sharp';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createAvatarStorage } from '../../src/services/avatar-storage.js';
import { type Client, COOKIE, createHarness, ORIGIN, PASSWORD } from '../harness.js';

const h = createHarness();
let user: Awaited<ReturnType<typeof h.enrol>>;
beforeEach(async () => {
  await h.reset();
  user = await h.enrol('amira@example.tn');
});
afterAll(() => h.close());

const picture = (width = 400, height = 300) =>
  sharp({ create: { width, height, channels: 3, background: '#1f7a8c' } });

const upload = (client: Client, body: Buffer, type = 'image/png') =>
  request(h.app)
    .post('/api/v1/users/me/avatar')
    .set({
      Origin: ORIGIN,
      Cookie: `${COOKIE}=${client.cookie}`,
      'X-CSRF-Token': client.csrf ?? '',
      'Content-Type': type,
    })
    .send(body);

const files = () => readdirSync(h.uploadDir);

describe('profile picture', () => {
  it('is re-encoded as a small WebP without metadata, under a random name', async () => {
    const original = await picture()
      .withExif({ IFD0: { Copyright: 'PRIVATE-EXIF' } })
      .jpeg()
      .toBuffer();
    expect(original.includes('PRIVATE-EXIF')).toBe(true);
    const response = await upload(user.client, original, 'image/jpeg');
    expect(response.status).toBe(200);
    const { avatarUrl } = response.body as UserResponse;
    expect(avatarUrl).toMatch(/^\/api\/v1\/users\/me\/avatar\?v=[0-9a-f]{8}$/);

    const [name, ...others] = files();
    expect(others).toEqual([]);
    expect(name).toMatch(/^[0-9a-f-]{36}\.webp$/);
    const stored = readFileSync(join(h.uploadDir, name!));
    expect(stored.includes('PRIVATE-EXIF')).toBe(false);
    expect(await sharp(stored).metadata()).toMatchObject({
      format: 'webp',
      width: 256,
      height: 256,
    });

    const download = await user.client.get('/users/me/avatar');
    expect(download.headers).toMatchObject({
      'content-type': 'image/webp',
      'x-content-type-options': 'nosniff',
    });
  });

  it('replaces, removes and deletes the file with the account', async () => {
    const png = await picture().png().toBuffer();
    await upload(user.client, png);
    const [first] = files();
    await upload(user.client, png);
    expect(files()).toHaveLength(1);
    expect(files()).not.toContain(first);
    expect((await user.client.send('delete', '/users/me/avatar')).status).toBe(204);
    expect(files()).toEqual([]);
    expect((await user.client.get('/users/me/avatar')).status).toBe(404);

    await upload(user.client, png);
    const code = await user.code();
    await user.client.send('delete', '/users/me', { password: PASSWORD, code });
    expect(files()).toEqual([]);
  });

  it('refuses anything that is not a complete JPEG, PNG or WebP', async () => {
    const png = await picture().png().toBuffer();
    const cases: [Buffer, string][] = [
      [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>'), 'image/svg+xml'],
      [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>'), 'image/png'],
      [await picture().gif().toBuffer(), 'image/png'],
      [png.subarray(0, 60), 'image/png'],
      [Buffer.concat([png.subarray(0, 8), Buffer.from('<?php echo 1;')]), 'image/png'],
      [png, 'text/html'],
      [Buffer.alloc(0), 'image/png'],
    ];
    for (const [body, type] of cases) {
      expect((await upload(user.client, body, type)).status).toBe(400);
    }
    expect(files()).toEqual([]);
  });

  it('refuses oversized files and decompression bombs', async () => {
    const heavy = Buffer.alloc(2 * 1024 * 1024 + 1);
    expect((await upload(user.client, heavy)).status).toBe(413);
    const bomb = await picture(6_000, 5_000).png().toBuffer();
    expect(bomb.length).toBeLessThan(2 * 1024 * 1024);
    expect((await upload(user.client, bomb)).status).toBe(400);
  });

  it('needs a CSRF token and is rate limited', async () => {
    const forged = user.client.fork();
    forged.csrf = undefined;
    expect((await upload(forged, Buffer.from('x'))).status).toBe(403);
    let status = 0;
    for (let i = 0; i < 21; i += 1) {
      ({ status } = await upload(user.client, Buffer.from('x')));
    }
    expect(status).toBe(429);
  });

  it('belongs to one user', async () => {
    await upload(user.client, await picture().png().toBuffer());
    const other = await h.enrol('bilel@example.tn');
    expect((await other.client.get('/users/me/avatar')).status).toBe(404);
    expect((await other.client.send('delete', '/users/me/avatar')).status).toBe(204);
    expect(files()).toHaveLength(1);
  });

  it('leaves no file when the account is deleted during the upload', async () => {
    const image = await picture().png().toBuffer();
    const input = { password: PASSWORD, code: await user.code() };
    await Promise.all([
      user.client.fork().send('delete', '/users/me', input),
      ...Array.from({ length: 5 }, () => upload(user.client, image)),
    ]);
    expect(files()).toHaveLength(0);
  });

  it('is never stored inside the application', () => {
    expect(() => createAvatarStorage(join(process.cwd(), 'public'))).toThrow(/outside/);
  });
});
