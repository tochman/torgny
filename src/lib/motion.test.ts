import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { stubReducedMotion } from '../test/render';
import { arrowMotion, cardMotion, prefersReducedMotion, revealParts, useReducedMotion } from './motion';

const originalMatchMedia = window.matchMedia;

describe('motion helpers (FR10)', () => {
  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it('cards lift on hover normally and keep only the shadow under reduced motion', () => {
    expect(cardMotion(false)).toMatch(/hover:-translate-y-1\.5/);
    expect(cardMotion(false)).toMatch(/hover:shadow-lift/);
    expect(cardMotion(true)).not.toMatch(/translate/);
    expect(cardMotion(true)).toMatch(/hover:shadow-lift/);
    expect(arrowMotion(true)).not.toMatch(/translate/);
    expect(arrowMotion(false)).toMatch(/translate-x-1/);
  });

  it('reveals the headline in word groups, or shows it at once under reduced motion', () => {
    const parts = revealParts('Europas energipolitik kräver nya prioriteringar', false);
    expect(parts.map((part) => part.text).join(' ')).toBe('Europas energipolitik kräver nya prioriteringar');
    expect(parts).toHaveLength(5);
    expect(parts.map((part) => part.style?.animationDelay)).toEqual(['0ms', '0ms', '80ms', '80ms', '160ms']);
    expect(parts[0]?.className).toContain('animate-reveal');

    expect(revealParts('Europas energipolitik', true)).toEqual([{ text: 'Europas energipolitik', className: '' }]);
  });

  it('reads the reduced-motion media query', () => {
    stubReducedMotion(true);
    expect(prefersReducedMotion()).toBe(true);
    expect(renderHook(() => useReducedMotion()).result.current).toBe(true);

    stubReducedMotion(false);
    expect(prefersReducedMotion()).toBe(false);
  });

  it('assumes motion is fine when matchMedia is unavailable', () => {
    // @ts-expect-error simulating an environment without matchMedia
    window.matchMedia = undefined;
    expect(prefersReducedMotion()).toBe(false);
  });
});
