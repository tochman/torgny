// A contributor's change to a published text, where an editor reads what differs and decides (US-0211 FR3). It has a
// page of its own, so that it is never mixed up with what editors have saved in the article.
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
  adjustChange,
  getWaitingChange,
  publishChange,
  returnChange,
} from '../resources/accessResource';
import type { EditorialError } from '../resources/editorialResource';
import { ArticlePreview } from './ArticlePreview';
import {
  type ChangeContent,
  type ReviewOutcome,
  type WaitingChange,
  asArticle,
  sameChange,
} from './changeModel';
import { Comparison } from './Comparison';
import { CommentDialog, type CommentResult } from './DecisionDialog';
import { fieldId, useFieldErrors } from './fieldProblems';
import type { Problem } from './model';
import { INBOX_PATH, type PlaceState, articlePath } from './paths';
import { Comment, Records } from './Records';
import { useSession } from './sessionContext';
import { TextFields } from './TextFields';
import { type TextKey, useTexts } from './texts';
import {
  Button,
  Collapsible,
  Field,
  FieldErrors,
  LoadError,
  Loading,
  Message,
  PageTitle,
  ProblemList,
  secondaryLinkClass,
  textareaClass,
} from './ui';
import { useUnsavedWarning } from './unsaved';
import { useChangeRecordText } from './useRecordText';
import { ConflictNotice, LeftOver, TextState } from './WritingParts';

/** As in the database. */
const MAX_CORRECTION = 2000;
const CONTENT_FIELDS = /^(headline|standfirst|body|lead_image)/;
/** They have their own messages beside them. */
const DECISION_FIELDS = ['correct', 'what_changed', 'why'];
const ERROR_ID = `${fieldId('correct')}-error`;

type Refused = Extract<ReviewOutcome, { outcome: 'state_changed' }>;

export interface ReviewChangePageProps {
  id: string;
  /** The number in the menu is another one now. */
  onDecided: () => void;
}

