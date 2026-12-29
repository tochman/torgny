import { Link } from 'react-router-dom';
import { COMPANY, CONTACT_EMAIL } from '../app/contact';
import { EDITORIAL_LINE_PATH, PRIVACY_PATH } from '../app/navigation';
import { CONTENT_ORIGINS } from '../domain/article';
import { EDITORIAL_LINE, type EditorialLine } from '../domain/editorialLine';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useLanguage } from '../i18n/language';

const HEADING = 'm-0 text-4xl font-black tracking-tight md:text-subhead';
const LINK =
  'self-start text-lg font-extrabold underline decoration-accent decoration-3 underline-offset-4';

/** The reasons to write, in the order they are shown (US-1007 FR2.1). */
const CONTACT_ROUTES = [
  'question',
  'tip',
  'write',
  'error',
  'privacy',
  'complaint',
  'illegal',
] as const;

/**
 * Route `/om-torgny` (US-0110): what Torgny is, how content is labelled, which company runs it and
 * how to get in touch (US-1007). The texts are approved by the product owner (FR3.2). The link to
 * the editorial line is shown when that too is approved (drafts FR1.1, FR1.4).
 */
export function AboutPage({ line = EDITORIAL_LINE }: { line?: EditorialLine }) {
  const { language, t } = useLanguage();
  // Each text is split where its link goes.
  const [beforeAddress, afterAddress] = t('contact.address').split('{email}');
  const [beforePolicy, afterPolicy] = t('contact.privacy.text').split('{policy}');
  useDocumentMeta({
    title: `${t('about.title')} – Torgny`,
    description: t('about.description'),
    canonicalUrl: `${window.location.origin}/om-torgny`,
  });

  return (
    <div
      className="mx-auto flex max-w-page flex-col gap-10 px-4 pt-10 pb-16 md:px-6 lg:px-18 lg:pt-14"
      data-testid="about-page"
    >
      <header className="flex flex-col gap-3.5">
        {/* On a phone the title fits on one line, so it does not move the text when the web font arrives (NFR3). */}
        <h1 className="m-0 text-7xl font-black tracking-display md:text-display-sm lg:text-display">
          {t('about.title')}
          <span aria-hidden="true" className="text-accent">
            /
          </span>
        </h1>
        <p className="m-0 max-w-160 text-lg font-medium lg:text-xl">{t('about.outlook')}</p>
        <p className="m-0 max-w-160 text-lg font-medium">{t('about.languages')}</p>
        {line.approvedOn && (
          <Link to={EDITORIAL_LINE_PATH} className={LINK} data-testid="about-editorial-line-link">
            {t('about.editorialLine')}
          </Link>
        )}
      </header>
      <section aria-labelledby="about-labels" className="flex max-w-160 flex-col gap-3.5">
        <h2 id="about-labels" className={HEADING}>
          {t('about.labelsTitle')}
        </h2>
        <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
          {CONTENT_ORIGINS.map((origin) => (
            <li key={origin} className="text-lg font-medium">
              <strong className="font-extrabold">{t(`origin.${origin}`)}</strong>{' '}
              {t(`about.origin.${origin}`)}
            </li>
          ))}
        </ul>
        <Link to="/skribenter" className={LINK} data-testid="about-contributors-link">
          {t('invitation.title')}
        </Link>
      </section>
      <section
        id="kontakt"
        tabIndex={-1}
        aria-labelledby="about-contact"
        className="flex max-w-160 flex-col gap-3.5 bg-surface-muted p-7 wrap-anywhere focus:outline-none"
        data-testid="about-contact"
      >
        <h2 id="about-contact" className={HEADING}>
          {t('about.contactTitle')}
        </h2>
        <p className="m-0 text-lg font-medium">
          {t('contact.company', { company: COMPANY[language] })}
        </p>
        <p className="m-0 text-lg font-medium">
          {beforeAddress}
          <a href={`mailto:${CONTACT_EMAIL}`} className={LINK} data-testid="about-contact-link">
            {CONTACT_EMAIL}
          </a>
          {afterAddress}
        </p>
        <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
          {CONTACT_ROUTES.map((route) => (
            <li key={route} className="text-lg font-medium">
              {route === 'write' ? (
                <Link to="/skribenter" className={LINK} data-testid="contact-write">
                  {t('contact.write')}
                </Link>
              ) : (
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(t(`contact.${route}.subject`))}`}
                  className={LINK}
                  data-testid={`contact-${route}`}
                >
                  {t(`contact.${route}`)}
                </a>
              )}
              {route === 'privacy' ? (
                <>
                  {' '}
                  {beforePolicy}
                  <Link to={PRIVACY_PATH} className={LINK} data-testid="contact-privacy-policy">
                    {t('contact.privacy.policy')}
                  </Link>
                  {afterPolicy}
                </>
              ) : (
                route !== 'question' && ` ${t(`contact.${route}.text`)}`
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
