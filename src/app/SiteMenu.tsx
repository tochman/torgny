import { type KeyboardEvent, type RefObject, useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { ComingSoonCaption, ComingSoonControl } from '../components/ComingSoonControl';
import { useT } from '../i18n/language';
import { LanguageSwitch } from './LanguageSwitch';
import { NAV_ITEMS, WORDMARK_URL } from './navigation';

export interface SiteMenuProps {
  open: boolean;
  onClose: () => void;
  /** The menu button, which gets focus back when the menu closes (FR4.3). */
  returnFocusTo: RefObject<HTMLButtonElement | null>;
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

function focusables(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(FOCUSABLE)];
}

/** Keeps Tab and Shift+Tab inside the open menu (FR4.3). */
function trapTab(event: KeyboardEvent<HTMLDialogElement>) {
  const items = focusables(event.currentTarget);
  const first = items[0];
  const last = items[items.length - 1];
  if (!first || !last) return;
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/**
 * Full-height menu below desktop width (FR4.2): a native modal dialog, so the page
 * behind is inert. Focus moves to the first section on open and back to the menu
 * button on close; Esc or the close button closes it (FR4.3).
 */
export function SiteMenu({ open, onClose, returnFocusTo }: SiteMenuProps) {
  const t = useT();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      dialog.querySelector<HTMLElement>('nav a')?.focus();
    } else if (!open && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
      returnFocusTo.current?.focus();
    }
  }, [open, returnFocusTo]);

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    } else if (event.key === 'Tab') {
      trapTab(event);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label={t('header.menu')}
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="surface-dark m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-ink p-0 text-paper backdrop:bg-ink/60 md:ml-auto md:w-[26rem]"
      data-testid="site-menu"
    >
      <div className="flex h-16 items-center gap-2.5 pr-3 pl-4">
        <img src={WORDMARK_URL} alt="" width={137} height={34} className="mr-auto h-8.5 w-auto" />
        <button
          type="button"
          onClick={onClose}
          aria-label={t('header.closeMenu')}
          className="flex h-11 w-11 items-center justify-center border-2 border-paper text-paper"
          data-testid="menu-close"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
            <path d="M5 5l14 14M19 5 5 19" />
          </svg>
        </button>
      </div>
      <nav aria-label={t('header.mainMenu')} className="flex flex-col px-4 pt-2">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onClose}
            className="group flex min-h-14.5 items-center gap-3 border-b border-dark-divider text-4xl font-black tracking-tight text-paper no-underline"
            data-testid={`menu-${item.testId}`}
          >
            {({ isActive }) => (
              <>
                {t(item.labelKey)}
                {isActive && <span aria-hidden="true" className="h-1.5 w-5.5 bg-accent" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="flex flex-col gap-4.5 px-4 py-6">
        <div className="flex items-center gap-3.5">
          <span className="text-base font-bold" aria-hidden="true">
            {t('language.group')}
          </span>
          <LanguageSwitch variant="long" testId="menu-language-switch" />
        </div>
        <div className="flex flex-wrap gap-2.5">
          <ComingSoonControl label={t('control.subscribe')} variant="filled" caption="shared" />
          <ComingSoonControl label={t('control.search')} variant="outline" caption="shared" />
          <ComingSoonControl label={t('control.account')} variant="outline" caption="shared" />
        </div>
        <ComingSoonCaption />
        <span className="text-md font-bold">
          {t('footer.about')} <span className="text-sm font-semibold text-on-dark-muted">· {t('comingSoon')}</span>
        </span>
      </div>
    </dialog>
  );
}
