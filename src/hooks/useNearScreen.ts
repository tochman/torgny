import { useEffect, useState, type RefObject } from 'react';

/** How far below the screen, in pixels, an element counts as near it. */
const MARGIN = 600;

/** Every browser we support has it. Without it, content is loaded at once instead of never. */
const canObserve = () => typeof IntersectionObserver !== 'undefined';

/**
 * Whether the reader has come near an element by scrolling. Once true it stays true, so
 * what was loaded for it is kept when the reader scrolls away.
 */
export function useNearScreen(ref: RefObject<Element | null>): boolean {
  const [isNear, setIsNear] = useState(() => !canObserve());

  useEffect(() => {
    const element = ref.current;
    if (isNear || element === null) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setIsNear(true);
      },
      { rootMargin: `0px 0px ${MARGIN}px 0px` },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, isNear]);

  return isNear;
}
