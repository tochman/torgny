import { type MouseEvent, useEffect, useRef } from 'react';
import { ArticleView, type ViewedArticle } from '../components/ArticleView';
import type { Correction, Provenance, TranslationMark } from '../domain/article';
import type { Byline } from './contributorModel';
import type { ArticleContent, ArticleDates, ArticleListItem, EditorialContributor } from './model';
import { isImageAddress } from './publishCheck';
import { type Text, useTexts } from './texts';
import { Button } from './ui';

const optional = (value: string) => (value.trim() === '' ? undefined : value);
const image = (address: string) => (isImageAddress(address) ? address : undefined);

function toViewed(
  {
    content,
    contributors = [],
    writer,
    articles = [],
    publishedAt,
    provenance,
    translationMark,
    corrections = [],
    dates,
  }: ArticlePreviewProps,
  text: Text,
): ViewedArticle {
  const contributor = contributors.find(({ id }) => id === content.contributorId);
  const other = articles.find(({ id }) => id === content.pairedArticleId);
  return {
    slug: content.slug,
    headline: optional(content.headline) ?? text('preview.noHeadline'),
    language: content.language || undefined,
    origin: content.origin,
    format: content.format,
    coverageArea: content.coverageArea || undefined,
    topic: optional(content.topic),
    standfirst: optional(content.standfirst),
    body: content.body,
    leadImageUrl: image(content.leadImageUrl),
    leadImageAlt: optional(content.leadImageAlt),
    leadImageCredit: optional(content.leadImageCredit),
    leadImageSourceUrl: optional(content.leadImageSourceUrl),
    publishedAt,
    ...dates,
    provenance,
    corrections,
    translation: translationMark && { isTranslation: true, mark: translationMark },
    contributor: contributor
      ? {
          ...contributor,
          language: contributor.language || 'sv',
          portraitUrl: image(contributor.portraitUrl),
          portraitAlt: optional(contributor.portraitAlt),
        }
      : writer,
    pair:
      other && content.format === 'opposing_view'
        ? { slug: other.slug, headline: other.headline, contributorName: other.contributorName }
        : undefined,
  };
}

export interface ArticlePreviewProps {
  content: ArticleContent;
  /** Those that the content's contributor is found among. */
  contributors?: EditorialContributor[];
  /** Instead of them, for a contributor who looks at a text of their own (US-0201). */
  writer?: Byline;
  /** The articles that can be the other side. */
  articles?: ArticleListItem[];
  publishedAt?: string;
  /** The sources as they are now, which readers see when the article is published (review FR5, FR6.1). */
  provenance?: Provenance;
  /** How it was translated, when it is a translation (translations FR3.2). */
  translationMark?: TranslationMark;
  /** Those that readers see, the newest first (corrections FR4.6). */
  corrections?: Correction[];
  /** When it was first published and last updated, as readers see it now (updates FR4.3). */
  dates?: ArticleDates;
  onBack: () => void;
}

/** The text as readers will see it, also before it is saved (FR6). */
export function ArticlePreview(props: ArticlePreviewProps) {
  const { text } = useTexts();
  const backButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    backButton.current?.focus();
  }, []);

  const openInNewTab = (event: MouseEvent) => {
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    if (!link) return;
    event.preventDefault();
    event.stopPropagation();
    // A link to a part of this page, such as from the date to the corrections. Without a step in the
    // browser's history, which the warning for unsaved text counts.
    const hash = link.getAttribute('href')?.match(/^#(.+)$/)?.[1];
    if (hash) {
      document.getElementById(hash)?.focus();
      return;
    }
    window.open(link.href, '_blank', 'noopener,noreferrer');
  };

  return (
    <section aria-label={text('preview.title')} data-testid="article-preview">
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 bg-accent p-3.5 text-ink">
        <p className="m-0 text-base font-semibold" data-testid="preview-banner">
          <strong className="font-black uppercase">{text('preview.title')}</strong>{' '}
          {text('preview.text')}
        </p>
        <Button ref={backButton} onClick={props.onBack} testId="preview-back">
          {text('preview.back')}
        </Button>
      </div>
      <div onClickCapture={openInNewTab} data-opens-new-tab className="border-4 border-accent">
        <ArticleView article={toViewed(props, text)} />
      </div>
    </section>
  );
}
