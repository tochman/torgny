// Compares the kept versions of an article with what is in the form, and gives one back to the form
// (US-0609). Nothing is stored here: the editor saves as usual afterwards (FR3.1).
import { useCallback, useState } from 'react';
import { type Result, ok } from '../domain/article';
import {
  type EditorialError,
  listArticleVersions,
  listEditorialArticles,
} from '../resources/editorialResource';
import { Comparison } from './Comparison';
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
import { useTexts } from './texts';
import { Button, Field, LoadError, Loading, Message, inputClass } from './ui';
import { useLoaded } from './useLoaded';
import { type Restored, restoredContent } from './versions';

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
