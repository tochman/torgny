import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { FORMATS, LANGUAGES } from '../domain/article';
import { useT } from '../i18n/language';
import { listEditorialArticles } from '../resources/editorialResource';
import { AiLabel, FlagLabel } from './AnalysisParts';
import type { ArticleListItem } from './model';
import { type PlaceState, articlePath, lastListSearch } from './paths';
import { useTexts } from './texts';
import {
  AttentionLabel,
  Button,
  Field,
  ListPage,
  LoadError,
  Loading,
  Message,
  StateBadge,
  inputClass,
} from './ui';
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

/** Written by the job, and nobody has published it yet (US-0613 FR2.3). */
const isUnreviewedAi = (item: ArticleListItem) =>
  item.writtenWithAi && item.state === 'draft' && !item.archived;

/** What an editor should look at: the labels in the row, and the "Needs attention" filter (FR2.3). */
const needsAttention = (item: ArticleListItem) =>
  !item.archived &&
  (item.hasChanges || item.state === 'scheduled' || isUnreviewedAi(item) || item.flagged);

/** The grid of a row and of the column headings above the rows. */
const COLUMNS =
  'lg:grid lg:grid-cols-[minmax(0,1fr)_7.5rem_5.5rem_9rem_10.5rem_7.5rem] lg:items-center lg:gap-3';

function ArticleRow({ item }: { item: ArticleListItem }) {
  const t = useT();
  const { text, moment } = useTexts();
  return (
    <li
      className={`flex flex-col gap-1.5 border-b border-border-soft px-4 py-3 text-meta font-semibold text-text-meta ${COLUMNS}`}
      data-testid="article-row"
    >
      <span className="flex min-w-0 flex-col gap-1.5">
        <Link
          to={articlePath(item.id)}
          lang={item.language}
          className="max-w-full self-start text-xl font-black break-words text-ink underline decoration-accent decoration-2 underline-offset-4"
          data-testid="article-row-link"
        >
          {item.headline}
        </Link>
        <span className="flex flex-wrap gap-1.5 empty:hidden">
          {item.hasChanges && !item.archived && (
            <AttentionLabel testId="article-row-changes">
              {text('attention.changes')}
            </AttentionLabel>
          )}
          {item.state === 'scheduled' && !item.archived && (
            <AttentionLabel testId="article-row-scheduled">
              {text('attention.scheduled', { time: moment(item.publishedAt ?? '') })}
            </AttentionLabel>
          )}
          {item.contributorState && !item.archived && (
            <AttentionLabel testId="article-row-held">
              {text(`held.${item.contributorState}`)}
            </AttentionLabel>
          )}
          {isUnreviewedAi(item) ? (
            <AttentionLabel testId="article-row-ai">{text('attention.ai')}</AttentionLabel>
          ) : (
            item.writtenWithAi && <AiLabel testId="article-row-ai" />
          )}
          {item.flagged && (
            <FlagLabel testId="article-row-flag" mayBeChanged={item.writtenWithAi} />
          )}
        </span>
      </span>
      <span>{t(`format.${item.format}`)}</span>
      <span>{item.language ? t(`language.${item.language}`) : text('list.noLanguage')}</span>
      <span className="break-words">{item.contributorName ?? text('list.noAuthor')}</span>
      <span>{text('list.changed', { time: moment(item.changedAt) })}</span>
      <span className="flex">
        <StateBadge
          state={item.archived ? 'archived' : item.state}
          testId={item.archived ? 'article-row-archived' : 'article-row-state'}
        />
      </span>
    </li>
  );
}

