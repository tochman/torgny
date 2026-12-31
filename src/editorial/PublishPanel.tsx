import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  discardChanges,
  getEditorialArticle,
  publishArticle,
  unpublishArticle,
} from '../resources/editorialResource';
import { ConfirmDialog } from './Dialog';
import { useFieldErrors } from './fieldProblems';
import {
  type ArticleContent,
  type Conflict,
  type EditorialArticle,
  type Problem,
  type PublishAction,
  type PublishOutcome,
  type ReviewRecord,
  type StateChanged,
  type Submission,
  sameContent,
} from './model';
import { imagesWithoutCredit, publishProblems } from './publishCheck';
import { useSession } from './sessionContext';
import { fromSwedishTime, toSwedishTime } from './stockholmTime';
import { type TextKey, useTexts } from './texts';
import { Button, Field, Message, StateBadge, inputClass } from './ui';
import { TextState } from './WritingParts';

export interface PublishPanelProps {
  /** The article as it is stored; null before the first save. */
  article: EditorialArticle | null;
  content: ArticleContent;
  hasUnsaved: boolean;
  /** Something is being saved: nothing can be published meanwhile. */
  busy: boolean;
  /** Saves what is written. Null when that did not work; the page then says why. */
  save: () => Promise<EditorialArticle | null>;
  /** The stored article after a change. `replaceText`: what is written is replaced by it. */
  onChanged: (article: EditorialArticle, replaceText: boolean) => void;
  onProblems: (problems: Problem[]) => void;
  /** state_changed: the contributor has gone on with their text, which editors then do not have (after BR4.3). */
  onConflict: (conflict: Conflict | StateChanged) => void;
  /**
   * What happened last to a contributor's text that is not as it was. True when the page says what was done
   * (decisions BR1.3).
   */
  onRecord?: (record: ReviewRecord) => boolean;
  onWorking: (working: boolean) => void;
  /** Save and Preview, which sit here beside Publish (US-0613 FR3.5). */
  actions?: ReactNode;
}

type Ask = {
  title: TextKey;
  text: string;
  confirm: TextKey;
  action: () => Promise<void>;
} | null;

/** What is said when it is done. A text can have been public although it had a time (after BR3.3). */
type Done = TextKey | ((wasPublic: boolean) => TextKey);

/**
 * Publishing, scheduling, changes, discarding and unpublishing (FR7), with Save and Preview: always
 * open at the top of the side column (US-0613 FR3.5). Archiving is apart, at the bottom (FR3.6).
 */
