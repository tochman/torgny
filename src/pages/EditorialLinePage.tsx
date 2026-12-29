import { EDITORIAL_LINE_PATH } from '../app/navigation';
import { TextPage } from '../components/TextPage';
import { EDITORIAL_LINE, type EditorialLine } from '../domain/editorialLine';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useLanguage } from '../i18n/language';
import { NotFoundPage } from './NotFoundPage';

function Line({ line }: { line: EditorialLine }) {
  const { language } = useLanguage();
  const text = line.texts[language];
  useDocumentMeta({
    title: `${text.title} – Torgny`,
    description: text.introduction,
    canonicalUrl: `${window.location.origin}${EDITORIAL_LINE_PATH}`,
  });

  return <TextPage text={text} testId="editorial-line-page" />;
}

/**
 * Route `/redaktionell-linje` (US-0711): what Torgny thinks and the rules for editorials and
 * analyses (drafts FR1.4). The attitudes to the parties are internal and not shown. Until the product owner has approved the text, the page does
 * not exist (drafts FR1.1).
 */
export function EditorialLinePage({ line = EDITORIAL_LINE }: { line?: EditorialLine }) {
  return line.approvedOn ? <Line line={line} /> : <NotFoundPage />;
}
