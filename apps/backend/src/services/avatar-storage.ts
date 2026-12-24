import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { AppError } from '../utils/app-error.js';

const SIZE = 256;
const MAX_PIXELS = 25_000_000;
const KEY = /^[0-9a-f-]{36}\.webp$/;

export interface AvatarStorage {
  save(upload: Buffer): Promise<string>;
  read(key: string): Promise<Buffer | undefined>;
  remove(key: string): Promise<void>;
}

const ascii = (buffer: Buffer, start: number, end: number) => buffer.toString('latin1', start, end);

/** Real file signature; the declared type and any file name are ignored. */
function signature(buffer: Buffer): 'jpeg' | 'png' | 'webp' | undefined {
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpeg';
  if (ascii(buffer, 0, 8) === '\x89PNG\r\n\x1a\n') return 'png';
  if (ascii(buffer, 0, 4) === 'RIFF' && ascii(buffer, 8, 12) === 'WEBP') return 'webp';
  return undefined;
}

export function createAvatarStorage(directory: string): AvatarStorage {
  const root = resolve(directory);
  const application = fileURLToPath(new URL('../../../..', import.meta.url));
  if (!relative(application, root).startsWith('..')) {
    throw new Error('UPLOAD_DIR must be outside the application directory');
  }
  const pathOf = (key: string) => {
    if (!KEY.test(key)) throw new Error('Invalid avatar key');
    return join(root, key);
  };

  return {
    /** Re-encodes to a small WebP, which drops EXIF and anything hidden in the file. */
    async save(upload) {
      const format = signature(upload);
      const invalid = () =>
        new AppError(400, 'VALIDATION_FAILED', 'The image is not acceptable.', {
          file: ['must be a valid JPEG, PNG or WebP image'],
        });
      if (!format) throw invalid();
      let image: Buffer;
      try {
        const input = sharp(upload, { limitInputPixels: MAX_PIXELS, failOn: 'error' });
        if ((await input.metadata()).format !== format) throw invalid();
        image = await input
          .rotate()
          .resize(SIZE, SIZE, { fit: 'cover' })
          .webp({ quality: 82 })
          .toBuffer();
      } catch {
        throw invalid();
      }
      const key = `${randomUUID()}.webp`;
      await mkdir(root, { recursive: true, mode: 0o750 });
      await writeFile(pathOf(key), image, { flag: 'wx', mode: 0o640 });
      return key;
    },
    read: (key) => readFile(pathOf(key)).catch(() => undefined),
    remove: (key) => unlink(pathOf(key)).catch(() => undefined),
  };
}
