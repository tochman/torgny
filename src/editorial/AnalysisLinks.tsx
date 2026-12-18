import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n/language';
import {
  handleWithdrawal,
  linkAnalysis,
  listAnalyses,
  listArticleAnalyses,
} from '../resources/editorialResource';
import { AnalysisFacts, FlagLabel } from './AnalysisParts';
import { type AnalysisSummary, type LinkedAnalysis, titleIn } from './analysisModel';
import { analysisPath } from './paths';
import { useSession } from './sessionContext';
import { type TextKey, useTexts } from './texts';
import { Button, Field, LoadError, Loading, Message, inputClass } from './ui';
import { useLoaded } from './useLoaded';

/** So many are offered at once. Searching finds the others. */
const MAX_CHOICES = 10;

/** One analysis that the article builds on, with the flag when it has been withdrawn (FR6.3). */
function LinkedRow({
  analysis,
  isOrigin,
  canRemove,
  busy,
  onHandle,
  onRemove,
}: {
  analysis: LinkedAnalysis;
  /** The article was written from it. The panel about the draft shows how it has changed. */
  isOrigin: boolean;
  canRemove: boolean;
  busy: boolean;
  onHandle: () => void;
  onRemove: () => void;
}) {
  const { text, moment } = useTexts();
  const { language } = useLanguage();
  const title = titleIn(analysis.title, language);
  const person = (name?: string) => name ?? text('edit.unknownPerson');
  return (
    <li
      className="flex flex-col gap-2 border-b-2 border-border pb-4 break-words"
      data-testid="linked-analysis"
    >
      <Link
        to={analysisPath(analysis.id)}
        lang={title.language}
        className="max-w-full self-start text-lg font-extrabold underline decoration-accent decoration-2 underline-offset-3"
        data-testid="linked-analysis-link"
      >
        {title.text}
      </Link>
      <AnalysisFacts analysis={analysis} />
      {analysis.flagged && !isOrigin && (
        <div
          className="flex flex-col items-start gap-2.5 border-2 border-status-note p-3"
          data-testid="withdrawal-flag"
        >
          <FlagLabel testId="withdrawal-flag-label" />
          <p className="m-0 text-base font-semibold">
            {text('flag.text', {
              source: analysis.sourceName,
              time: moment(analysis.withdrawnAt ?? ''),
            })}
          </p>
          <Button
            disabled={busy}
            aria-label={text('flag.handleNamed', { title: title.text })}
            onClick={onHandle}
            testId="handle-withdrawal"
          >
            {text('flag.handle')}
          </Button>
        </div>
      )}
      {analysis.withdrawnAt && !analysis.flagged && analysis.handledAt && !isOrigin && (
        <p className="m-0 text-meta font-semibold" data-testid="withdrawal-handled">
          {text('flag.handled', {
            time: moment(analysis.handledAt),
            name: person(analysis.handledBy),
          })}
        </p>
      )}
      <p className="m-0 text-meta font-medium text-text-muted">
        {text('links.linked', {
          time: moment(analysis.linkedAt),
          name: person(analysis.linkedBy),
        })}
      </p>
      {isOrigin && (
        <p className="m-0 text-meta font-semibold" data-testid="link-fixed">
          {text('links.origin')}
        </p>
      )}
      {canRemove && !isOrigin && (
        <Button
          disabled={busy}
          aria-label={text('links.removeNamed', { title: title.text })}
          onClick={onRemove}
          testId="remove-link"
          className="self-start"
        >
          {text('links.remove')}
        </Button>
      )}
    </li>
  );
}