/** One choice among the filters: "all" when nothing is chosen. */
function FilterSelect({
  label,
  all,
  value,
  options,
  onChoose,
  testId,
}: {
  label: string;
  all: string;
  value: string;
  options: { value: string; label: string }[];
  onChoose: (value: string) => void;
  testId: string;
}) {
  return (
    <Field label={label}>
      {(control) => (
        <select
          {...control}
          value={value}
          onChange={(event) => onChoose(event.target.value)}
          className={inputClass}
          data-testid={testId}
        >
          <option value="">{all}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

/** Every article, the most recently changed first, to search and filter (FR2, US-0613 FR2). */
export function ArticleListPage() {
  const t = useT();
  const { text } = useTexts();
  const { data: articles, error, reload } = useLoaded(listEditorialArticles);
  // In the address, so that the choice is still there when the editor comes back from an article.
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  // Set by the article's page after a permanent delete (US-0612 FR4.2, NFR2).
  const deleted = (location.state as PlaceState | null)?.deleted;
  const search = params.get('q') ?? '';
  const filter = FILTERS.find((name) => name === params.get('status'));
  const language = LANGUAGES.find((name) => name === params.get('lang'));
  const format = FORMATS.find((name) => name === params.get('format'));
  const contributor = params.get('by') ?? '';
  const attention = params.get('attention') === '1';
  const [limit, setLimit] = useState(PAGE_SIZE);

  // The way back from an article returns to this view (US-0613 FR1.4).
  useEffect(() => {
    lastListSearch.articles = location.search;
  }, [location.search]);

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
  const clear = () => {
    setLimit(PAGE_SIZE);
    setParams(new URLSearchParams(), { replace: true });
  };

  const all = articles ?? [];
  const contributors = [
    ...new Set(all.flatMap((item) => (item.contributorName ? [item.contributorName] : []))),
  ].sort((a, b) => a.localeCompare(b, 'sv'));
  const waiting = all.filter(needsAttention).length;

  const wanted = search.trim().toLocaleLowerCase('sv');
  const matching = all
    .filter(
      (item) =>
        (filter ? filterOf(item) === filter : !item.archived) &&
        (!language || item.language === language) &&
        (!format || item.format === format) &&
        (!contributor || item.contributorName === contributor) &&
        (!attention || needsAttention(item)) &&
        item.headline.toLocaleLowerCase('sv').includes(wanted),
    )
    // The most recently changed first; the order stays as given among those changed at once (FR2.4).
    .sort((a, b) => Date.parse(b.changedAt) - Date.parse(a.changedAt));
  const shown = matching.slice(0, limit);

  const filters = (
    <>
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
      <FilterSelect
        label={text('list.state')}
        all={text('list.allStates')}
        value={filter ?? ''}
        options={FILTERS.map((name) => ({
          value: name,
          label: text(name === 'archived' ? 'list.archived' : `state.${name}`),
        }))}
        onChoose={(value) => choose('status', value)}
        testId="list-state"
      />
      <FilterSelect
        label={text('list.language')}
        all={text('list.allLanguages')}
        value={language ?? ''}
        options={LANGUAGES.map((name) => ({ value: name, label: t(`language.${name}`) }))}
        onChoose={(value) => choose('lang', value)}
        testId="list-language"
      />
      <FilterSelect
        label={text('list.format')}
        all={text('list.allFormats')}
        value={format ?? ''}
        options={FORMATS.map((name) => ({ value: name, label: t(`format.${name}`) }))}
        onChoose={(value) => choose('format', value)}
        testId="list-format"
      />
      <FilterSelect
        label={text('list.contributor')}
        all={text('list.allContributors')}
        value={contributor}
        options={contributors.map((name) => ({ value: name, label: name }))}
        onChoose={(value) => choose('by', value)}
        testId="list-contributor"
      />
      <Button
        look={attention ? 'accent' : 'secondary'}
        aria-pressed={attention}
        onClick={() => choose('attention', attention ? '' : '1')}
        testId="list-attention"
      >
        {text('list.attention', { count: waiting })}
      </Button>
    </>
  );

  return (
    <ListPage
      title={text('list.title')}
      count={
        articles && (
          <p
            role="status"
            className="m-0 text-meta font-semibold text-text-meta"
            data-testid="list-count"
          >
            {matching.length > 0
              ? text('list.count', { shown: shown.length, total: matching.length })
              : text(articles.length === 0 ? 'list.empty' : 'list.noMatch')}
          </p>
        )
      }
      filters={filters}
    >
      {deleted && (
        <Message kind={deleted === 'done' ? 'info' : 'error'} testId="list-deleted">
          {text(deleted === 'done' ? 'list.deleted' : 'list.deletedImagesLeft')}
        </Message>
      )}
      {error && <LoadError title="list.failed" error={error} onRetry={reload} />}
      {!articles && !error && <Loading />}
      {articles && matching.length === 0 && articles.length > 0 && (
        // The count above says that nothing matches (FR2.6).
        <div className="flex border border-border bg-paper p-4">
          <Button onClick={clear} testId="list-clear">
            {text('list.clear')}
          </Button>
        </div>
      )}
      {shown.length > 0 && (
        <div className="border border-border bg-paper">
          {/* Only for the eye: every cell in a row says what it is. */}
          <div
            aria-hidden="true"
            className={`hidden border-b-2 border-ink px-4 py-2.5 text-sm font-extrabold tracking-wide text-text-meta uppercase ${COLUMNS}`}
          >
            <span>{text('list.colHeadline')}</span>
            <span>{text('list.colFormat')}</span>
            <span>{text('list.colLanguage')}</span>
            <span>{text('list.colContributor')}</span>
            <span>{text('list.colChanged')}</span>
            <span>{text('list.colState')}</span>
          </div>
          <ul className="m-0 list-none p-0">
            {shown.map((item) => (
              <ArticleRow key={item.id} item={item} />
            ))}
          </ul>
        </div>
      )}
      {matching.length > limit && (
        <Button
          onClick={() => setLimit((now) => now + PAGE_SIZE)}
          testId="list-more"
          className="self-start"
        >
          {text('list.more')}
        </Button>
      )}
    </ListPage>
  );
}
