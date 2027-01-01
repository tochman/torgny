import { Link } from 'react-router-dom';
import { CONTACT_EMAIL } from '../app/contact';
import { CONTRIBUTOR_TERMS_PATH, PRIVACY_PATH } from '../app/navigation';
import { GuideFilms } from '../components/GuideFilms';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useT } from '../i18n/language';

/**
 * Route `/skribenter` (US-0213): an invitation to write for Torgny, with a way to reach the editors, and
 * the films and the guidebook that show how it is done (US-0214).
 * The texts are approved by the product owner (FR1.1). It fetches nothing and lists nobody (FR1.3).
 */
export function ContributorsPage() {
  const t = useT();
  const [beforeTerms, afterTerms] = t('invitation.after').split('{terms}');
  useDocumentMeta({
    title: `${t('invitation.title')} – Torgny`,
    description: t('invitation.description'),
    canonicalUrl: `${window.location.origin}/skribenter`,
  });

  return (
    <div
      className="mx-auto flex max-w-page flex-col gap-10 px-4 pt-10 pb-16 md:px-6 lg:px-18 lg:pt-14"
      data-testid="contributors-page"
    >
      <header className="flex max-w-160 flex-col gap-3.5">
        {/* The size of the editorial line's title: the longest word fits at 320 px (NFR2). */}
        <h1 className="m-0 text-6xl font-black tracking-card md:text-display-sm md:tracking-display">
          {t('invitation.heading')}
        </h1>
        <p className="m-0 text-lg font-medium lg:text-xl">{t('invitation.lead')}</p>
        <p className="m-0 text-lg font-medium">{t('invitation.what')}</p>
      </header>
      <section
        aria-labelledby="invitation-how"
        className="flex max-w-160 flex-col gap-3.5 bg-surface-muted p-7"
      >
        <h2 id="invitation-how" className="m-0 text-4xl font-black tracking-tight md:text-subhead">
          {t('invitation.howTitle')}
        </h2>
        <p className="m-0 text-lg font-medium">{t('invitation.how')}</p>
        <p className="m-0 text-lg font-medium">
          {beforeTerms}
          <Link
            to={CONTRIBUTOR_TERMS_PATH}
            className="font-extrabold underline decoration-accent decoration-3 underline-offset-4"
            data-testid="invitation-terms-link"
          >
            {t('invitation.after.terms')}
          </Link>
          {afterTerms}
        </p>
        <p className="m-0 text-lg font-medium">{t('invitation.payment')}</p>
        <a
          href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(t('invitation.subject'))}`}
          className="self-start text-lg font-extrabold underline decoration-accent decoration-3 underline-offset-4"
          data-testid="invitation-email-link"
        >
          {t('invitation.link')}
        </a>
        <p className="m-0 text-base font-medium wrap-anywhere">
          {t('report.address', { email: CONTACT_EMAIL })}
        </p>
        {/* People should know this before they write (US-1002 FR2.2). */}
        <Link
          to={PRIVACY_PATH}
          className="self-start text-base font-extrabold underline decoration-accent decoration-3 underline-offset-4"
          data-testid="invitation-privacy-link"
        >
          {t('privacy.invitationLink')}
        </Link>
      </section>
      <GuideFilms />
    </div>
  );
}
