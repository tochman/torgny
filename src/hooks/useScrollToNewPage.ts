import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/** The element a hash such as `#kontakt` names, if it is on the page. */
function sectionOf(hash: string): HTMLElement | null {
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    // Not a valid address fragment: there is no such section.
    return null;
  }
}

/**
 * Shows a new page from its top, or from the section named in the address. A changed query
 * string on the same page does not scroll. Back and forward are left to the browser, which
 * remembers where the reader was.
 */
export function useScrollToNewPage(): void {
  // `key` is new for every followed link, also one to the section the reader came from.
  const { pathname, hash, key } = useLocation();
  const navigationType = useNavigationType();
  const shownPath = useRef<string | null>(null);

  useLayoutEffect(() => {
    const isFirstPage = shownPath.current === null;
    const isNewPage = shownPath.current !== pathname;
    shownPath.current = pathname;
    // The first page also counts as POP, but when it arrives from a link to a section the
    // browser has already looked for that section, before the page was drawn.
    if (navigationType === 'POP' && !(isFirstPage && hash)) return;

    const section = hash ? sectionOf(hash) : null;
    if (section) {
      section.scrollIntoView();
      // Keyboard and screen reader users go on from the section, not from the link.
      section.focus({ preventScroll: true });
    } else if (isNewPage) {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash, key, navigationType]);
}
