import { StrictMode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveStatisticsChoice } from '../lib/statisticsChoice';
import { usePublicPage } from './usePublicPage';

const pages = () =>
  (window.dataLayer ?? [])
    .map((entry) => [...(entry as IArguments)])
    .filter(([, name]) => name === 'page_view')
    .map(([, , fields]) => {
      const { page_location, page_title } = fields as Record<string, string>;
      return [page_location, page_title];
    });

/** A page with an address of its own for each test, because the module remembers the last one. */
function renderPage(path: string, title = 'EU – Torgny') {
  window.history.pushState(null, '', path);
  return renderHook(
    (props: { path: string; title: string }) =>
      usePublicPage({ title: props.title, canonicalUrl: `https://torgny.example${props.path}` }),
    { initialProps: { path, title }, wrapper: StrictMode },
  );
}

describe('usePublicPage', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_GA_MEASUREMENT_ID', 'G-TEST');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    delete window.dataLayer;
    window.history.replaceState(null, '', '/');
  });

  it('sets the title and counts once, also in StrictMode and after a change of language (FR3.1)', () => {
    saveStatisticsChoice('yes');
    const { rerender } = renderPage('/one');
    expect(document.title).toBe('EU – Torgny');
    rerender({ path: '/one', title: 'EU – Torgny in English' });
    expect(pages()).toEqual([['https://torgny.example/one', 'EU – Torgny']]);
  });

  it('counts each new page with its own title (FR3.1)', () => {
    saveStatisticsChoice('yes');
    const { rerender } = renderPage('/two');
    window.history.pushState(null, '', '/three');
    rerender({ path: '/three', title: 'Sverige – Torgny' });
    expect(pages()).toEqual([
      ['https://torgny.example/two', 'EU – Torgny'],
      ['https://torgny.example/three', 'Sverige – Torgny'],
    ]);
  });

  it('counts the open page when the visitor says yes, and not before (FR3.1, FR4.1)', () => {
    renderPage('/four');
    expect(window.dataLayer).toBeUndefined();
    act(() => saveStatisticsChoice('yes'));
    expect(pages()).toHaveLength(1);
  });

  it('counts a page that the visitor comes back to from somewhere that is not counted (FR4.3, FR4.6)', () => {
    saveStatisticsChoice('yes');
    const { unmount } = renderPage('/five');
    window.history.pushState(null, '', '/redaktion');
    unmount();
    renderPage('/five');
    expect(pages()).toHaveLength(2);
  });
});
