// Compares the kept versions of an article with what is in the form, and gives one back to the form
// (US-0609). Nothing is stored here: the editor saves as usual afterwards (FR3.1).
import { type ReactNode, useCallback, useMemo, useState } from 'react';
import { type Result, SECTIONS, ok } from '../domain/article';
import { useLanguage } from '../i18n/language';
import {
  type EditorialError,
  listArticleVersions,
  listEditorialArticles,
} from '../resources/editorialResource';
import { ConfirmDialog, Dialog } from './Dialog';
import {
  type ArticleContent,
  type ArticleListItem,
  type ArticleVersion,
  type EditorialArticle,
  type EditorialContributor,
  choosablePairs,
  sameContent,
} from './model';
import { ToolPicture } from './PrivatePictures';
import { isImageAddress } from './publishCheck';
import { useTexts } from './texts';
import { Button, Field, LoadError, Loading, Message, inputClass } from './ui';
import { useLoaded } from './useLoaded';
import { type Restored, diffText, restoredContent } from './versions';

interface Versions {
  versions: ArticleVersion[];
  /** Every article, to name the other side of a pair. Empty when there is no pair to name. */
  articles: ArticleListItem[];
}

async function loadVersions(
  id: string,
  hasPair: boolean,
): Promise<Result<Versions, EditorialError>> {
  const versions = await listArticleVersions(id);
  if (!versions.ok) return versions;
  if (!hasPair && !versions.data.some(({ content }) => content.pairedArticleId)) {
    return ok({ versions: versions.data, articles: [] });
  }
  const articles = await listEditorialArticles();
  return articles.ok ? ok({ versions: versions.data, articles: articles.data }) : articles;
}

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

interface ComparisonProps {
  version: ArticleContent;
  current: ArticleContent;
  /** Null when they are not known. */
  contributors: EditorialContributor[] | null;
  articles: ArticleListItem[];
}

function Comparison({ version, current, contributors, articles }: ComparisonProps) {
  const { t } = useLanguage();
  const { text } = useTexts();
  const differs = (field: keyof ArticleContent) =>
    !sameContent({ ...current, [field]: version[field] }, current);

  if (sameContent(version, current)) {
    return (
      <Message kind="info" testId="version-same">
        {text('versions.same')}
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
          <p className="m-0 text-meta font-medium text-text-muted">{text('versions.legend')}</p>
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
                  {text('versions.before')} {show(version) || text('versions.empty')}
                </dd>
                <dd className="m-0">
                  {text('versions.now')} {show(current) || text('versions.empty')}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </>
  );
}

export interface VersionsDialogProps {
  article: EditorialArticle;
  /** What is in the form right now, saved or not (FR2.1). */
  content: ArticleContent;
  hasUnsaved: boolean;
  /** Something is being saved or published: its answer must not be mixed with an old version. */
  busy: boolean;
  /** Null when they are not known. */
  contributors: EditorialContributor[] | null;
  onRestore: (restored: Restored) => void;
  onClose: () => void;
}

export function VersionsDialog({
  article,
  content,
  hasUnsaved,
  busy,
  contributors,
  onRestore,
  onClose,
}: VersionsDialogProps) {
  const { text, moment } = useTexts();
  const { id } = article;
  const hasPair = content.pairedArticleId !== '';
  const request = useCallback(() => loadVersions(id, hasPair), [id, hasPair]);
  const { data, error, reload } = useLoaded(request);
  const [chosen, setChosen] = useState<number | null>(null);
  const [asking, setAsking] = useState(false);

  const { versions, articles } = data ?? { versions: [], articles: [] };
  const version = versions.find((item) => item.id === chosen) ?? versions[0];
  const restored =
    version &&
    restoredContent(version.content, content, {
      contributors,
      pairs: choosablePairs(articles, id),
      formatLocked: article.draft !== undefined,
    });
  // Text that is not in any kept version is gone once it is replaced and saved (FR3.2).
  const isAtRisk = hasUnsaved || !versions.some((item) => sameContent(item.content, content));

  const isSame = version !== undefined && sameContent(version.content, content);
  const refusal = article.archived
    ? 'versions.notArchived'
    : article.analysis
      ? 'versions.notAnalysis'
      : restored && sameContent(restored.content, content)
        ? 'versions.nothing'
        : null;

  return (
    <Dialog title={text('versions.title')} onClose={onClose} testId="versions-dialog">
      {error && <LoadError title="versions.failed" error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && !version && (
        <Message kind="info" testId="versions-none">
          {text('versions.none')}
        </Message>
      )}
      {version && restored && (
        <>
          <Field label={text('versions.choose')}>
            {(control) => (
              <select
                {...control}
                value={version.id}
                onChange={(event) => setChosen(Number(event.target.value))}
                className={inputClass}
                data-testid="version-choice"
              >
                {versions.map(({ id: key, action, at, publishAt, actor }) => (
                  <option key={key} value={key}>
                    {text(`versions.action.${action}`, {
                      time: moment(at),
                      name: actor ?? text('edit.unknownPerson'),
                      publishAt: moment(publishAt ?? ''),
                    })}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Comparison
            version={version.content}
            current={content}
            contributors={contributors}
            articles={articles}
          />
          {refusal && !isSame && (
            <p className="m-0 text-base font-medium" data-testid="version-not-restorable">
              {text(refusal)}
            </p>
          )}
        </>
      )}
      <div className="flex flex-wrap gap-3">
        <Button onClick={onClose} testId="versions-close">
          {text('tool.close')}
        </Button>
        {restored && !refusal && !isSame && (
          <Button
            look="primary"
            disabled={busy}
            onClick={() => (isAtRisk ? setAsking(true) : onRestore(restored))}
            testId="version-restore"
          >
            {text('versions.restore')}
          </Button>
        )}
      </div>
      {asking && restored && (
        <ConfirmDialog
          title={text('versions.confirmTitle')}
          text={text('versions.confirmText')}
          confirmLabel={text('versions.restore')}
          onCancel={() => setAsking(false)}
          onConfirm={() => onRestore(restored)}
        />
      )}
    </Dialog>
  );
}