export function PublishPanel({
  article,
  content,
  hasUnsaved,
  busy,
  save,
  onChanged,
  onProblems,
  onConflict,
  onRecord,
  onWorking,
  actions,
}: PublishPanelProps) {
  const { text, moment } = useTexts();
  const { run } = useSession();
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; key: TextKey } | null>(null);
  /** What is being done, in words. */
  const [working, setWorking] = useState<TextKey | null>(null);
  const [time, setTime] = useState<{ date: string; time: string } | null>(null);
  const [timeProblem, setTimeProblem] = useState<string | null>(null);
  const [ask, setAsk] = useState<Ask>(null);
  const errorsOf = useFieldErrors(
    timeProblem ? [{ field: 'publish_at', reason: timeProblem }] : [],
  );

  // The button that was used may be gone, such as "Publish now": keep the keyboard's place here.
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (message && document.activeElement === document.body) titleRef.current?.focus();
  }, [message]);

  const state = article?.state ?? 'draft';
  const hasChanges = article?.hasChanges === true || hasUnsaved;
  const wasPublished = state === 'draft' && article?.slugLocked === true;
  const isAnalysis = article?.analysis !== undefined;
  const submission = article?.submission;
  const isWaiting = submission?.state === 'waiting';
  const markedClaims = article?.draft?.markedClaims ?? 0;
  // What would become public by time alone, also if the analysis was withdrawn in between, cannot be
  // scheduled: an analysis (review FR4.2), and a first publication of what the job wrote (drafts FR4.6).
  const canSchedule = !isAnalysis && !(article?.draft && !article.slugLocked);
  // A changed link or mark reaches readers when the article is published again (review FR6.2).
  const sourcesChanged = state !== 'draft' && article?.sourcesChanged === true;
  const withoutCredit = imagesWithoutCredit(content, isAnalysis);
  const disabled = busy || working !== null;

  /** Sends one change and shows how it went. */
  const send = async (
    stored: EditorialArticle,
    request: ReturnType<typeof publishArticle>,
    done: Done,
    replaceText = false,
  ) => {
    const result = await run(request);
    if (!result.ok) {
      setMessage({ kind: 'error', key: 'publish.failed' });
      if (result.error !== 'network') return;
      // The answer was lost, perhaps not the change. Never say that nothing happened without looking.
      const now = await run(getEditorialArticle(stored.id));
      if (now.ok && !now.data && submission) {
        // Editors do not have the text any more, so its contributor has gone on with it.
        setMessage(null);
        return onConflict({ outcome: 'state_changed', contributorState: 'working' });
      }
      if (now.ok && now.data && now.data.revision !== stored.revision) {
        // For a contributor's text the last decision says what was done, and by whom.
        const record = now.data.submission?.records.at(-1);
        if (record && onRecord?.(record)) return setMessage(null);
        // Taking down always leaves such a record. Without one it was not done, and what is written here stays.
        const replaces = replaceText && typeof done !== 'function';
        if (!replaces && !sameContent(now.data.content, stored.content)) {
          // It was not this change but somebody else's: their text must not be overwritten.
          setMessage(null);
          onConflict({
            outcome: 'conflict',
            changedAt: now.data.savedAt,
            changedBy: now.data.savedBy,
            record,
          });
          return;
        }
        onChanged(now.data, replaces);
        setMessage({ kind: 'info', key: 'publish.stateChanged' });
      } else if (!now.ok) {
        setMessage({ kind: 'error', key: 'publish.unknown' });
      }
      return;
    }
    const answer: PublishOutcome = result.data;
    switch (answer.outcome) {
      case 'done':
        setTime(null);
        onChanged(answer.article, replaceText);
        return setMessage({
          kind: 'info',
          key: typeof done === 'function' ? done(answer.wasPublic) : done,
        });
      case 'problems':
        return onProblems(answer.problems);
      case 'conflict':
        return onConflict(answer);
      case 'time_passed':
        return setTimeProblem('passed');
      case 'time_invalid':
        return setTimeProblem('invalid');
      case 'state_changed': {
        if (answer.contributorState === 'working' || answer.contributorState === 'left') {
          return onConflict(answer);
        }
        if (answer.record && onRecord?.(answer.record)) return;
        // For example a scheduled article whose time has come since the page was opened.
        const now = await run(getEditorialArticle(stored.id));
        if (now.ok && now.data) onChanged(now.data, false);
        return setMessage({ kind: 'error', key: 'publish.stateChanged' });
      }
      case 'not_found':
        return setMessage({ kind: 'error', key: 'publish.failed' });
    }
  };

  const work = async (task: () => Promise<void>, doing: TextKey = 'publish.working') => {
    setAsk(null);
    setMessage(null);
    setTimeProblem(null);
    setWorking(doing);
    onWorking(true);
    await task();
    setWorking(null);
    onWorking(false);
  };

  /** Checks and saves what is written, and then publishes exactly that. */
  const publish = (action: PublishAction, done: TextKey, publishAt?: string) =>
    work(async () => {
      const problems = publishProblems(content, isAnalysis, article?.id);
      onProblems(problems);
      if (problems.length > 0) return;
      const stored = hasUnsaved || !article ? await save() : article;
      if (stored)
        await send(stored, publishArticle(stored.id, stored.revision, action, publishAt), done);
    });

  /** A new publication of something that has been published before gets a new date: ask first. */
  const publishAgain = (action: () => Promise<void>) => {
    if (!wasPublished) return void action();
    setAsk({
      title: 'publish.againTitle',
      text: text('publish.againText'),
      confirm: 'publish.againConfirm',
      action,
    });
  };

  const submitTime = () => {
    if (!time) return;
    setMessage(null);
    const chosen = fromSwedishTime(time);
    if (!chosen.ok) return setTimeProblem(chosen.error);
    if (new Date(chosen.data) <= new Date()) return setTimeProblem('passed');
    if (state === 'scheduled' && article) {
      // Only the time changes; the scheduled text stays as it is.
      return void work(() =>
        send(
          article,
          publishArticle(article.id, article.revision, 'reschedule', chosen.data),
          'publish.doneScheduled',
        ),
      );
    }
    publishAgain(() => publish('schedule', 'publish.doneScheduled', chosen.data));
  };

  const unpublish = (stored: EditorialArticle, done: TextKey) =>
    work(() => send(stored, unpublishArticle(stored.id, stored.revision), done));

  /**
   * Takes a contributor's text off the site, or its time away, which also changes what the contributor has: always asks
   * first, and says what happens to the text (after BR3.1 to BR3.4). The page then shows what readers saw.
   */
  const askToTakeDown = (
    stored: EditorialArticle,
    { contributorName: name, hasAccess }: Submission,
  ) => {
    const hadTime = stored.state === 'scheduled';
    const says = hadTime
      ? text(hasAccess ? 'cancelTime.text' : 'cancelTime.textNoAccess', {
          name,
          time: moment(stored.publishedAt ?? ''),
        })
      : text(hasAccess ? 'takeDown.text' : 'publish.unpublishText', { name });
    const done = (wasPublic: boolean): TextKey => {
      if (!hadTime) return 'takeDown.done';
      return wasPublic ? 'takeDown.hadPassed' : 'cancelTime.done';
    };
    setAsk({
      title: hadTime ? 'cancelTime.title' : 'takeDown.title',
      text: hasChanges ? `${says} ${text('takeDown.changes')}` : says,
      confirm: hadTime ? 'cancelTime.confirm' : 'publish.unpublish',
      action: () =>
        work(
          () => send(stored, unpublishArticle(stored.id, stored.revision), done, true),
          hadTime ? 'cancelTime.working' : 'takeDown.working',
        ),
    });
  };

  return (
    <section
      aria-labelledby="publish-title"
      className="flex flex-col gap-4 border-2 border-ink bg-paper p-4.5"
      data-testid="publish-panel"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h2 id="publish-title" ref={titleRef} tabIndex={-1} className="m-0 text-2xl font-black">
          {text('publish.title')}
        </h2>
        {isWaiting ? (
          <TextState state="waiting" />
        ) : (
          <StateBadge state={state} testId="publish-badge" />
        )}
      </div>
      <div className="flex flex-col gap-1.5 text-base font-medium" data-testid="publish-state">
        <p className="m-0">
          {state === 'draft'
            ? text(isWaiting ? 'submission.waits' : 'publish.draft')
            : text(`publish.${state}`, { time: moment(article?.publishedAt ?? '') })}
        </p>
        {state !== 'draft' && hasChanges && (
          <p className="m-0 font-bold">
            {text(state === 'published' ? 'publish.publishedChanges' : 'publish.scheduledOlder')}
          </p>
        )}
        {sourcesChanged && (
          <p className="m-0 font-bold" data-testid="sources-changed">
            {text(
              state === 'published' ? 'publish.sourcesChanged' : 'publish.sourcesChangedScheduled',
            )}
          </p>
        )}
      </div>

      {withoutCredit > 0 && (
        <p className="m-0 text-meta font-semibold text-status-note" data-testid="credit-missing">
          {text('publish.creditMissing', { count: withoutCredit })}
        </p>
      )}

      {markedClaims > 0 && (
        <p className="m-0 text-meta font-semibold text-status-note" data-testid="claims-marked">
          {text('publish.claimsMarked', { count: markedClaims })}
        </p>
      )}

      <div className="flex flex-wrap gap-2.5">
        {state === 'published' && (hasChanges || sourcesChanged) && (
          <Button
            look="primary"
            disabled={disabled}
            onClick={() => void publish('update', 'publish.doneChanges')}
            testId="publish-changes"
          >
            {text(hasChanges ? 'publish.changes' : 'publish.sources')}
          </Button>
        )}
        {state === 'scheduled' && (hasChanges || sourcesChanged) && (
          <Button
            look="primary"
            disabled={disabled}
            onClick={() => void publish('update', 'publish.doneScheduledUpdate')}
            testId="publish-update-scheduled"
          >
            {text('publish.updateScheduled')}
          </Button>
        )}
        {state !== 'published' && (
          <Button
            look={state === 'draft' ? 'primary' : 'secondary'}
            disabled={disabled}
            onClick={() => publishAgain(() => publish('publish', 'publish.doneNow'))}
            testId="publish-now"
          >
            {text(submission?.contributorState === 'unchanged' ? 'publish.again' : 'publish.now')}
          </Button>
        )}
        {state !== 'published' && !time && canSchedule && (
          <Button
            disabled={disabled}
            onClick={() =>
              setTime(
                article?.publishedAt
                  ? toSwedishTime(new Date(article.publishedAt))
                  : { date: '', time: '' },
              )
            }
            testId="publish-choose-time"
          >
            {text(state === 'scheduled' ? 'publish.change' : 'publish.choose')}
          </Button>
        )}
      </div>

      {actions}

      {state !== 'published' && time && (
        <div className="flex flex-col gap-3.5" data-testid="publish-time-form">
          <Field label={text('publish.date')} name="publish_at" errors={errorsOf('publish_at')}>
            {(control) => (
              <input
                {...control}
                type="date"
                value={time.date}
                onChange={(event) => setTime({ ...time, date: event.target.value })}
                className={inputClass}
                data-testid="publish-date"
              />
            )}
          </Field>
          <Field label={text('publish.time')}>
            {(control) => (
              <input
                {...control}
                type="time"
                value={time.time}
                onChange={(event) => setTime({ ...time, time: event.target.value })}
                className={inputClass}
                data-testid="publish-time"
              />
            )}
          </Field>
          <div className="flex flex-wrap gap-2.5">
            <Button
              onClick={() => {
                setTime(null);
                setTimeProblem(null);
              }}
              testId="publish-time-cancel"
            >
              {text('tool.cancel')}
            </Button>
            <Button
              look="primary"
              disabled={disabled}
              onClick={submitTime}
              testId="publish-schedule"
            >
              {text(state === 'scheduled' ? 'publish.reschedule' : 'publish.schedule')}
            </Button>
          </div>
        </div>
      )}

      {article && state !== 'draft' && (
        <div className="flex flex-wrap gap-2.5 border-t-2 border-border pt-4">
          {hasChanges && (
            <Button
              disabled={disabled}
              onClick={() =>
                setAsk({
                  title: 'publish.discardTitle',
                  text: text('publish.discardText'),
                  confirm: 'publish.discard',
                  action: () =>
                    work(() =>
                      send(
                        article,
                        discardChanges(article.id, article.revision),
                        'publish.doneDiscarded',
                        true,
                      ),
                    ),
                })
              }
              testId="publish-discard"
            >
              {text('publish.discard')}
            </Button>
          )}
          {state === 'scheduled' && (
            <Button
              disabled={disabled}
              onClick={() =>
                submission
                  ? askToTakeDown(article, submission)
                  : void unpublish(article, 'publish.doneUnscheduled')
              }
              testId="publish-unschedule"
            >
              {text(submission ? 'cancelTime.confirm' : 'publish.unschedule')}
            </Button>
          )}
          {state === 'published' && (
            <Button
              disabled={disabled}
              onClick={() =>
                submission
                  ? askToTakeDown(article, submission)
                  : setAsk({
                      title: 'publish.unpublishTitle',
                      text: text('publish.unpublishText'),
                      confirm: 'publish.unpublish',
                      action: () => unpublish(article, 'publish.doneUnpublished'),
                    })
              }
              testId="publish-unpublish"
            >
              {text('publish.unpublish')}
            </Button>
          )}
        </div>
      )}

      {working && (
        <Message kind="info" testId="publish-working">
          {text(working)}
        </Message>
      )}
      {message && (
        <Message kind={message.kind} testId="publish-message">
          {text(message.key)}
        </Message>
      )}
      {ask && (
        <ConfirmDialog
          title={text(ask.title)}
          text={ask.text}
          confirmLabel={text(ask.confirm)}
          onCancel={() => setAsk(null)}
          onConfirm={() => void ask.action()}
        />
      )}
    </section>
  );
}
