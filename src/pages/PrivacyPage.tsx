import { PRIVACY_PATH } from '../app/navigation';
import { TextPage } from '../components/TextPage';
import { PRIVACY_POLICY } from '../domain/privacyPolicy';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useLanguage } from '../i18n/language';

/**
 * Route `/integritetspolicy` (US-1002 FR1): the privacy policy, with its version and date. It fetches
 * nothing, so it is there also when the articles are not (FR1.4). App.tsx loads it on demand, so that no
 * other page carries the text (US-0201, leaving NFR8.9).
 */
export default function PrivacyPage() {
  const { language, t, formatDate } = useLanguage();
  const { version, appliesFrom, texts } = PRIVACY_POLICY;
  const policy = texts[language];
  useDocumentMeta({
    title: `${t('privacy.title')} – Torgny`,
    description: t('privacy.description'),
    canonicalUrl: `${window.location.origin}${PRIVACY_PATH}`,
  });

  const sections = policy.sections.map((section) => ({
    ...section,
    text: section.text
      ?.replace('{version}', String(version))
      .replace('{date}', formatDate(appliesFrom)),
  }));
  return <TextPage text={{ ...policy, sections }} testId="privacy-page" />;
}
