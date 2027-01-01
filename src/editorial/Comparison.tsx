// Shows what differs between two versions of an article, by line and by words (US-0609, US-0211).
import { type ReactNode, useMemo } from 'react';
import { SECTIONS } from '../domain/article';
import { useLanguage } from '../i18n/language';
import {
  type ArticleContent,
  type ArticleListItem,
  type EditorialContributor,
  sameContent,
} from './model';
import { ToolPicture } from './PrivatePictures';
import { isImageAddress } from './publishCheck';
import { useTexts } from './texts';
import { Message } from './ui';
import { diffText } from './versions';

/** One text with what differs marked by line and by words, never by colour alone (FR2.2, NFR2). */
function MarkedText({ before, after }: { before: string; after: string }) {
  const { language } = useLanguage();
  const { text } = useTexts();
  const pieces = useMemo(() => diffText(before, after), [before, after]);
  return pieces.map(({ kind, text: part }, index) => {
    if (kind === 'same') return <span key={index}>{part}</span>;
    const Mark = kind === 'removed' ? 'del' : 'ins';
    return (
      <Mark
        key={index}
        className={kind === 'removed' ? 'line-through' : 'bg-accent text-ink underline'}
      >
        <span lang={language} className="sr-only">{` ${text(`versions.${kind}`)} `}</span>
        {part}
      </Mark>
    );
  });
}

const TEXTS = ['headline', 'standfirst', 'body'] as const;

export interface ComparisonProps {
  /** The earlier one: a kept version, or what readers see now. */
  version: ArticleContent;
  current: ArticleContent;
  /** Null when they are not known. Left out, like the articles, when they cannot differ. */
  contributors?: EditorialContributor[] | null;
  articles?: ArticleListItem[];
  /** What the two are called: a version and the form, or the published text and a change to it (US-0211). */
  words?: 'versions' | 'change';
}

/** What differs between two versions of an article. */
export function Comparison({
  version,
  current,
  contributors = null,
  articles = [],
  words = 'versions',
}: ComparisonProps) {
  const { t } = useLanguage();
  const { text } = useTexts();
  const differs = (field: keyof ArticleContent) =>
    !sameContent({ ...current, [field]: version[field] }, current);

  if (sameContent(version, current)) {
    return (
      <Message kind="info" testId="version-same">
        {text(`${words}.same`)}
      </Message>
    );
  }

  const contributor = ({ contributorId }: ArticleContent) => {
    if (!contributorId) return '';
    if (!contributors) return text('edit.contributorsFailed');
    return (
      contributors.find(({ id }) => id === contributorId)?.name ?? text('versions.goneContributor')
    );
  };
  const pair = ({ pairedArticleId }: ArticleContent) =>
    pairedArticleId &&
    (articles.find(({ id }) => id === pairedArticleId)?.headline ?? text('versions.gonePair'));
  const image = ({ leadImageUrl, leadImageAlt }: ArticleContent) =>
    isImageAddress(leadImageUrl) ? (
      <ToolPicture
        src={leadImageUrl}
        alt={leadImageAlt || text('edit.leadImage')}
        className="mt-1 block max-h-40 max-w-full"
      />
    ) : (
      leadImageUrl
    );
  // Every other field in words, never as an id or a code (FR2.3).
  const fields: [keyof ArticleContent, string, (content: ArticleContent) => ReactNode][] = [
    [
      'sections',
      text('edit.sections'),
      ({ sections }) =>
        SECTIONS.filter((name) => sections.includes(name))
          .map((name) => t(`section.${name}`))
          .join(', '),
    ],
    ['topic', text('edit.topic'), ({ topic }) => topic],
    [
      'coverageArea',
      text('edit.coverage'),
      ({ coverageArea }) => coverageArea && t(`coverage.${coverageArea}`),
    ],
    ['format', text('edit.format'), ({ format }) => t(`format.${format}`)],
    ['language', text('edit.language'), ({ language }) => language && t(`language.${language}`)],
    ['contributorId', text('edit.contributor'), contributor],
    ['pairedArticleId', text('edit.pair'), pair],
    ['origin', text('edit.origin'), ({ origin }) => t(`origin.${origin}`)],
    ['slug', text('edit.slug'), ({ slug }) => slug],
    ['leadImageUrl', text('edit.leadImage'), image],
    ['leadImageAlt', text('edit.leadImageAlt'), ({ leadImageAlt }) => leadImageAlt],
    ['leadImageCredit', text('edit.leadImageCredit'), ({ leadImageCredit }) => leadImageCredit],
    [
      'leadImageSourceUrl',
      text('edit.leadImageSource'),
      ({ leadImageSourceUrl }) => leadImageSourceUrl,
    ],
  ];
  const different = fields.filter(([field]) => differs(field));

  return (
    <>
      {TEXTS.some(differs) ? (
        <>
          <p className="m-0 text-meta font-medium text-text-muted">{text(`${words}.legend`)}</p>
          <div
            lang={current.language || undefined}
            className="flex flex-col gap-3 border-2 border-border p-3.5 text-base wrap-anywhere whitespace-pre-wrap"
            data-testid="version-text"
          >
            {TEXTS.filter((field) => version[field] || current[field]).map((field) => (
              <div key={field} className={field === 'headline' ? 'text-xl font-black' : ''}>
                <MarkedText before={version[field]} after={current[field]} />
              </div>
            ))}
          </div>
        </>
      ) : (
        <p className="m-0 text-base font-medium">{text('versions.sameText')}</p>
      )}
      {different.length > 0 && (
        <section className="flex flex-col gap-2.5" data-testid="version-fields">
          <h3 className="m-0 text-xl font-black">{text('versions.fields')}</h3>
          <dl className="m-0 flex flex-col gap-3 text-base">
            {different.map(([field, label, show]) => (
              <div key={field} className="wrap-anywhere" data-testid={`version-field-${field}`}>
                <dt className="font-extrabold">{label}</dt>
                <dd className="m-0">
                  {text(`${words}.before`)} {show(version) || text('versions.empty')}
                </dd>
                <dd className="m-0">
                  {text(`${words}.now`)} {show(current) || text('versions.empty')}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </>
  );
}
