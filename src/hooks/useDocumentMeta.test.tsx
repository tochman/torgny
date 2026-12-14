import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useDocumentMeta } from './useDocumentMeta';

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
});
