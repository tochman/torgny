import type { ArticleSummary } from '../domain/article';
import { useLanguage } from '../i18n/language';
import { ContentLabel } from './ContentLabel';

export interface ArticleLabelsProps {
  article: Pick<ArticleSummary, 'format' | 'origin'>;
  /** The article page names every origin; on a card, no origin label means editorial (FR1.1, FR1.2). */
  showEditorial?: boolean;
  formatTestId?: string;
}

/**
 * The format label, when the format is known (FR2.2), followed by where the article comes
 * from (FR1). In the interface language, also inside a card in the article's language.
 */
export function ArticleLabels({
  article,
  showEditorial = false,
  formatTestId,
}: ArticleLabelsProps) {
  const { t, language } = useLanguage();
  const { format, origin } = article;
  const showOrigin = showEditorial || origin !== 'editorial';
  if (!format && !showOrigin) return null;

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
    </span>
  );
}
