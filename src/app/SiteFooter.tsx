import { useT } from '../i18n/language';
import { LanguageSwitch } from './LanguageSwitch';
import { WORDMARK_URL } from './navigation';

/**
 * Site footer (FR4.5): wordmark, tagline, Om Torgny, Kontakt and the language switch.
 * There are no about or contact pages yet, so those two are marked "Kommer snart".
 */
export function SiteFooter() {
  const t = useT();
  return (
    <footer className="surface-dark bg-ink text-paper">
      <div className="mx-auto flex max-w-page flex-col gap-4 px-4 py-7 md:flex-row md:items-center md:gap-10 md:px-8 md:py-8">
        <img src={WORDMARK_URL} alt="Torgny" width={162} height={40} className="h-8 w-auto self-start md:h-10 md:self-center" />
        <span className="text-meta font-medium text-on-dark-soft md:text-base">{t('footer.tagline')}</span>
        <nav aria-label={t('footer.nav')} className="flex flex-wrap items-center gap-x-6 gap-y-2 md:ml-auto md:gap-x-7">
          <span className="text-base font-bold" data-testid="footer-about">
            {t('footer.about')}
          </span>
          <span className="text-base font-bold" data-testid="footer-contact">
            {t('footer.contact')}
          </span>
          <span className="text-sm font-semibold text-on-dark-muted">{t('comingSoon')}</span>
          <LanguageSwitch variant="link" testId="footer-language-switch" />
        </nav>
      </div>
    </footer>
  );
}
