import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Article, Contributor, Language, LanguageVersion } from '../domain/article';
import { type BodyBlock, type Inline, parseArticleBody, parseInline } from '../domain/articleBody';
import { readingTimeMinutes } from '../domain/article';
import { DICTIONARIES } from '../i18n/dictionaries';
import { useLanguage } from '../i18n/language';
import { articleCount } from '../lib/text';
import { AnalysisText } from './AnalysisText';
import { ArticleLabels } from './ArticleLabels';
import {
  AnalysisSources,
  AnalysisStatement,
  BuiltOnSources,
  OpinionStatement,
} from './ArticleSources';
import { ContentLabel } from './ContentLabel';
import { TreatedImage } from './TreatedImage';

/**
 * What the view shows. A public article has everything; in the editor tool's preview the
 * language, author and date may still be missing (editor tool FR6.1).
 */
export interface ViewedArticle extends Omit<
  Article,
  'id' | 'sections' | 'language' | 'publishedAt' | 'updatedAt' | 'contributor'
> {
  language?: Article['language'];
  publishedAt?: string;
  /** Only the name is certain: in the preview, a profile that readers cannot see has no address. */
  contributor?: Pick<Contributor, 'name'> & Partial<Contributor>;
}

const LINK_CLASS = 'underline decoration-accent decoration-2 underline-offset-3';

function InlineParts({ parts }: { parts: Inline[] }) {
  return parts.map((part, index) => {
    if (typeof part === 'string') return part;
    const children = <InlineParts parts={part.children} />;
    if (part.kind === 'strong') return <strong key={index}>{children}</strong>;
    if (part.kind === 'em') return <em key={index}>{children}</em>;
    return part.href.startsWith('/') ? (
      <Link key={index} to={part.href} className={LINK_CLASS} data-testid="body-link">
        {children}
      </Link>
    ) : (
      <a
        key={index}
        href={part.href}
        rel="noopener noreferrer"
        className={LINK_CLASS}
        data-testid="body-link"
      >
        {children}
      </a>
    );
  });
}

/** A text with its bold, italic and linked parts (editor tool FR4.2). */
function InlineText({ text }: { text: string }) {
  return <InlineParts parts={parseInline(text)} />;
}

/**
 * A photo credit. With the image's page on Wikimedia Commons it is a link there, in the same tab;
 * without one it looks as it always has (commons FR3.3, FR3.4).
 */
function Credit({ text, url }: { text: string; url?: string }) {
  if (!url) return text;
  return (
    <a href={url} rel="noopener" className="underline underline-offset-3" data-testid="credit-link">
      {text}
    </a>
  );
}

function Block({ block }: { block: BodyBlock }) {
  switch (block.kind) {
    case 'heading':
      return (
        <h2 className="m-0 mt-2.5 font-sans text-4xl font-black tracking-tight md:text-subhead">
          <InlineText text={block.text} />
        </h2>
      );
    case 'list': {
      const items = block.items.map((item, index) => (
        <li key={index} className="mb-2 pl-1">
          <InlineText text={item} />
        </li>
      ));
      return block.ordered ? (
        <ol start={block.start} className="m-0 list-decimal pl-8">
          {items}
        </ol>
      ) : (
        <ul className="m-0 list-disc pl-8">{items}</ul>
      );
    }
    case 'quote':
      return (
        <blockquote className="relative my-2 font-sans" data-testid="pull-quote">
          <span
            aria-hidden="true"
            className="absolute -top-4.5 left-0 text-quote-mark font-black text-accent md:-left-13.5"
          >
            ”
          </span>
          <p className="m-0 pt-12 text-4xl font-extrabold tracking-tight md:pt-0 md:text-5xl">
            <InlineText text={block.text} />
          </p>
        </blockquote>
      );
    case 'figure':
      return (
        <figure className="m-0 flex flex-col gap-2.5 font-sans" data-testid="article-figure">
          <TreatedImage src={block.src} alt={block.alt} ratio="16 / 9" />
          {(block.caption || block.credit) && (
            <figcaption className="text-meta font-medium text-text-meta">
              {block.caption && <InlineText text={block.caption} />}
              {block.credit && (
                <span className="font-bold">
                  {' '}
                  <Credit text={block.credit} url={block.creditUrl} />
                </span>
              )}
            </figcaption>
          )}
        </figure>
      );
    default:
      return (
        <p className="m-0">
          <InlineText text={block.text} />
        </p>
      );
  }
}

