import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useT } from '../i18n/language';
import { listEditorialArticles } from '../resources/editorialResource';
import { AiLabel, FlagLabel } from './AnalysisParts';
import type { ArticleListItem } from './model';
import { NEW_ARTICLE, type PlaceState, articlePath } from './paths';
import { useTexts } from './texts';
import { Button, Field, LoadError, Loading, Message, PageTitle, inputClass } from './ui';
import { useLoaded } from './useLoaded';

const PAGE_SIZE = 50;

/**
 * The states an editor can look for (FR2.2, FR2.3). "changes": published, with unpublished changes.
 * "archived": only shown when chosen (US-0612 FR2.1).
 */
const FILTERS = ['draft', 'scheduled', 'published', 'changes', 'archived'] as const;
type Filter = (typeof FILTERS)[number];

function filterOf({ state, hasChanges, archived }: ArticleListItem): Filter {
  if (archived) return 'archived';
  return state === 'published' && hasChanges ? 'changes' : state;
}

const STATE_LOOK: Record<Filter, string> = {
  draft: 'border-2 border-ink bg-paper text-ink',
  scheduled: 'border-2 border-ink bg-surface-muted text-ink',
  published: 'border-2 border-ink bg-ink text-paper',
  changes: 'border-2 border-accent bg-accent text-ink',
  archived: 'border-2 border-dashed border-ink bg-surface-muted text-ink',
};

function ArticleRow({ item }: { item: ArticleListItem }) {
  const t = useT();
  const { text, moment } = useTexts();
  const filter = filterOf(item);
  const scheduledText = item.hasChanges ? 'state.scheduledChanges' : 'state.scheduledFor';
  return (
    <li className="flex flex-col gap-1.5 border-b-2 border-border py-4" data-testid="article-row">
      <Link
        to={articlePath(item.id)}
        lang={item.language}
        className="max-w-full self-start text-2xl font-black break-words underline decoration-accent decoration-2 underline-offset-4"
        data-testid="article-row-link"
      >
        {item.headline}
      </Link>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-meta font-semibold text-text-meta">
        <span
          className={`px-2 py-0.5 font-extrabold ${STATE_LOOK[filter]}`}
          data-testid={item.archived ? 'article-row-archived' : 'article-row-state'}
        >
          {item.state === 'scheduled' && !item.archived
            ? text(scheduledText, { time: moment(item.publishedAt ?? '') })
            : text(`state.${filter}`)}
        </span>
        {item.writtenWithAi && <AiLabel testId="article-row-ai" />}
        {item.flagged && <FlagLabel testId="article-row-flag" mayBeChanged={item.writtenWithAi} />}
        <span>{item.contributorName ?? text('list.noAuthor')}</span>
        <span>{item.language ? t(`language.${item.language}`) : text('list.noLanguage')}</span>
        <span>{text('list.changed', { time: moment(item.changedAt) })}</span>
      </div>
    </li>
  );
}

/** Every article, the most recently changed first (FR2). */
export function ArticleListPage() {
  const { text } = useTexts();
  const { data: articles, error, reload } = useLoaded(listEditorialArticles);
  // In the address, so that the choice is still there when the editor comes back from an article.
  const [params, setParams] = useSearchParams();
  // Set by the article's page after a permanent delete (US-0612 FR4.2, NFR2).
  const deleted = (useLocation().state as PlaceState | null)?.deleted;
  const search = params.get('q') ?? '';
  const filter = FILTERS.find((name) => name === params.get('status'));
  const [limit, setLimit] = useState(PAGE_SIZE);

  const choose = (name: string, value: string) => {
    setLimit(PAGE_SIZE);
    setParams(
      (now) => {
        const next = new URLSearchParams(now);
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace: true },
    );
  };

  const wanted = search.trim().toLocaleLowerCase('sv');
  const matching = (articles ?? []).filter(
    (item) =>
      (filter ? filterOf(item) === filter : !item.archived) &&
      item.headline.toLocaleLowerCase('sv').includes(wanted),
  );
  const shown = matching.slice(0, limit);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle>{text('list.title')}</PageTitle>
        <Link
          to={articlePath(NEW_ARTICLE)}
          className="inline-flex min-h-11 items-center bg-ink px-4.5 text-base font-bold text-paper no-underline decoration-accent decoration-3 underline-offset-4 hover:underline"
          data-testid="new-article"
        >
          {text('list.new')}
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={text('list.search')}>
          {(control) => (
            <input
              {...control}
              type="search"
              value={search}
              onChange={(event) => choose('q', event.target.value)}
              className={inputClass}
              data-testid="list-search"
            />
          )}
        </Field>
        <Field label={text('list.state')}>
          {(control) => (
            <select
              {...control}
              value={filter ?? ''}
              onChange={(event) => choose('status', event.target.value)}
              className={inputClass}
              data-testid="list-state"
            >
              <option value="">{text('list.allStates')}</option>
              {FILTERS.map((name) => (
                <option key={name} value={name}>
                  {text(name === 'archived' ? 'list.archived' : `state.${name}`)}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      {deleted && (
        <Message kind={deleted === 'done' ? 'info' : 'error'} testId="list-deleted">
          {text(deleted === 'done' ? 'list.deleted' : 'list.deletedImagesLeft')}
        </Message>
      )}
      {error && <LoadError title="list.failed" error={error} onRetry={reload} />}
      {!articles && !error && <Loading />}
      {articles && (
        <>
          <p
            role="status"
            className="m-0 text-meta font-semibold text-text-meta"
            data-testid="list-count"
          >
            {matching.length > 0
              ? text('list.count', { shown: shown.length, total: matching.length })
              : text(articles.length === 0 ? 'list.empty' : 'list.noMatch')}
          </p>
          <ul className="m-0 list-none border-t-2 border-border p-0 empty:hidden">
            {shown.map((item) => (
              <ArticleRow key={item.id} item={item} />
            ))}
          </ul>
          {matching.length > limit && (
            <Button
              onClick={() => setLimit((now) => now + PAGE_SIZE)}
              testId="list-more"
              className="self-start"
            >
              {text('list.more')}
            </Button>
          )}
        </>
      )}
    </div>
  );
}
