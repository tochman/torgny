import { CONTRIBUTOR_TERMS_PATH } from '../app/navigation';
import { TextPage } from '../components/TextPage';
import { contributorTerms } from '../domain/contributorTerms';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useLanguage } from '../i18n/language';

/**
 * Route `/skribentvillkor` (US-0201 FR3.4): the terms for contributors, for everybody to read. It fetches
 * nothing. App.tsx loads it on demand, so that no other page carries the text (entry NFR8.5).
 */
export default function ContributorTermsPage() {
  const { language, t, formatDate } = useLanguage();
  useDocumentMeta({
    title: `${t('terms.title')} – Torgny`,
    description: t('terms.description'),
    canonicalUrl: `${window.location.origin}${CONTRIBUTOR_TERMS_PATH}`,
  });
  return <TextPage text={contributorTerms(language, formatDate)} testId="terms-page" />;
}
