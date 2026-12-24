// @vitest-environment jsdom
import type { SessionResponse } from '@atc/shared';
import { QueryClientProvider } from '@tanstack/react-query';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Markdown } from '../src/components/Markdown';
import { StageGate } from '../src/features/auth/session';
import '../src/i18n';
import { lastDays } from '../src/services/format';
import { createQueryClient, SESSION_KEY } from '../src/services/query-client';

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

describe('Markdown', () => {
  it('never lets markup or scripts from the source reach the page', () => {
    const html = renderToStaticMarkup(
      <Markdown>
        {'<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n[lien](javascript:alert(1))'}
      </Markdown>,
    );
    expect(html).toContain('lien');
    expect(html).not.toMatch(/<script|<img|onerror|javascript:/);
  });

  it('renders tables', () => {
    const html = renderToStaticMarkup(<Markdown>{'| A |\n| --- |\n| B |'}</Markdown>);
    expect(html).toContain('<td>B</td>');
  });

  it('marks Arabic text with its language and direction', () => {
    const html = renderToStaticMarkup(
      <Markdown>{'مدرج (GEN)\n\nPiste\n\n| A | B |\n| --- | --- |\n| Piste | مدرج |'}</Markdown>,
    );
    expect(html).toContain('<p lang="ar" dir="rtl">مدرج (GEN)</p>');
    expect(html).toContain('<td lang="ar" dir="rtl">مدرج</td>');
    expect(html).toContain('<p>Piste</p>');
  });
});

describe('StageGate', () => {
  let container: HTMLElement;
  let root: Root;
  beforeEach(() => {
    container = document.createElement('div');
    root = createRoot(container);
  });
  afterEach(() => act(() => root.unmount()));

  function Where() {
    const { pathname, search } = useLocation();
    return <p>{pathname + search}</p>;
  }
  function open(path: string, stage: SessionResponse['stage'], from?: string) {
    const client = createQueryClient();
    client.setQueryData(SESSION_KEY, { stage, csrfToken: null });
    const [pathname, search = ''] = path.split('?');
    act(() => {
      root.render(
        <QueryClientProvider client={client}>
          <MemoryRouter initialEntries={[{ pathname, search, state: { from } }]}>
            <Routes>
              <Route element={<StageGate stage="FULL" />}>
                <Route path="/lecons" element={<b>privé</b>} />
              </Route>
              <Route element={<StageGate stage="PENDING_2FA" />}>
                <Route path="/verification" element={<b>code</b>} />
              </Route>
              <Route path="*" element={<Where />} />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>,
      );
    });
    return container.textContent;
  }

  it.each([
    ['ANONYMOUS', '/connexion'],
    ['PENDING_2FA_SETUP', '/configuration-2fa'],
    ['PENDING_2FA', 'code'],
    ['FULL', 'privé'],
  ] as const)('a private page with a session at stage %s shows %s', (stage, shown) => {
    expect(open('/lecons', stage)).toBe(shown);
  });

  it('returns to the page asked for once the login is complete', () => {
    expect(open('/verification', 'FULL', '/signets?x=1')).toBe('/signets?x=1');
  });

  it('otherwise opens the dashboard', () => {
    expect(open('/verification', 'FULL')).toBe('/tableau-de-bord');
  });
});

it('counts days in Tunis time, today included', () => {
  // 23:30 UTC is already the next day in Tunis (UTC+1).
  expect(lastDays(3, new Date('2026-02-28T23:30:00Z'))).toEqual([
    '2026-02-27',
    '2026-02-28',
    '2026-03-01',
  ]);
});
