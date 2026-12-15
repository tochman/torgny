import { useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ComingSoonCaption, ComingSoonControl } from '../components/ComingSoonControl';
import { useT } from '../i18n/language';
import { LanguageSwitch } from './LanguageSwitch';
import { NAV_ITEMS, WORDMARK_URL } from './navigation';
import { SiteMenu } from './SiteMenu';

/**
 * Site header (FR4.1, FR4.2, FR4.4): wordmark, tagline, sections with the current one
 * marked, the coming-soon controls and the language switch. Below 1280 px the
 * sections move into the menu.
 */
export function SiteHeader() {
  const t = useT();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  return (
    <header className="surface-dark bg-ink text-paper">
      <div className="mx-auto flex h-16 max-w-page items-center gap-1.5 pr-3 pl-4 md:gap-5.5 md:px-6 lg:h-26 lg:gap-4 lg:px-8">
        <Link
          to="/"
          aria-label={t('header.home')}
          className="flex shrink-0 items-center"
          data-testid="home-link"
        >
          <img
            src={WORDMARK_URL}
            alt=""
            width={202}
            height={50}
            className="h-8.5 w-auto lg:h-12.5"
          />
        </Link>
        <div
          aria-hidden="true"
          className="hidden flex-col border-l-2 border-paper pl-5 text-sm leading-tight font-bold tracking-label uppercase md:flex lg:hidden xl:flex"
          data-testid="tagline"
        >
          <span>{t('header.tagline1')}</span>
          <span>{t('header.tagline2')}</span>
          <span>{t('header.tagline3')}</span>
        </div>

        <nav
          aria-label={t('header.sectionsNav')}
          className="hidden grow justify-center gap-3 lg:flex xl:gap-4"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `pb-1.5 text-lg font-bold tracking-nav uppercase text-paper no-underline decoration-accent decoration-3 underline-offset-8 hover:underline ${
                  isActive ? 'shadow-[inset_0_-4px_0_var(--color-accent)]' : ''
                }`
              }
              data-testid={item.testId}
            >
              {t(item.labelKey)}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1 md:gap-2.5 lg:ml-0">
          <div
            className="hidden flex-col items-center gap-1 md:flex"
            data-testid="header-coming-soon"
          >
            <div className="flex items-center gap-2.5">
              <span className="hidden lg:inline-flex">
                <ComingSoonControl label={t('control.search')} icon="search" caption="shared" />
              </span>
              <ComingSoonControl label={t('control.subscribe')} variant="filled" caption="shared" />
              <span className="hidden lg:inline-flex">
                <ComingSoonControl label={t('control.account')} icon="account" caption="shared" />
              </span>
            </div>
            <ComingSoonCaption />
          </div>
          <LanguageSwitch variant="short" testId="header-language-switch" />
          <button
            ref={menuButtonRef}
            type="button"
            aria-label={t('header.menu')}
            aria-expanded={menuOpen}
            aria-haspopup="dialog"
            onClick={() => setMenuOpen(true)}
            className="flex h-11 w-11 items-center justify-center text-paper lg:hidden"
            data-testid="menu-button"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              aria-hidden="true"
            >
              <path d="M3 6h18M3 12h18M3 18h18" />
            </svg>
          </button>
        </div>
      </div>
      <SiteMenu open={menuOpen} onClose={() => setMenuOpen(false)} returnFocusTo={menuButtonRef} />
    </header>
  );
}
