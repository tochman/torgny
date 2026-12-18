import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../i18n/language';
import { listAnalyses } from '../resources/editorialResource';
import { AnalysisFacts } from './AnalysisParts';
import {
  ANALYSIS_STATUSES,
  type AnalysisSource,
  type AnalysisSummary,
  DECISIONS,
  type FetchFailure,
  titleIn,
} from './analysisModel';
import { analysisPath, lastListSearch } from './paths';
import { useTexts } from './texts';
import { Button, Field, ListPage, LoadError, Loading, Message, inputClass } from './ui';
import { useLoaded } from './useLoaded';

const PAGE_SIZE = 50;
const DECISION_CHOICES = ['undecided', ...DECISIONS] as const;
/** The sources are read once an hour. After this long, something is wrong (FR4.5). */
const LATE_AFTER_MS = 3 * 60 * 60 * 1000;

/** When a source was last read, and a warning when that is too long ago (FR4.5). */
function SourceState({ source, now }: { source: AnalysisSource; now: number }) {
  const { text, moment, failure } = useTexts();
  const read = source.readAt
    ? text('analyses.read', { source: source.name, time: moment(source.readAt) })
    : text('analyses.neverRead', { source: source.name });
  const isLate = !source.readAt || now - Date.parse(source.readAt) > LATE_AFTER_MS;
  const why = source.failedAt && source.failure && (
    <span className="block" data-testid="source-failure">
      {text('analyses.readFailed', {
        time: moment(source.failedAt),
        reason: failure(source.failure, source.failureDetail),
      })}
    </span>
  );
  if (!isLate) {
    return (
      <p className="m-0 text-meta font-semibold text-text-meta" data-testid="source-read">
        {read}
        {why}
      </p>
    );
  }
  return (
    <Message kind="error" testId="source-late">
      {source.readAt ? `${read} ${text('analyses.late')}` : read}
      {why}
    </Message>
  );
}

function AnalysisRow({ analysis }: { analysis: AnalysisSummary }) {
  const { language } = useLanguage();
  const title = titleIn(analysis.title, language);
  return (
    <li className="flex flex-col gap-1.5 border-b-2 border-border py-4" data-testid="analysis-row">
      <Link
        to={analysisPath(analysis.id)}
        lang={title.language}
        className="max-w-full self-start text-2xl font-black break-words underline decoration-accent decoration-2 underline-offset-4"
        data-testid="analysis-row-link"
      >
        {title.text}
      </Link>
      <AnalysisFacts analysis={analysis} />
    </li>
  );
}

/** Those that could not be fetched, apart from the received ones (FR4.4). */
function Failures({ failures }: { failures: FetchFailure[] }) {
  const { text, moment, failure } = useTexts();
  if (failures.length === 0) return null;
  return (
    <section
      aria-labelledby="failures-title"
      className="flex flex-col gap-2.5 border-2 border-status-note p-4.5"
      data-testid="fetch-failures"
    >
      <h2 id="failures-title" className="m-0 text-2xl font-black">
        {text('failures.title')}
      </h2>
      <p className="m-0 text-base font-medium">{text('failures.text')}</p>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {failures.map((item) => (
          <li
            key={`${item.sourceName} ${item.externalId}`}
            className="flex flex-col gap-0.5 text-base font-medium break-words"
            data-testid="fetch-failure"
          >
            <strong className="font-extrabold">{item.externalId}</strong>
            <span>{failure(item.reason, item.detail)}</span>
            <span className="text-meta text-text-muted">
              {item.sourceName}, {moment(item.failedAt)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Analyses received from other sites, the newest first (FR4). */
export function AnalysesPage() {
  const { text } = useTexts();
  const { data, error, reload } = useLoaded(listAnalyses);
  const [openedAt] = useState(() => Date.now());
  // In the address, so that the choice is still there when the editor comes back from an analysis.
  const [params, setParams] = useSearchParams();
  const search = params.get('q') ?? '';
  const status = ANALYSIS_STATUSES.find((name) => name === params.get('status'));
  const decision = DECISION_CHOICES.find((name) => name === params.get('decision'));
  const [limit, setLimit] = useState(PAGE_SIZE);
  const { search: address } = useLocation();

  // The way back from an analysis returns to this view (US-0613 FR1.4).
  useEffect(() => {
    lastListSearch.analyses = address;
  }, [address]);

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
  const analyses = data?.analyses ?? [];
  const matching = analyses.filter(
    ({ title, status: its, decision: decided = 'undecided' }) =>
      (!status || its === status) &&
      (!decision || decided === decision) &&
      [title.sv, title.en].some((words) => words?.toLocaleLowerCase('sv').includes(wanted)),
  );
  const shown = matching.slice(0, limit);
  // Said only while it is true of every one of them (review FR2.4).
  const noneApproved = analyses.every((item) => item.decision !== 'selected' && !item.published);

  const count = data && (
    <p
      role="status"
      className="m-0 text-meta font-semibold text-text-meta"
      data-testid="analyses-count"
    >
      {matching.length > 0
        ? text('list.count', { shown: shown.length, total: matching.length })
        : text(analyses.length === 0 ? 'analyses.empty' : 'analyses.noMatch')}
    </p>
  );

  const intro = data && (
    <>
      <p className="m-0 max-w-reading text-md font-medium" data-testid="analyses-intro">
        {text(noneApproved ? 'analyses.notApproved' : 'analyses.made')}
      </p>
      <div className="flex flex-col gap-2">
        {data.sources.map((source) => (
          <SourceState key={source.id} source={source} now={openedAt} />
        ))}
      </div>
      <Failures failures={data.failures} />
    </>
  );

  // The same layout as the article list (US-0613 FR4.1).
  return (
    <ListPage
      title={text('analyses.title')}
      count={count}
      intro={intro}
      filters={
        data && (
          <>
            <Field label={text('analyses.search')}>
              {(control) => (
                <input
                  {...control}
                  type="search"
                  value={search}
                  onChange={(event) => choose('q', event.target.value)}
                  className={inputClass}
                  data-testid="analyses-search"
                />
              )}
            </Field>
            <Field label={text('analyses.status')}>
              {(control) => (
                <select
                  {...control}
                  value={status ?? ''}
                  onChange={(event) => choose('status', event.target.value)}
                  className={inputClass}
                  data-testid="analyses-status"
                >
                  <option value="">{text('analyses.allStatuses')}</option>
                  {ANALYSIS_STATUSES.map((name) => (
                    <option key={name} value={name}>
                      {text(`analysisStatus.${name}`)}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label={text('analyses.decision')}>
              {(control) => (
                <select
                  {...control}
                  value={decision ?? ''}
                  onChange={(event) => choose('decision', event.target.value)}
                  className={inputClass}
                  data-testid="analyses-decision"
                >
                  <option value="">{text('analyses.allStatuses')}</option>
                  {DECISION_CHOICES.map((name) => (
                    <option key={name} value={name}>
                      {text(`decision.${name}`)}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          </>
        )
      }
    >
      {error && <LoadError title="analyses.failed" error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && (
        <>
          <ul className="m-0 list-none border border-border bg-paper px-4 py-0 empty:hidden">
            {shown.map((analysis) => (
              <AnalysisRow key={analysis.id} analysis={analysis} />
            ))}
          </ul>
          {matching.length > limit && (
            <Button
              onClick={() => setLimit((now) => now + PAGE_SIZE)}
              testId="analyses-more"
              className="self-start"
            >
              {text('list.more')}
            </Button>
          )}
        </>
      )}
    </ListPage>
  );
}