function Hero({ article }: { article: ViewedArticle }) {
  const { t, language } = useLanguage();
  const kicker = [article.coverageArea && t(`coverage.${article.coverageArea}`), article.topic]
    .filter(Boolean)
    .join(' · ');
  return (
    <section className="grid md:grid-cols-[minmax(0,46fr)_minmax(0,54fr)] lg:min-h-145">
      <div className="order-2 flex flex-col gap-4 bg-surface-muted px-4 py-6 md:order-1 md:gap-5 md:px-10 md:py-12 lg:pt-14 lg:pr-14 lg:pb-12 lg:pl-18">
        <div className="flex flex-wrap items-center gap-3.5" lang={language}>
          <ArticleLabels article={article} showEditorial formatTestId="article-format-label" />
          {kicker && (
            <span
              className="text-meta font-extrabold uppercase tracking-wide"
              data-testid="article-kicker"
            >
              {kicker}
            </span>
          )}
        </div>
        {/* Breaks anywhere: one long word from a source must not widen the page (review NFR3). */}
        <h1
          className="m-0 text-lead-sm font-black tracking-headline wrap-anywhere lg:text-article"
          data-testid="article-headline"
        >
          {article.headline}
        </h1>
        <span aria-hidden="true" className="h-1.5 w-16 bg-accent" />
        {article.standfirst && (
          <p
            className="m-0 max-w-125 text-lg font-medium wrap-anywhere md:text-ingress"
            data-testid="article-standfirst"
          >
            {article.standfirst}
          </p>
        )}
      </div>
      {article.leadImageUrl && (
        <figure
          className="relative order-1 m-0 aspect-[4/3] md:order-2 md:aspect-auto md:min-h-full"
          data-testid="article-lead-image"
        >
          <TreatedImage
            src={article.leadImageUrl}
            alt={article.leadImageAlt}
            priority
            sizes="(min-width: 768px) max(54vw, 800px), 100vw"
            objectPosition="50% 45%"
            motifKey={article.slug}
          />
          {article.leadImageCredit && (
            <figcaption className="absolute right-0 bottom-0 bg-ink px-2.5 py-1.5 text-sm font-semibold text-paper">
              <Credit text={article.leadImageCredit} url={article.leadImageSourceUrl} />
            </figcaption>
          )}
        </figure>
      )}
    </section>
  );
}

/**
 * When the article was published, first published, updated and corrected. Two times are from the same day
 * when their dates read the same, and then only one is shown: a correction rather than the update that
 * it came with (updates FR3.1), and no first date that is also the date of publication (updates FR2.2).
 */
function Dates({ article }: { article: ViewedArticle }) {
  const { t, formatDate } = useLanguage();
  const { publishedAt, firstPublishedAt, changedAt } = article;
  const correctedAt = article.corrections[0]?.publishedAt;
  const published = publishedAt && formatDate(publishedAt);
  const firstPublished = firstPublishedAt && formatDate(firstPublishedAt);
  const updated = changedAt && formatDate(changedAt);
  const corrected = correctedAt && formatDate(correctedAt);
  const className = 'text-meta font-semibold text-text-meta';
  return (
    <>
      {published && (
        <time dateTime={publishedAt} className={className} data-testid="article-date">
          {published}
        </time>
      )}
      {firstPublished && firstPublished !== published && (
        <time
          dateTime={firstPublishedAt}
          className={className}
          data-testid="article-first-published"
        >
          {t('article.firstPublished', { date: firstPublished })}
        </time>
      )}
      {updated && updated !== corrected && (
        <time dateTime={changedAt} className={className} data-testid="article-updated">
          {t('article.updated', { date: updated })}
        </time>
      )}
      {corrected && (
        <a
          href={`#${CORRECTIONS_ID}`}
          className="text-meta font-bold underline decoration-accent decoration-2 underline-offset-3"
          data-testid="article-corrected"
        >
          <time dateTime={correctedAt}>{t('article.corrected', { date: corrected })}</time>
        </a>
      )}
    </>
  );
}