/** Finds an analysis to link to. Loaded only when an editor wants to add one. */
function AnalysisChooser({
  linked,
  busy,
  onChoose,
}: {
  linked: LinkedAnalysis[];
  busy: boolean;
  onChoose: (analysis: AnalysisSummary) => void;
}) {
  const { text } = useTexts();
  const { language } = useLanguage();
  const { data, error, reload } = useLoaded(listAnalyses);
  const [search, setSearch] = useState('');

  const wanted = search.trim().toLocaleLowerCase('sv');
  const matching = (data?.analyses ?? []).filter(
    ({ id, title }) =>
      !linked.some((link) => link.id === id) &&
      [title.sv, title.en].some((words) => words?.toLocaleLowerCase('sv').includes(wanted)),
  );

  return (
    <div className="flex flex-col gap-3" data-testid="analysis-chooser">
      <Field label={text('analyses.search')}>
        {(control) => (
          <input
            {...control}
            type="search"
            autoFocus
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className={inputClass}
            data-testid="chooser-search"
          />
        )}
      </Field>
      {error && <LoadError title="analyses.failed" error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && (
        <>
          <p role="status" className="m-0 text-meta font-semibold" data-testid="chooser-count">
            {matching.length > 0
              ? text('list.count', {
                  shown: Math.min(matching.length, MAX_CHOICES),
                  total: matching.length,
                })
              : text('links.noMatch')}
          </p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {matching.slice(0, MAX_CHOICES).map((analysis) => {
              const title = titleIn(analysis.title, language);
              return (
                <li key={analysis.id}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onChoose(analysis)}
                    className="flex min-h-11 w-full cursor-pointer flex-col items-start gap-1 border-2 border-ink bg-paper p-2.5 text-left hover:bg-surface-muted"
                    data-testid="choose-analysis"
                  >
                    <span
                      lang={title.language}
                      className="max-w-full text-base font-bold break-words"
                    >
                      {title.text}
                    </span>
                    <span className="text-meta font-semibold text-text-meta">
                      {text(`analysisStatus.${analysis.status}`)}, {analysis.publishedOn}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

export interface AnalysisLinksProps {
  articleId: string;
  /** The article publishes an analysis: its link is shown, and cannot be changed (review FR4.3). */
  isAnalysis: boolean;
  /** The analysis that the job wrote the article from: that link cannot be removed. */
  originId?: string;
  /** A link was added or removed, so readers may have other sources than these (review FR6.2). */
  onLinked: () => void;
  /** The linked analyses as they are now, for the line under the section's heading (US-0613 FR3.3). */
  onLoaded?: (linked: LinkedAnalysis[]) => void;
}

/**
 * Which analyses a saved article builds on (FR6). Every change is stored at once, beside the
 * article: what is written, its revision and its publication are not touched.
 */
export function AnalysisLinks({
  articleId,
  isAnalysis,
  originId,
  onLinked,
  onLoaded,
}: AnalysisLinksProps) {
  const { text } = useTexts();
  const { run } = useSession();
  const request = useCallback(() => listArticleAnalyses(articleId), [articleId]);
  const { data, error, reload } = useLoaded(request);
  /** What the last change answered. It is newer than what was loaded. */
  const [changed, setChanged] = useState<LinkedAnalysis[] | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; key: TextKey } | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const linked = changed ?? data;
  useEffect(() => {
    if (linked) onLoaded?.(linked);
  }, [linked, onLoaded]);

  const send = async (change: ReturnType<typeof linkAnalysis>, done: TextKey) => {
    setMessage(null);
    setWorking(true);
    const result = await run(change);
    setWorking(false);
    if (result.ok && result.data.outcome === 'done') {
      setChanged(result.data.analyses);
      setChoosing(false);
      setMessage({ kind: 'info', key: done });
      if (done !== 'flag.doneHandled') onLinked();
    } else {
      setMessage({ kind: 'error', key: 'links.failed' });
      // The answer may have been lost, but not the change. Show how it is.
      setChanged(null);
      reload();
    }
    // The button that was used may be gone: keep the keyboard's place here.
    titleRef.current?.focus();
  };

  return (
    <section
      aria-labelledby="links-title"
      className="flex flex-col gap-4"
      data-testid="analysis-links"
    >
      {/* Inside the "Source analysis" section. */}
      <h3 id="links-title" ref={titleRef} tabIndex={-1} className="m-0 text-lg font-black">
        {text(isAnalysis ? 'links.publishedTitle' : 'links.title')}
      </h3>
      <p className="m-0 text-meta font-medium">
        {text(isAnalysis ? 'links.publishedText' : 'links.text')}
      </p>
      {message && (
        <Message kind={message.kind} testId="links-message">
          {text(message.key)}
        </Message>
      )}
      {error && <LoadError title="links.loadFailed" error={error} onRetry={reload} />}
      {!linked && !error && <Loading />}
      {linked && (
        <>
          {linked.length === 0 ? (
            <p className="m-0 text-base font-semibold" data-testid="no-links">
              {text('links.none')}
            </p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-4 p-0">
              {linked.map((analysis) => (
                <LinkedRow
                  key={analysis.id}
                  analysis={analysis}
                  isOrigin={analysis.id === originId}
                  canRemove={!isAnalysis}
                  busy={working}
                  onHandle={() =>
                    void send(handleWithdrawal(articleId, analysis.id), 'flag.doneHandled')
                  }
                  onRemove={() =>
                    void send(linkAnalysis(articleId, analysis.id, false), 'links.doneRemoved')
                  }
                />
              ))}
            </ul>
          )}
          {choosing && (
            <AnalysisChooser
              linked={linked}
              busy={working}
              onChoose={(analysis) =>
                void send(linkAnalysis(articleId, analysis.id, true), 'links.doneAdded')
              }
            />
          )}
          {!isAnalysis && (
            <Button
              aria-expanded={choosing}
              onClick={() => setChoosing((now) => !now)}
              testId="add-link"
              className="self-start"
            >
              {text(choosing ? 'tool.cancel' : 'links.add')}
            </Button>
          )}
        </>
      )}
    </section>
  );
}
