import type { RefObject } from 'react';
import { Link } from 'react-router-dom';
import { useT } from '../i18n/language';
import { LanguageSwitch } from './LanguageSwitch';
import {
  ABOUT_PATH,
  CONTACT_PATH,
  PRIVACY_PATH,
  READING_LIST_PATH,
  WORDMARK_URL,
} from './navigation';

const LINK =
  'text-base font-bold text-paper no-underline decoration-accent decoration-3 underline-offset-4 hover:underline';

export interface SiteFooterProps {
  /** Opens the question about statistics again. Left out when this build measures nothing (US-1014 NFR5). */
  onOpenStatistics?: () => void;
  /** Gets focus back when the question closes. */
  statisticsButtonRef?: RefObject<HTMLButtonElement | null>;
}

/**
 * Site footer (FR4.5): wordmark, tagline, Läslista, Om Torgny, Kontakt, Integritetspolicy (US-1002
 * FR2.1), Kakor och statistik (US-1014 FR2.2) and the language switch.
 */
export function SiteFooter({ onOpenStatistics, statisticsButtonRef }: SiteFooterProps) {
  const t = useT();
  return (
    <footer className="surface-dark bg-ink text-paper">
      <div className="mx-auto flex max-w-page flex-col gap-4 px-4 py-7 md:flex-row md:items-center md:gap-10 md:px-8 md:py-8">
        <img src={WORDMARK_URL} alt="Torgny" width={162} height={40} className="h-8 w-auto self-start md:h-10 md:self-center" />
        <span className="text-meta font-medium text-on-dark-soft md:text-base">{t('footer.tagline')}</span>
        <nav aria-label={t('footer.nav')} className="flex flex-wrap items-center gap-x-6 gap-y-2 md:ml-auto md:gap-x-7">
          <Link to={READING_LIST_PATH} className={LINK} data-testid="footer-reading-list">
            {t('readingList.title')}
          </Link>
          <Link to={ABOUT_PATH} className={LINK} data-testid="footer-about">
            {t('footer.about')}
          </Link>
          <Link to={CONTACT_PATH} className={LINK} data-testid="footer-contact">
            {t('footer.contact')}
          </Link>
          <Link to={PRIVACY_PATH} className={LINK} data-testid="footer-privacy">
            {t('privacy.title')}
          </Link>
          {onOpenStatistics && (
            <button
              ref={statisticsButtonRef}
              type="button"
              onClick={onOpenStatistics}
              className={`bg-transparent p-0 ${LINK}`}
              data-testid="footer-statistics"
            >
              {t('statistics.footer')}
            </button>
          )}
          <LanguageSwitch variant="link" testId="footer-language-switch" />
        </nav>
      </div>
    </footer>
  );
}