function Byline({ article }: { article: ViewedArticle }) {
  const { t, language } = useLanguage();
  const { contributor } = article;
  const source = article.provenance?.analysis?.source;
  return (
    <div
      lang={language}
      className="flex flex-wrap items-center gap-x-3.5 gap-y-2 border-b-2 border-border-soft pb-6"
      data-testid="article-byline"
    >
      {contributor?.portraitUrl && (
        <span className="block h-14 w-14 shrink-0 overflow-hidden rounded-full">
          <TreatedImage src={contributor.portraitUrl} kind="portrait" sizes="56px" />
        </span>
      )}
      {contributor && (
        <span className="flex grow flex-col">
          {contributor.slug ? (
            <Link
              to={`/skribenter/${contributor.slug}`}
              className="text-lg font-extrabold underline decoration-accent decoration-2 underline-offset-3"
              data-testid="article-contributor-link"
            >
              {contributor.name}
            </Link>
          ) : (
            <span className="text-lg font-extrabold break-words">{contributor.name}</span>
          )}
          <span className="text-meta font-medium text-text-muted">{contributor.role}</span>
        </span>
      )}
      {/* The author of an external analysis is its source, which is no contributor (review FR4.5). */}
      {!contributor && source && (
        <span className="grow text-lg font-extrabold break-words" data-testid="article-source">
          {source}
        </span>
      )}
      <Dates article={article} />
      <span className="text-meta font-semibold text-text-meta" data-testid="article-reading-time">
        <span aria-hidden="true">◷ </span>
        {t('article.readingTime', { minutes: readingTimeMinutes(article.body) })}
      </span>
      {article.language && (
        <ContentLabel variant="outline" testId="article-language">
          <span className="sr-only">{t('article.language', { language: '' })}</span>
          {t(`language.${article.language}`)}
        </ContentLabel>
      )}
    </div>
  );
}

function PairLink({ article }: { article: ViewedArticle }) {
  const { t, language } = useLanguage();
  if (!article.pair) return null;
  return (
    <aside
      lang={language}
      aria-label={t('article.otherSide')}
      className="flex flex-col gap-1.5 border-2 border-ink p-5"
      data-testid="article-pair"
    >
      <ContentLabel>{t('article.otherSide')}</ContentLabel>
      <Link
        to={`/articles/${article.pair.slug}`}
        className="text-2xl font-black underline decoration-accent decoration-3 underline-offset-4"
        data-testid="article-pair-link"
      >
        {article.pair.headline}
      </Link>
      {article.pair.contributorName && (
        <span className="text-meta font-semibold text-text-meta">
          {t('article.pairBy', { name: article.pair.contributorName })}
        </span>
      )}
    </aside>
  );
}

/**
 * Leads to the article in the other language. The link itself says what it is, and not only the box, so
 * that it makes sense in a screen reader's list of links (languages FR1.2, NFR2).
 */
function VersionBox({
  version: { slug, headline, language: otherLanguage },
  label,
  labelLanguage,
  testId,
}: {
  version: LanguageVersion;
  label: string;
  labelLanguage: Language;
  testId: string;
}) {
  return (
    <div lang={labelLanguage} className="min-w-0 border-2 border-ink p-5" data-testid={testId}>
      <Link
        to={`/articles/${slug}`}
        hrefLang={otherLanguage}
        className="flex flex-col gap-1.5"
        data-testid={`${testId}-link`}
      >
        <ContentLabel>{label}</ContentLabel>{' '}
        {/* Breaks anywhere, as the headline: it comes from a source (review NFR3). */}
        <span
          lang={otherLanguage}
          className="text-2xl font-black underline decoration-accent decoration-3 underline-offset-4 wrap-anywhere"
        >
          {headline}
        </span>
      </Link>
    </div>
  );
}

/** The same external analysis in the other language (languages FR1.1). */
function LanguageVersionLink({ article }: { article: ViewedArticle }) {
  const { t, language } = useLanguage();
  if (!article.languageVersion) return null;
  return (
    <VersionBox
      version={article.languageVersion}
      label={t(`article.sameAnalysis.${article.languageVersion.language}`)}
      labelLanguage={language}
      testId="article-language-version"
    />
  );
}

/**
 * On one of Torgny's own articles: that it is a translation and how it was made (translations FR3.2), and
 * the way to the other language (translations FR3.1). The link is in the language that it leads to, so
 * that the reader who needs it can read it (translations NFR2).
 */
function TranslationInfo({ article }: { article: ViewedArticle }) {
  const { t, language } = useLanguage();
  if (!article.translation) return null;
  const { isTranslation, mark, other } = article.translation;
  return (
    <>
      {isTranslation && (
        <p
          lang={language}
          className="m-0 text-base font-bold"
          data-testid="article-translation-mark"
        >
          {t(`article.translation.${mark ?? 'unknown'}`)}
        </p>
      )}
      {other && (
        <VersionBox
          version={other}
          label={DICTIONARIES[other.language]['article.readInThisLanguage']}
          labelLanguage={other.language}
          testId="article-translation"
        />
      )}
    </>
  );
}

const CORRECTIONS_ID = 'corrections';

/**
 * What Torgny has corrected and why, the newest first (corrections FR4.2). The headings are in the
 * interface language and the corrections in that of the article.
 */
