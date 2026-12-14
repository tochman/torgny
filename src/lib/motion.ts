// Motion helpers (FR10). CSS keeps movement behind `motion-safe:` and the global
// reduced-motion reset; these helpers make the same choice for class lists and
// JavaScript-driven effects, so nothing moves when the reader asks for less motion.
import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

function mediaQuery(): MediaQueryList | null {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(QUERY)
    : null;
}

export function prefersReducedMotion(): boolean {
  return mediaQuery()?.matches ?? false;
}

function subscribe(onChange: () => void): () => void {
  const query = mediaQuery();
  query?.addEventListener('change', onChange);
  return () => query?.removeEventListener('change', onChange);
}

/** Whether the reader's device asks for reduced motion, updated live (FR10.3). */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, prefersReducedMotion, () => false);
}

/** Underline on hover and focus for links and chips (FR10.1). */
export const LINK_HOVER =
  'underline-offset-4 decoration-accent decoration-3 transition-colors duration-150 hover:underline focus-visible:underline';

/** The headline inside a card is underlined in orange when the card is hovered or focused. */
export const CARD_HEADLINE_HOVER =
  'decoration-accent decoration-3 underline-offset-4 group-hover:underline group-focus-visible:underline';

const CARD_BASE = 'group block transition-[box-shadow,transform] duration-200 ease-out-torgny hover:shadow-lift focus-visible:shadow-lift';
const CARD_LIFT = 'hover:-translate-y-1.5 focus-visible:-translate-y-1.5';

/** Card hover: a tinted shadow, plus a 6 px lift unless reduced motion is on (FR10.2, FR10.3). */
export function cardMotion(reducedMotion: boolean): string {
  return reducedMotion ? CARD_BASE : `${CARD_BASE} ${CARD_LIFT}`;
}

/** "Läs mer →" arrows nudge on hover; no movement under reduced motion. */
export function arrowMotion(reducedMotion: boolean): string {
  return reducedMotion
    ? 'inline-block'
    : 'inline-block transition-transform duration-150 group-hover:translate-x-1 group-focus-visible:translate-x-1';
}

export interface RevealPart {
  text: string;
  className: string;
  style?: { animationDelay: string };
}

/**
 * Splits a headline into word groups that rise and fade in once on load (FR10.2).
 * Under reduced motion the headline is one plain part, shown at once.
 */
export function revealParts(headline: string, reducedMotion: boolean, groupSize = 2): RevealPart[] {
  if (reducedMotion) return [{ text: headline, className: '' }];
  // One part per word, so lines still wrap between words; words in a group share a delay.
  // Callers put a space between parts.
  return headline
    .split(/\s+/)
    .filter(Boolean)
    .map((word, index) => ({
      text: word,
      className: 'inline-block animate-reveal',
      style: { animationDelay: `${Math.floor(index / groupSize) * 80}ms` },
    }));
}
