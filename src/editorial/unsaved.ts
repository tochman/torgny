// Warns before an editor leaves unsaved changes (FR3.6): by a link, the browser's back and forward
// buttons, signing out, reloading, or closing the tab.
//
// React Router's own useBlocker needs another kind of router than the site has, so this listens to
// the browser. It relies on one thing in the router: the number `idx` that it keeps in
// history.state, which tells how far the browser has moved. Tested in cypress/e2e/editor.cy.ts.
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { setBackGuard } from '../lib/backGuard';
import { useTexts } from './texts';

let unsaved = false;

/** Asks if there are unsaved changes. True when it is fine to go on. */
export function mayLeave(question: string): boolean {
  if (unsaved && !window.confirm(question)) return false;
  unsaved = false;
  return true;
}

const historyIndex = (): number | undefined => {
  const index = (window.history.state as { idx?: unknown } | null)?.idx;
  return typeof index === 'number' ? index : undefined;
};

export function useUnsavedWarning(hasUnsaved: boolean): void {
  const { text } = useTexts();
  const { key } = useLocation();
  const question = text('tool.leave');

  useEffect(() => {
    unsaved = hasUnsaved;
    if (!hasUnsaved) return;

    const here = historyIndex();
    const path = window.location.pathname;
    let returning = false;

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (unsaved) event.preventDefault();
    };

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      // Links on the page itself, and links in the preview, which open in a new tab, leave nothing.
      if (!link || link.getAttribute('href')?.startsWith('#')) return;
      if (link.getAttribute('target') || link.closest('[data-opens-new-tab]')) return;
      if (mayLeave(question)) return;
      event.preventDefault();
      event.stopPropagation();
    };

    const onPopState = (event: PopStateEvent) => {
      if (returning) {
        // The browser is back on this page. The router never knew that it had left.
        returning = false;
        event.stopImmediatePropagation();
        return;
      }
      if (window.location.pathname === path || mayLeave(question)) return;
      event.stopImmediatePropagation();
      const now = historyIndex();
      const steps = here !== undefined && now !== undefined ? here - now : 1;
      returning = true;
      window.history.go(steps || 1);
    };

    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('click', onClick, true);
    setBackGuard(onPopState);
    return () => {
      unsaved = false;
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('click', onClick, true);
      setBackGuard(undefined);
    };
    // `key` changes when the first save gives the page its own address.
  }, [hasUnsaved, question, key]);
}