function Corrections({ article }: { article: ViewedArticle }) {
  const { t, language, formatDate } = useLanguage();
  if (article.corrections.length === 0) return null;
  return (
    <section
      id={CORRECTIONS_ID}
      tabIndex={-1}
      lang={language}
      aria-labelledby="corrections-title"
      className="flex min-w-0 flex-col gap-4 border-l-6 border-accent bg-surface-muted p-5 font-sans text-base focus:outline-none md:p-7"
      data-testid="article-corrections"
    >
      <h2 id="corrections-title" className="m-0 text-2xl font-black">
        {t('article.corrections')}
      </h2>
      <ul className="m-0 flex list-none flex-col gap-5 p-0">
        {article.corrections.map(({ whatChanged, why, publishedAt }, index) => (
          <li key={index} className="flex flex-col gap-2" data-testid="article-correction">
            <time dateTime={publishedAt} className="text-meta font-semibold text-text-meta">
              {formatDate(publishedAt)}
            </time>
            <dl className="m-0 flex flex-col gap-2">
              {(
                [
                  ['article.correctionWhat', whatChanged],
                  ['article.correctionWhy', why],
                ] as const
              ).map(([label, value]) => (
                <div key={label}>
                  <dt className="text-meta font-extrabold">{t(label)}</dt>
                  <dd
                    lang={article.language}
                    className="m-0 font-medium whitespace-pre-line wrap-anywhere"
                  >
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AuthorBox({ contributor }: { contributor: NonNullable<ViewedArticle['contributor']> }) {
  const { t, language } = useLanguage();
  return (
    <aside
      lang={language}
      aria-label={t('article.aboutAuthor')}
      className={`mt-3 grid gap-5.5 bg-surface-muted p-7 ${contributor.portraitUrl ? 'sm:grid-cols-[6rem_minmax(0,1fr)]' : ''}`}
      data-testid="author-box"
    >
      {contributor.portraitUrl && (
        <div className="h-24 w-24">
          <TreatedImage
            src={contributor.portraitUrl}
            alt={contributor.portraitAlt}
            kind="portrait"
            sizes="96px"
          />
        </div>
      )}
      <div className="flex flex-col gap-2">
        <h2 className="m-0 text-sm font-extrabold uppercase tracking-wide">
          {t('article.aboutAuthor')}
        </h2>
        <strong className="text-2xl font-black">{contributor.name}</strong>
        <p className="m-0 text-md font-medium">{contributor.bio}</p>
        {contributor.slug && contributor.articleCount !== undefined && (
          <Link
            to={`/skribenter/${contributor.slug}`}
            className="self-start text-base font-extrabold underline decoration-accent decoration-2 underline-offset-3"
            data-testid="author-box-link"
          >
            {contributor.articleCount === 1
              ? articleCount(t, 1)
              : t('article.allArticles', { count: contributor.articleCount })}
          </Link>
        )}
      </div>
    </aside>
  );
}

export interface ArticleViewProps {
  article: ViewedArticle;
  /** Put right after the article's text. The tool's preview has nothing there (US-1014 FR3.2). */
  textEnd?: ReactNode;
}

/** One article (FR7.1–FR7.5). Optional parts render only when present. */
export function ArticleView({ article, textEnd }: ArticleViewProps) {
  const { analysis, builtOn, writtenWithAi } = article.provenance ?? {};
  return (
    <article lang={article.language} data-testid="article">
      <Hero article={article} />
      <div className="mx-auto flex max-w-reading flex-col gap-7 px-4 pt-8 pb-16 md:px-0">
        <Byline article={article} />
        <PairLink article={article} />
        <LanguageVersionLink article={article} />
        <TranslationInfo article={article} />
        {analysis && <AnalysisStatement analysis={analysis} />}
        {writtenWithAi && <OpinionStatement />}
        {/* Together, so that what ends the text takes no gap of its own. */}
        <div>
          {analysis ? (
            // Written for another site, with its own marks (review FR4.4).
            <div data-testid="article-body">
              <AnalysisText body={article.body} headingLevel={2} />
            </div>
          ) : (
            <div className="article-body flex flex-col gap-5.5" data-testid="article-body">
              {parseArticleBody(article.body).map((block, index) => (
                <Block key={index} block={block} />
              ))}
            </div>
          )}
          {textEnd}
        </div>
        <Corrections article={article} />
        {analysis && <AnalysisSources analysis={analysis} language={article.language} />}
        {builtOn && builtOn.length > 0 && (
          <BuiltOnSources
            analyses={builtOn}
            origin={article.origin}
            writtenWithAi={writtenWithAi}
          />
        )}
        {article.contributor?.bio !== undefined && <AuthorBox contributor={article.contributor} />}
      </div>
    </article>
  );
}
