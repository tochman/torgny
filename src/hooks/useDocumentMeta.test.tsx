import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { type DocumentMeta, useDocumentMeta } from './useDocumentMeta';

describe('useDocumentMeta', () => {
  beforeEach(() => {
    document.head.innerHTML = '<meta name="description" content="Default description">';
    document.title = 'Torgny';
    document.documentElement.setAttribute('lang', 'sv');
  });

  it('sets title, lang, description, canonical and Open Graph tags, then restores them', () => {
    const { unmount } = renderHook(() =>
      useDocumentMeta({
        title: 'Liberal democracy – Torgny',
        lang: 'en',
        description: 'A summary',
        canonicalUrl: 'https://torgny.example/articles/liberal-democracy',
        ogLocale: 'en_GB',
      }),
    );

    expect(document.title).toBe('Liberal democracy – Torgny');
    expect(document.documentElement).toHaveAttribute('lang', 'en');
    expect(document.head.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      'A summary',
    );
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://torgny.example/articles/liberal-democracy',
    );
    expect(document.head.querySelector('meta[property="og:title"]')).toHaveAttribute(
      'content',
      'Liberal democracy – Torgny',
    );
    expect(document.head.querySelector('meta[property="og:url"]')).toHaveAttribute(
      'content',
      'https://torgny.example/articles/liberal-democracy',
    );

    unmount();

    expect(document.title).toBe('Torgny');
    expect(document.documentElement).toHaveAttribute('lang', 'sv');
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
    expect(document.head.querySelector('meta[property="og:title"]')).toBeNull();
    expect(document.head.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      'Default description',
    );
  });

  it('leaves tags it was not given untouched', () => {
    const { unmount } = renderHook(() => useDocumentMeta({ title: 'Only title', lang: 'sv' }));
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
    expect(document.head.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      'Default description',
    );
    unmount();
  });

  it('removes the lang attribute again when there was none before', () => {
    document.documentElement.removeAttribute('lang');
    const { unmount } = renderHook(() => useDocumentMeta({ title: 'T', lang: 'en' }));
    expect(document.documentElement).toHaveAttribute('lang', 'en');
    unmount();
    expect(document.documentElement).not.toHaveAttribute('lang');
  });

  it('leaves <html lang> to the language provider when no lang is given (FR5.3)', () => {
    document.documentElement.setAttribute('lang', 'en');
    const { unmount } = renderHook(() => useDocumentMeta({ title: 'Sektion' }));
    expect(document.title).toBe('Sektion');
    expect(document.documentElement).toHaveAttribute('lang', 'en');
    unmount();
    expect(document.documentElement).toHaveAttribute('lang', 'en');
  });

  it('has one alternate for each language, also over those from the server, and none on the next page (translations FR3.6)', () => {
    document.head.innerHTML = `
      <link rel="alternate" hreflang="sv" href="https://torgny.example/articles/varmen" data-preview />
      <link rel="alternate" hreflang="en" href="https://torgny.example/articles/the-heat" data-preview />`;
    const read = () =>
      [...document.head.querySelectorAll('link[rel="alternate"]')].map((tag) => [
        tag.getAttribute('hreflang'),
        tag.getAttribute('href'),
      ]);
    const alternates = {
      sv: 'https://torgny.example/articles/a',
      en: 'https://torgny.example/articles/b',
    };
    const { rerender } = renderHook((meta: DocumentMeta) => useDocumentMeta(meta), {
      initialProps: { title: 'A', alternates } as DocumentMeta,
    });
    expect(read()).toEqual(Object.entries(alternates));
    rerender({ title: 'Nästa sida' });
    expect(read()).toEqual([]);
  });

  it('leaves nothing of the first page from the server on the next one (US-0111)', () => {
    document.head.innerHTML = `<title>Första – Torgny</title>
      <meta name="description" content="Första" data-preview />
      <link rel="canonical" href="https://torgny.example/articles/forsta" data-preview />
      <meta property="og:title" content="Sponsrat: Första" data-preview />
      <meta property="og:image" content="https://torgny.example/a.jpg" data-preview />`;

    const first = renderHook(() =>
      useDocumentMeta({ title: 'Första – Torgny', ogTitle: 'Sponsrat: Första' }),
    );
    const ogTitles = () =>
      [...document.head.querySelectorAll('meta[property="og:title"]')].map((tag) =>
        tag.getAttribute('content'),
      );
    expect(ogTitles()).toEqual(['Sponsrat: Första']);
    expect(document.head.querySelector('meta[property="og:image"]')).not.toBeNull();

    first.unmount();
    expect(document.title).toBe('Torgny');
    expect(document.head.innerHTML).not.toMatch(/Första|forsta|a\.jpg/);

    renderHook(() => useDocumentMeta({ title: 'Andra – Torgny' }));
    expect(document.title).toBe('Andra – Torgny');
    expect(ogTitles()).toEqual(['Andra – Torgny']);
  });
});
