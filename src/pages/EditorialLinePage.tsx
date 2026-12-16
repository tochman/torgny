import { EDITORIAL_LINE_PATH } from '../app/navigation';
import { EDITORIAL_LINE, type EditorialLine } from '../domain/editorialLine';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useLanguage } from '../i18n/language';
import { NotFoundPage } from './NotFoundPage';

function Line({ line }: { line: EditorialLine }) {
  const { language } = useLanguage();
  const { title, introduction, sections } = line.texts[language];
  useDocumentMeta({
    title: `${title} – Torgny`,
    description: introduction,
    canonicalUrl: `${window.location.origin}${EDITORIAL_LINE_PATH}`,
  });

  return (
    <div
      className="mx-auto flex max-w-page flex-col gap-10 px-4 pt-10 pb-16 md:px-6 lg:px-18 lg:pt-14"
      data-testid="editorial-line-page"
    >
      <header className="flex max-w-160 flex-col gap-3.5">
        <h1 className="m-0 text-6xl font-black tracking-card md:text-display-sm md:tracking-display">
          {title}
        </h1>
        <p className="m-0 text-lg font-medium lg:text-xl">{introduction}</p>
      </header>
      {sections.map(({ heading, text, points }) => (
        <section key={heading} className="flex max-w-160 flex-col gap-3.5">
          <h2 className="m-0 text-4xl font-black tracking-tight md:text-subhead">{heading}</h2>
          {text && <p className="m-0 text-lg font-medium">{text}</p>}
          {points && (
            <ul className="m-0 flex list-disc flex-col gap-2 pl-6 text-lg font-medium">
              {points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}

/**
 * Route `/redaktionell-linje` (US-0711): what Torgny thinks and the rules for editorials and
 * analyses (drafts FR1.4). The attitudes to the parties are internal and not shown. Until the product owner has approved the text, the page does
 * not exist (drafts FR1.1).
 */
export function EditorialLinePage({ line = EDITORIAL_LINE }: { line?: EditorialLine }) {
  return line.approvedOn ? <Line line={line} /> : <NotFoundPage />;
}
