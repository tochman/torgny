import type { ArticleSummary } from '../domain/article';
import { useLanguage } from '../i18n/language';
import { ContentLabel } from './ContentLabel';

export interface ArticleLabelsProps {
  article: Pick<ArticleSummary, 'format' | 'origin'> & Partial<Pick<ArticleSummary, 'language'>>;
  /** The article page names every origin; on a card, no origin label means editorial (FR1.1, FR1.2). */
  showEditorial?: boolean;
  /** Also say which language the article is in, when it is not the reader's (US-0104 FR3.3). */
  showOtherLanguage?: boolean;
  formatTestId?: string;
}

/**
 * The format label, when the format is known (FR2.2), followed by where the article comes
 * from (FR1). In the interface language, also inside a card in the article's language.
 */
export function ArticleLabels({
  article,
  showEditorial = false,
  showOtherLanguage = false,
  formatTestId,
}: ArticleLabelsProps) {
  const { t, language } = useLanguage();
  const { format, origin } = article;
  const showOrigin = showEditorial || origin !== 'editorial';
  const otherLanguage =
    showOtherLanguage && article.language !== language ? article.language : undefined;
  if (!format && !showOrigin && !otherLanguage) return null;

  return (
    <span
      lang={language}
      className="flex flex-wrap items-center gap-2"
      data-testid="article-labels"
    >
      {format && <ContentLabel testId={formatTestId}>{t(`format.${format}`)}</ContentLabel>}
      {showOrigin && (
        <ContentLabel
          variant={origin === 'sponsored' ? 'sponsored' : 'outline'}
          className="self-center!"
          testId="origin-label"
        >
          {t(`origin.${origin}`)}
        </ContentLabel>
      )}
      {otherLanguage && (
        <ContentLabel variant="outline" className="self-center!" testId="language-label">
          {t(`language.${otherLanguage}`)}
        </ContentLabel>
      )}
    </span>
  );
}