export function ReviewChangePage({ id, onDecided }: ReviewChangePageProps) {
  const { text, moment } = useTexts();
  const recordText = useChangeRecordText();
  const { run } = useSession();
  const navigate = useNavigate();

  /** As it is stored. */
  const [waiting, setWaiting] = useState<WaitingChange | null>(null);
  const [loadError, setLoadError] = useState<EditorialError | 'not_found' | null>(null);
  /** It does not wait, and why. */
  const [refused, setRefused] = useState<Refused | null>(null);
  /** The change as it is on the page, where an editor can adjust it. */
  const [content, setContent] = useState<ChangeContent | null>(null);
  const [correct, setCorrect] = useState<boolean | null>(null);
  const [whatChanged, setWhatChanged] = useState('');
  const [why, setWhy] = useState('');
  const [comment, setComment] = useState('');
  const [working, setWorking] = useState<'saving' | 'publishing' | null>(null);
  const [failure, setFailure] = useState<TextKey | null>(null);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [conflictAt, setConflictAt] = useState<string | null>(null);
  const [adjusted, setAdjusted] = useState(false);
  /** A decision was asked for, but the adjustment is not saved. */
  const [saveFirst, setSaveFirst] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [returning, setReturning] = useState(false);

  const hasUnsaved = !!waiting && !!content && !sameChange(content, waiting.change.content);
  const correction = [whatChanged, why].filter((words) => words.trim()).join('\n\n');
  useUnsavedWarning(hasUnsaved || correction !== '' || comment.trim() !== '');

  const clearMessages = () => {
    setFailure(null);
    setProblems([]);
    setConflictAt(null);
    setAdjusted(false);
    setSaveFirst(false);
  };

  const open = useCallback((answer: Awaited<ReturnType<typeof getWaitingChange>>) => {
    if (!answer.ok) return setLoadError(answer.error);
    if (answer.data.outcome === 'waiting') {
      setWaiting(answer.data.waiting);
      setContent(answer.data.waiting.change.content);
    } else if (answer.data.outcome === 'state_changed') setRefused(answer.data);
    else setLoadError('not_found');
  }, []);
  useEffect(() => void run(getWaitingChange(id)).then(open), [id, run, open]);
  /** What is written about a correction stays meanwhile. */
  const load = () => {
    clearMessages();
    setWaiting(null);
    setLoadError(null);
    void run(getWaitingChange(id)).then(open);
  };

  const change = (part: Partial<ChangeContent>) => {
    setContent((now) => now && { ...now, ...part });
    setProblems([]);
    setAdjusted(false);
  };

  const save = async () => {
    if (working || !waiting || !content) return;
    clearMessages();
    setWorking('saving');
    const sent = content;
    let result = await run(adjustChange(id, waiting.change.revision, sent));
    if (!result.ok && result.error === 'network') {
      // It may have been saved all the same: look before anybody tries again.
      const now = await run(getWaitingChange(id));
      const arrived =
        now.ok &&
        (now.data.outcome !== 'waiting' || sameChange(now.data.waiting.change.content, sent));
      if (arrived) result = now;
    }
    setWorking(null);
    if (!result.ok) return setFailure('review.adjustFailed');
    const answer = result.data;
    switch (answer.outcome) {
      case 'waiting':
        setWaiting(answer.waiting);
        // What has been written meanwhile is not saved yet.
        setContent((now) => (now === sent ? answer.waiting.change.content : now));
        return setAdjusted(true);
      case 'problems':
        return setProblems(answer.problems);
      case 'conflict':
        return setConflictAt(answer.changedAt);
      case 'state_changed':
        return setRefused(answer);
      default:
        return setFailure('review.adjustFailed');
    }
  };

  const decided = (kind: 'change_published' | 'change_returned') => {
    onDecided();
    const name = waiting?.contributorName || text('person.former');
    const state: PlaceState = { decided: { kind, name } };
    // In place of this page, where there is nothing left to do.
    void navigate(INBOX_PATH, { replace: true, state });
  };
  /** Whether this editor's own decision went through, although no answer came. */
  const wentThrough = (now: ReviewOutcome, kind: 'published' | 'returned') =>
    now.outcome === 'state_changed' && now.record.kind === kind && now.record.own;

  /** What stops the decision before anything is sent: an answer, or the words of a correction, is missing (FR3.4). */
  const unanswered = (): Problem[] => {
    if (correct === null) return [{ field: 'correct', reason: 'missing' }];
    if (!correct) return [];
    return [
      ...(whatChanged.trim() ? [] : [{ field: 'what_changed', reason: 'missing' }]),
      ...(why.trim() ? [] : [{ field: 'why', reason: 'missing' }]),
    ];
  };
  const refuse = (missing: Problem[]) => {
    flushSync(() => setProblems(missing));
    if (missing[0]) document.getElementById(fieldId(missing[0].field))?.focus();
  };

  const publish = async (replace: boolean) => {
    if (working || !waiting) return;
    clearMessages();
    if (hasUnsaved) return setSaveFirst(true);
    const missing = unanswered();
    if (missing.length > 0) return refuse(missing);
    if (waiting.hasChanges && !replace) return replaceNotice.current?.focus();
    setWorking('publishing');
    const result = await run(
      publishChange({
        id,
        revision: waiting.change.revision,
        articleRevision: waiting.articleRevision,
        correction: correct ? { whatChanged: whatChanged.trim(), why: why.trim() } : null,
        replace,
      }),
    );
    if (!result.ok) {
      // It may have been published all the same.
      const now = result.error === 'network' ? await run(getWaitingChange(id)) : null;
      setWorking(null);
      if (now?.ok && wentThrough(now.data, 'published')) return decided('change_published');
      if (now?.ok && now.data.outcome === 'state_changed') return setRefused(now.data);
      return setFailure(now && !now.ok ? 'review.noAnswer' : 'review.failed');
    }
    setWorking(null);
    const answer = result.data;
    switch (answer.outcome) {
      case 'done':
        return decided('change_published');
      case 'problems':
        return refuse(answer.problems);
      case 'no_answer':
        return refuse([{ field: 'correct', reason: 'missing' }]);
      case 'has_changes':
        flushSync(() => setWaiting({ ...waiting, hasChanges: true }));
        return replaceNotice.current?.focus();
      case 'conflict':
        return setConflictAt(answer.changedAt);
      case 'state_changed':
        return setRefused(answer);
      case 'unchanged':
        return setFailure('review.unchanged');
      default:
        return setFailure('review.failed');
    }
  };

  const closeReturn = () => {
    flushSync(() => setReturning(false));
    returnButton.current?.focus();
  };
  const sendBack = async (written: string): Promise<CommentResult> => {
    if (!waiting) return 'failed';
    const result = await run(returnChange(id, waiting.change.revision, written));
    // After a lost answer it can be sent again: the same decision twice is one.
    if (!result.ok) return 'failed';
    const answer = result.data;
    if (answer.outcome === 'done') decided('change_returned');
    else if (answer.outcome === 'comment_missing') return 'missing';
    else if (answer.outcome === 'state_changed' || answer.outcome === 'conflict') {
      closeReturn();
      if (answer.outcome === 'conflict') setConflictAt(answer.changedAt);
      else setRefused(answer);
    } else return 'failed';
    return 'sent';
  };

  const title = useRef<HTMLDivElement>(null);
  const messages = useRef<HTMLDivElement>(null);
  const replaceNotice = useRef<HTMLDivElement>(null);
  const returnButton = useRef<HTMLButtonElement>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const hadPage = content !== null;
  useEffect(() => {
    // The page with the buttons is gone.
    if (refused && hadPage) title.current?.focus();
  }, [refused, hadPage]);
  useEffect(() => {
    if (conflictAt || failure || saveFirst) messages.current?.focus();
  }, [conflictAt, failure, saveFirst]);
  const errorsOf = useFieldErrors(problems);

  const heading = (
    <div className="flex flex-col gap-3">
      <Link to={INBOX_PATH} className="self-start text-base font-bold" data-testid="to-inbox">
        <span aria-hidden="true">←&nbsp;</span>
        {text('inbox.back')}
      </Link>
      <div
        ref={title}
        tabIndex={-1}
        className="flex flex-wrap items-center gap-x-4 gap-y-2 focus:outline-none"
      >
        <PageTitle>{text('change.label')}</PageTitle>
        {waiting && !refused && <TextState state="waiting" />}
      </div>
    </div>
  );

  if (refused) {
    const name = refused.contributorName || text('person.former');
    const written = { headline: '', standfirst: '', ...(hasUnsaved && content) };
    const body = [hasUnsaved && content?.body, correction].filter(Boolean).join('\n\n');
    return (
      <div className="flex max-w-200 flex-col gap-6">
        {heading}
        <Message kind="error" testId="change-refused">
          <p className="m-0 mb-1.5 text-lg font-black">
            {text(hadPage ? 'submission.firstTitle' : 'review.notWaiting')}
          </p>
          <p className="m-0">
            {refused.record.kind === 'closed'
              ? text('review.closed', { name })
              : recordText(refused.record)}
          </p>
        </Message>
        {(hasUnsaved || correction) && <LeftOver content={{ ...written, body }} />}
      </div>
    );
  }
  if (!waiting || !content) {
    return (
      <div className="flex flex-col gap-4">
        {heading}
        {!loadError && <Loading />}
        {loadError === 'not_found' && (
          <Message kind="error" testId="change-not-found">
            {text('review.notFound')}
          </Message>
        )}
        {loadError && loadError !== 'not_found' && (
          <LoadError title="change.failed" error={loadError} onRetry={load} />
        )}
      </div>
    );
  }

  const name = waiting.contributorName || text('person.former');
  const { published, records } = waiting;
  const { language } = published;
  const inContent = problems.filter(({ field }) => CONTENT_FIELDS.test(field));
  const aboutChange = problems.filter(({ field }) => !DECISION_FIELDS.includes(field));
  const correctErrors = errorsOf('correct');

  const answer = (value: boolean) => (
    <label className="flex cursor-pointer items-start gap-3 py-1.5 text-base">
      <input
        type="radio"
        name="correct"
        id={value ? fieldId('correct') : undefined}
        checked={correct === value}
        onChange={() => {
          setCorrect(value);
          setProblems([]);
        }}
        aria-describedby={value && correctErrors.length > 0 ? ERROR_ID : undefined}
        className="mt-0.5 size-6 shrink-0 accent-ink"
        data-testid={value ? 'correct-yes' : 'correct-no'}
      />
      <span className="flex min-w-0 flex-col">
        <strong className="font-extrabold">{text(value ? 'review.yes' : 'review.no')}</strong>
        <span className="font-medium">{text(value ? 'review.yesHint' : 'review.noHint')}</span>
      </span>
    </label>
  );
  const longText = (
    field: 'what_changed' | 'why',
    label: TextKey,
    value: string,
    onChange: (value: string) => void,
    hint?: string,
  ) => (
    <Field label={text(label)} name={field} hint={hint} errors={errorsOf(field)}>
      {(control) => (
        <textarea
          {...control}
          lang={language}
          rows={3}
          maxLength={MAX_CORRECTION}
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            setProblems((now) => now.filter((item) => item.field !== field));
          }}
          className={textareaClass}
          data-testid={`correct-${field.replace('_', '-')}`}
        />
      )}
    </Field>
  );

  const decision = (
    <section
      aria-labelledby="decision-title"
      className="flex min-w-0 flex-col gap-4 border-2 border-ink bg-paper p-4.5"
    >
      <h2 id="decision-title" className="m-0 text-2xl font-black">
        {text('review.decision')}
      </h2>
      {waiting.hasChanges && (
        <div ref={replaceNotice} tabIndex={-1} className="focus:outline-none">
          <Message kind="error" testId="has-changes">
            <p className="m-0 mb-1.5 text-lg font-black">{text('review.hasChangesTitle')}</p>
            <p className="m-0 mb-3">{text('review.hasChangesText')}</p>
            <div className="flex flex-wrap gap-2.5">
              <Link to={articlePath(id)} className={secondaryLinkClass} data-testid="open-first">
                {text('review.openFirst')}
              </Link>
              <Button
                aria-disabled={working !== null}
                onClick={() => void publish(true)}
                testId="publish-anyway"
              >
                {text('review.publishAnyway')}
              </Button>
            </div>
          </Message>
        </div>
      )}
      <div role="radiogroup" aria-labelledby="question" aria-describedby="guideline" aria-required>
        <p id="question" className="m-0 text-base font-extrabold">
          {text('review.question')}
        </p>
        <p id="guideline" className="m-0 mb-2 text-meta font-medium text-text-muted">
          {text('corrections.guideline')}
        </p>
        <FieldErrors id={ERROR_ID} errors={correctErrors} />
        {answer(true)}
        {correct && (
          <div className="flex flex-col gap-4 py-2 pl-9">
            {longText('what_changed', 'corrections.what', whatChanged, setWhatChanged)}
            {longText('why', 'corrections.why', why, setWhy, text('review.language'))}
          </div>
        )}
        {answer(false)}
      </div>
      <div
        ref={messages}
        tabIndex={-1}
        className="flex flex-col gap-3 empty:hidden focus:outline-none"
      >
        {failure && (
          <Message kind="error" testId="review-failed">
            {text(failure)}
          </Message>
        )}
        {conflictAt && (
          <ConflictNotice
            conflict={{ outcome: 'conflict', changedAt: conflictAt }}
            content={content}
            onLoad={load}
          />
        )}
        <ProblemList problems={aboutChange} />
        {saveFirst && hasUnsaved && (
          <Message kind="error" testId="save-first">
            <p className="m-0 mb-3">{text('submission.unsaved')}</p>
            <div className="flex flex-wrap gap-2.5">
              <Button onClick={() => void save()} testId="save-first-save">
                {text('review.adjustSave')}
              </Button>
              <Button
                onClick={() => {
                  setContent(waiting.change.content);
                  setSaveFirst(false);
                }}
                testId="save-first-drop"
              >
                {text('submission.drop')}
              </Button>
            </div>
          </Message>
        )}
        {adjusted && (
          <Message kind="info" testId="adjusted">
            {text('review.adjusted')}
          </Message>
        )}
      </div>
      <div className="flex flex-wrap gap-2.5">
        <Button
          look="primary"
          aria-disabled={working !== null}
          onClick={() => void publish(false)}
          testId="publish-change"
        >
          {text(working === 'publishing' ? 'review.publishing' : 'review.publish')}
        </Button>
        <Button
          ref={returnButton}
          aria-disabled={working !== null}
          onClick={() => {
            if (working) return;
            clearMessages();
            if (hasUnsaved) setSaveFirst(true);
            else setReturning(true);
          }}
          testId="return-change"
        >
          {text('submission.return')}
        </Button>
      </div>
      <p className="m-0 text-meta font-medium text-text-muted">{text('review.after')}</p>
    </section>
  );

  const page = (
    <div className="flex flex-col gap-6" data-testid="review-change">
      {heading}
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_25rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <section
            aria-label={text('change.label')}
            className="flex flex-col gap-3 border-2 border-ink bg-paper p-4.5 text-base font-medium break-words"
            data-testid="change-panel"
          >
            <p className="m-0 font-extrabold">
              {text('submission.from', { name, time: moment(waiting.submittedAt) })}
            </p>
            <div>
              <p className="m-0 font-extrabold">{text('review.explanation')}</p>
              <Comment>{waiting.change.content.explanation}</Comment>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2 font-bold">
              <Link to={published.articleAddress} data-testid="open-on-site">
                {text('write.openOnSite')}
              </Link>
              <Link to={articlePath(id)} data-testid="open-in-tool">
                {text('review.openArticle')}
              </Link>
            </div>
          </section>
          {waiting.change.publishedChanged && (
            <Message kind="error" testId="published-changed">
              <p className="m-0 mb-1.5 text-lg font-black">{text('review.changedTitle')}</p>
              <p className="m-0">
                {published.changedByEditorsAt
                  ? text('review.changedAt', { time: moment(published.changedByEditorsAt), name })
                  : text('review.changedSince', { name })}{' '}
                {text('review.changedText')}
              </p>
            </Message>
          )}
          <section aria-labelledby="differences-title" className="flex flex-col gap-3">
            <h2 id="differences-title" className="m-0 text-2xl font-black">
              {text('review.differences')}
            </h2>
            <Comparison
              version={asArticle(published.content, language)}
              current={asArticle(content, language)}
              words="change"
            />
          </section>
          <Collapsible
            name="change-adjust"
            title={text('review.adjust')}
            summary={text('review.adjustWhat')}
            defaultOpen={false}
            openNow={inContent.length > 0}
            testId="adjust"
          >
            <div className="flex flex-col gap-5">
              <TextFields
                content={content}
                onChange={change}
                language={language}
                errorsOf={errorsOf}
              />
              <Button
                aria-disabled={working !== null}
                onClick={() => void save()}
                testId="adjust-save"
                className="self-start"
              >
                {text(working === 'saving' ? 'edit.saving' : 'review.adjustSave')}
              </Button>
            </div>
          </Collapsible>
          <Collapsible
            name="change-records"
            title={text('records.title')}
            summary={String(records.length)}
            defaultOpen={false}
            testId="change-records"
          >
            <Records changes={records} />
          </Collapsible>
          <Button
            ref={previewButton}
            onClick={() => setPreviewing(true)}
            testId="preview"
            className="self-start"
          >
            {text('edit.preview')}
          </Button>
        </div>
        {decision}
      </div>
      {returning && (
        <CommentDialog
          title={text('review.returnTitle', { name })}
          about={text('review.returnText', { name })}
          name={name}
          confirm={text('submission.return')}
          comment={comment}
          onComment={setComment}
          onClose={closeReturn}
          send={sendBack}
        />
      )}
    </div>
  );

  return (
    <>
      {previewing && (
        <ArticlePreview
          content={asArticle(content, language)}
          writer={{ name }}
          onBack={() => {
            flushSync(() => setPreviewing(false));
            previewButton.current?.focus();
          }}
        />
      )}
      {/* Stays on the page during the preview, so that the text can still be undone afterwards. */}
      <div hidden={previewing}>{page}</div>
    </>
  );
}
