// A contributor's change to a text that is published (US-0211). Readers see the published text until an editor has
// approved it. It saves, submits and takes back in the same way as WriteTextPage.tsx does with a text.
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { err, ok } from '../domain/article';
import {
  addPicture,
  getOwnChange,
  saveOwnChange,
  submitOwnChange,
  takeBackChange,
} from '../resources/contributorResource';
import type { EditorialError } from '../resources/editorialResource';
import { ArticlePreview } from './ArticlePreview';
import { type OwnChange, type WrittenChange, asArticle, sameChange } from './changeModel';
import { Comparison } from './Comparison';
import { DeleteChangeDialog } from './DeleteChangeDialog';
import { Dialog } from './Dialog';
import { useFieldErrors } from './fieldProblems';
import type { StoreImage } from './ImageUpload';
import { KeptChange } from './KeptChange';
import type { Conflict, Problem } from './model';
import { type PlaceState, textPath } from './paths';
import { Comment } from './Records';
import { useSession } from './sessionContext';
import { TextFields } from './TextFields';
import { type TextKey, useTexts } from './texts';
import {
  Button,
  Field,
  LoadError,
  Loading,
  Message,
  PageTitle,
  ProblemList,
  textareaClass,
} from './ui';
import { useUnsavedWarning } from './unsaved';
import { useSaveKeys } from './useSaveKeys';
import { ChangeLabel, ConflictNotice, LeftOver, TextState, TextToRead } from './WritingParts';

const EMPTY_CHANGE: WrittenChange = {
  headline: '',
  standfirst: '',
  body: '',
  leadImageUrl: '',
  leadImageAlt: '',
  leadImageCredit: '',
  explanation: '',
};
/** What the page starts from: the saved change, or what readers see now. */
const startOf = ({ change, published }: OwnChange): WrittenChange =>
  change?.content ?? { ...EMPTY_CHANGE, ...published?.content };
/** Whether the change can be written in here: the text is public, and no change of it waits. */
const isOpen = ({ change, published }: OwnChange) =>
  published !== null && change?.state !== 'waiting';
/** To copy, when it cannot be saved. */
const withExplanation = (content: WrittenChange) => ({
  ...content,
  body: [content.body, content.explanation].filter(Boolean).join('\n\n'),
});
/** The field of a problem has the database's name. */
const inForm = (field: string) =>
  field.replace(/_(\w)/g, (_, letter: string) => letter.toUpperCase());

/** Writes, submits, reads and takes back the change to one text. */
export function ChangeTextPage({ id }: { id: string }) {
  const { text, moment } = useTexts();
  const { run, recheck, contributorId = '', byline } = useSession();
  const navigate = useNavigate();

  /** As it is stored. */
  const [page, setPage] = useState<OwnChange | null>(null);
  const [loadError, setLoadError] = useState<EditorialError | 'not_found' | null>(null);
  /** What is written on the page. */
  const [content, setContent] = useState<WrittenChange>(EMPTY_CHANGE);
  const [working, setWorking] = useState<'saving' | 'submitting' | 'taking_back' | null>(null);
  const [failure, setFailure] = useState<TextKey | null>(null);
  const [problems, setProblems] = useState<Problem[]>([]);
  /** It is saved, but was not submitted. */
  const [notSubmitted, setNotSubmitted] = useState(false);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  /** The page is another one now, since the change has changed state here. */
  const [notice, setNotice] = useState<TextKey | null>(null);
  /** What was written and could not be saved, because the change can no longer be written in here. */
  const [leftOver, setLeftOver] = useState<WrittenChange | null>(null);
  const [savedForPicture, setSavedForPicture] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const canWrite = page !== null && isOpen(page);
  const hasUnsaved = canWrite && !sameChange(content, startOf(page));
  useUnsavedWarning(hasUnsaved || leftOver !== null);

  /** What the last save sent, and the revision it was from, when no answer came. */
  const unanswered = useRef<{ sent: WrittenChange; from: number | null } | null>(null);

  const clearMessages = () => {
    setFailure(null);
    setProblems([]);
    setNotSubmitted(false);
    setConflict(null);
    setNotice(null);
    setSavedForPicture(false);
  };

  const show = useCallback((now: OwnChange) => {
    setPage(now);
    setContent(startOf(now));
    setProblems([]);
    setConflict(null);
    setFailure(null);
  }, []);

  /** How it is now. Null when the text is not there any more. */
  const look = useCallback(async () => {
    const result = await run(getOwnChange(id));
    if (!result.ok) return result;
    return ok('page' in result.data ? result.data.page : null);
  }, [id, run]);

  const open = useCallback(
    (now: Awaited<ReturnType<typeof look>>) => {
      if (!now.ok) setLoadError(now.error);
      else if (now.data) show(now.data);
      else setLoadError('not_found');
    },
    [show],
  );
  useEffect(() => void look().then(open), [look, open]);

  const load = () => {
    setPage(null);
    setLoadError(null);
    void look().then(open);
  };

  const change = (part: Partial<WrittenChange>) => {
    setContent((now) => ({ ...now, ...part }));
    // What is corrected is no longer pointed out. The next try checks everything again.
    setProblems((now) => now.filter(({ field }) => !(inForm(field) in part)));
    setNotSubmitted(false);
  };

  /** Takes over what was stored, but keeps what has been written since `sent` was sent. */
  const accept = (now: OwnChange, sent: WrittenChange) => {
    setPage(now);
    setContent((written) => {
      const since = (Object.keys(EMPTY_CHANGE) as (keyof WrittenChange)[]).filter(
        (key) => written[key] !== sent[key],
      );
      return { ...startOf(now), ...Object.fromEntries(since.map((key) => [key, written[key]])) };
    });
  };

  /** It cannot be saved as it was meant to. What was written here is kept, or can be copied. */
  const showChangedState = (now: OwnChange, written: WrittenChange) => {
    if (isOpen(now)) {
      // The change is gone, but the text is still public: this can be saved as a new one.
      setPage(now);
      setFailure(now.change ? 'change.saveAgain' : 'change.gone');
      return;
    }
    if (!sameChange(written, startOf(now))) setLeftOver(written);
    show(now);
    setNotice(now.change?.state === 'waiting' ? 'change.submitted' : null);
  };

  /** There are new terms, which now cover the page. What to do is here when they are accepted (entry W2). */
  const waitForTerms = async (next: TextKey) => {
    setFailure(next);
    await recheck();
  };

  /** Saves over the revision given. Null when nothing was saved, and the page then says why. */
  const store = async (revision: number | null): Promise<OwnChange | null> => {
    const sent = content;
    let from = revision;
    const earlier = unanswered.current;
    if (earlier) {
      // That save may have been done all the same, and is then not somebody else's change (entry BR4.2).
      const now = await look();
      if (!now.ok) {
        setFailure(now.error === 'network' ? 'write.noAnswer' : 'change.saveFailed');
        return null;
      }
      const stored = now.data?.change;
      if (
        stored &&
        (stored.revision === earlier.from || sameChange(stored.content, earlier.sent))
      ) {
        from = stored.revision;
      }
    }
    const result = await run(saveOwnChange({ contributorId, id, revision: from, content: sent }));
    unanswered.current = null;
    if (!result.ok) {
      if (result.error !== 'network') {
        setFailure('change.saveFailed');
        return null;
      }
      unanswered.current = { sent, from };
      // It may have been saved all the same: look before anybody tries again (BR4.8).
      const now = await look();
      if (now.ok && now.data?.change && sameChange(now.data.change.content, sent)) {
        unanswered.current = null;
        accept(now.data, sent);
        return now.data;
      }
      setFailure('write.noAnswer');
      return null;
    }
    const answer = result.data;
    switch (answer.outcome) {
      case 'saved':
        accept(answer.page, sent);
        return answer.page;
      case 'problems':
        setProblems(answer.problems);
        return null;
      case 'conflict':
        setConflict({ outcome: 'conflict', changedAt: answer.changedAt });
        return null;
      case 'state_changed':
        showChangedState(answer.page, sent);
        return null;
      case 'terms_required':
        await waitForTerms('change.saveAgain');
        return null;
      default:
        setFailure('change.saveFailed');
        return null;
    }
  };

  /** Adds a picture, which needs a saved change, as a new text does (pictures BR1.4). */
  const storePicture: StoreImage = async (picture) => {
    if (!page?.change) {
      // Something else is being saved right now, and two first saves would be in each other's way.
      if (working) return err('failed');
      clearMessages();
      setWorking('saving');
      const saved = await store(null);
      setWorking(null);
      if (!saved) return err('not_saved');
      setSavedForPicture(true);
    }
    const result = await run(addPicture(contributorId, id, picture));
    if (!result.ok) return err('failed');
    switch (result.data.outcome) {
      case 'stored':
        return ok(result.data.address);
      case 'terms_required':
        await recheck();
        return err('failed');
      case 'not_found':
        return err('state_changed');
      default:
        return err(result.data.outcome);
    }
  };
  // The file is prepared before it is stored, and what is on the page can change meanwhile.
  const latestStorePicture = useRef(storePicture);
  useEffect(() => {
    latestStorePicture.current = storePicture;
  });
  const storeLater = useCallback<StoreImage>((picture) => latestStorePicture.current(picture), []);

  /** One thing at a time, with the messages from the last one taken away. */
  const work = async (what: NonNullable<typeof working>, todo: () => Promise<unknown>) => {
    if (working) return;
    clearMessages();
    setWorking(what);
    await todo();
    setWorking(null);
  };
  const revision = page?.change?.revision ?? null;
  const save = () => work('saving', () => store(revision));
  useSaveKeys(() => {
    if (hasUnsaved && !deleting) void save();
  });

  /** Saves what is on the page over a version from somewhere else, whatever that one is now (AC2.1.5). */
  const keep = () =>
    work('saving', async () => {
      const now = await look();
      if (now.ok && now.data) await store(now.data.change?.revision ?? null);
      else setFailure('change.saveFailed');
    });

  const showSubmitted = (now: OwnChange) => {
    show(now);
    setNotice('change.submitted');
  };

  const send = async () => {
    // Always saved, so that what is missing can be filled in another day.
    const saved = page?.change && !hasUnsaved ? page : await store(revision);
    if (!saved?.change || !isOpen(saved)) return;
    const result = await run(submitOwnChange(contributorId, id, saved.change.revision));
    if (!result.ok) {
      // It may have been submitted all the same.
      const now = result.error === 'network' ? await look() : null;
      if (now?.ok && now.data?.change?.state === 'waiting') return showSubmitted(now.data);
      return setFailure(result.error === 'network' ? 'write.noAnswer' : 'change.submitFailed');
    }
    const answer = result.data;
    switch (answer.outcome) {
      case 'submitted':
        return showSubmitted(answer.page);
      case 'problems':
        setNotSubmitted(true);
        return setProblems(answer.problems);
      case 'unchanged':
        setNotSubmitted(true);
        return setFailure('change.unchanged');
      case 'conflict':
        return setConflict({ outcome: 'conflict', changedAt: answer.changedAt });
      case 'state_changed':
        return showChangedState(answer.page, saved.change.content);
      case 'terms_required':
        return waitForTerms('change.submitAgain');
      default:
        return setFailure('change.submitFailed');
    }
  };

  /** It can be written in again, or an editor was first. Says which. */
  const showTakenBack = (now: OwnChange) => {
    show(now);
    const last = now.records.at(-1)?.kind;
    setNotice(
      last === 'returned' || last === 'published' || last === 'closed'
        ? `change.first.${last}`
        : 'change.takenBack',
    );
  };
  /** Needs no question: nothing is lost, and the change can be submitted again (FR2.3). */
  const takeBack = () =>
    work('taking_back', async () => {
      const result = await run(takeBackChange(contributorId, id));
      if (result.ok) {
        if ('page' in result.data) return showTakenBack(result.data.page);
        if (result.data.outcome === 'terms_required') await recheck();
        return setFailure('change.takeBackFailed');
      }
      // It may have been done all the same, or an editor was first: look before anybody tries again.
      const now = result.error === 'network' ? await look() : null;
      if (now?.ok && now.data && now.data.change?.state !== 'waiting') showTakenBack(now.data);
      else setFailure(now && !now.ok ? 'change.takeBackNoAnswer' : 'change.takeBackFailed');
    });

  /** The question was answered with yes, but the change is another one than when it was asked. */
  const cannotDelete = async () => {
    setDeleting(false);
    const now = await look();
    if (!now.ok || !now.data) return setFailure('change.notDeleted');
    if (now.data.change && isOpen(now.data)) {
      setConflict({ outcome: 'conflict', changedAt: now.data.change.savedAt });
    } else showChangedState(now.data, content);
  };

  const messages = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // What is missing, with a way to each field.
    if (notSubmitted) messages.current?.focus();
  }, [notSubmitted, problems]);
  useEffect(() => {
    // The buttons can be far below, and what went wrong must not be missed.
    if (failure || conflict) messages.current?.scrollIntoView?.({ block: 'nearest' });
  }, [failure, conflict]);
  const previewButton = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The button that was used is gone, and the page is another one now.
    if (notice || leftOver) title.current?.focus();
  }, [notice, leftOver]);

  const errorsOf = useFieldErrors(problems);
  const heading = (name: TextKey, state?: ReactNode) => (
    <div className="flex flex-col gap-3">
      <Link to={textPath(id)} className="self-start text-base font-bold" data-testid="to-text">
        <span aria-hidden="true">←&nbsp;</span>
        {text('change.toText')}
      </Link>
      <div
        ref={title}
        tabIndex={-1}
        className="flex flex-wrap items-center gap-x-4 gap-y-2 focus:outline-none"
      >
        <PageTitle>{text(name)}</PageTitle>
        {state}
      </div>
    </div>
  );

  if (!page) {
    if (!loadError) return <Loading />;
    return (
      <div className="flex flex-col gap-4">
        {heading('change.title')}
        {loadError === 'not_found' ? (
          <Message kind="error" testId="text-not-found">
            {text('write.notFound')}
          </Message>
        ) : (
          <LoadError title="change.failed" error={loadError} onRetry={load} />
        )}
      </div>
    );
  }

  const stored = page.change;
  const labels = (
    <>
      <TextState state={page.text.state} />
      {stored && <ChangeLabel state={stored.state} />}
    </>
  );
  const noticeMessage = notice && (
    <Message
      kind="info"
      testId={notice === 'change.submitted' ? 'change-submitted' : 'change-notice'}
    >
      {text(notice)}
    </Message>
  );
  const leftOverMessage = leftOver && (
    <Message kind="error" testId="state-changed">
      <p className="m-0 mb-3">{text('change.notWritable')}</p>
      <LeftOver content={withExplanation(leftOver)} />
    </Message>
  );

  if (!page.published) {
    return (
      <div className="flex flex-col gap-6" data-testid="not-public">
        {heading('change.title', labels)}
        {noticeMessage}
        {leftOverMessage}
        {page.text.change ? (
          <KeptChange own={page.text} summary={page.text.change} />
        ) : (
          <p className="m-0 max-w-200 text-base font-medium">{text('change.none')}</p>
        )}
      </div>
    );
  }

  const { language } = page.published;
  const compareButton = (testId: string) => (
    <Button onClick={() => setComparing(true)} testId={testId}>
      {text('change.compare')}
    </Button>
  );
  const comparison = comparing && (
    <Dialog
      title={text('change.compareTitle')}
      onClose={() => setComparing(false)}
      startAtTitle
      testId="compare-dialog"
    >
      <Comparison
        version={asArticle(page.published.content, language)}
        current={asArticle(content, language)}
        words="change"
      />
      <Button onClick={() => setComparing(false)} testId="compare-close" className="self-start">
        {text('tool.close')}
      </Button>
    </Dialog>
  );

  if (stored?.state === 'waiting') {
    return (
      <div className="flex flex-col gap-6" data-testid="read-change">
        {heading('change.titleWaiting', labels)}
        {noticeMessage}
        {leftOverMessage}
        <p className="m-0 max-w-200 text-base font-medium">{text('change.waits')}</p>
        <p className="m-0 text-meta font-medium text-text-muted">
          {text('write.submittedAt', {
            time: moment(page.records.at(-1)?.at ?? stored.savedAt),
          })}
        </p>
        {failure && (
          <Message kind="error" testId="take-back-failed">
            {text(failure)}
          </Message>
        )}
        <div className="flex flex-wrap gap-2.5">
          <Button
            aria-disabled={working !== null}
            onClick={() => void takeBack()}
            testId="take-back"
          >
            {text(working === 'taking_back' ? 'write.takingBack' : 'change.takeBack')}
          </Button>
          {compareButton('compare')}
        </div>
        <section aria-labelledby="explanation-title" className="flex max-w-200 flex-col gap-2">
          <h2 id="explanation-title" className="m-0 text-base font-extrabold">
            {text('change.yourExplanation')}
          </h2>
          <Comment>{stored.content.explanation}</Comment>
        </section>
        <TextToRead content={{ ...stored.content, language }} />
        {comparison}
      </div>
    );
  }

  let saveState: string = text('edit.notSavedYet');
  if (working === 'saving') saveState = text('edit.saving');
  else if (hasUnsaved) saveState = text('edit.unsaved');
  else if (stored) saveState = text('write.savedAt', { time: moment(stored.savedAt) });
  const last = page.records.at(-1);
  const returned = last?.kind === 'returned' ? last : undefined;

  const form = (
    <div className="flex flex-col gap-6" data-testid="write-change">
      {heading('change.title', labels)}
      {noticeMessage}
      {returned && (
        <>
          <section
            aria-labelledby="comment-title"
            className="flex flex-col gap-2 border-2 border-ink bg-paper p-4.5"
            data-testid="from-editors"
          >
            <h2 id="comment-title" className="m-0 text-2xl font-black">
              {text('write.comment')}
            </h2>
            {returned.comment && <Comment>{returned.comment}</Comment>}
            {stored?.changedByEditor && (
              <p className="m-0 text-base font-bold">{text('change.changedByEditor')}</p>
            )}
          </section>
          {stored && (
            <p className="m-0 max-w-200 text-base font-medium">{text('change.returnedText')}</p>
          )}
        </>
      )}
      {stored?.publishedChanged && (
        <Message kind="error" testId="published-changed">
          <p className="m-0 mb-3">{text('change.publishedChanged')}</p>
          {compareButton('compare-changed')}
        </Message>
      )}
      {!returned && (
        <p className="m-0 bg-surface-muted p-3.5 text-base font-semibold" data-testid="as-usual">
          {text('change.asUsual')}
        </p>
      )}

      <div
        ref={messages}
        tabIndex={-1}
        className="flex flex-col gap-3 empty:hidden focus:outline-none"
      >
        {failure && (
          <Message kind="error" testId="save-failed">
            {text(failure)}
          </Message>
        )}
        {savedForPicture && (
          <Message kind="info" testId="saved-for-picture">
            {text('change.savedForPicture')}
          </Message>
        )}
        {conflict && (
          <ConflictNotice
            conflict={conflict}
            content={withExplanation(content)}
            onLoad={load}
            onKeep={() => void keep()}
          />
        )}
        <ProblemList problems={problems} />
        {notSubmitted && (
          <Message kind="info" testId="not-submitted">
            {text('change.notSubmitted')}
          </Message>
        )}
      </div>

      {/* Not while it is submitted: what is written then would be on no page afterwards. */}
      <fieldset
        disabled={working === 'submitting'}
        aria-label={text('change.titleWaiting')}
        className="m-0 grid min-w-0 items-start gap-8 border-0 p-0 lg:grid-cols-[minmax(0,1fr)_25rem]"
      >
        <div className="flex min-w-0 flex-col gap-5">
          <TextFields
            content={content}
            onChange={change}
            language={language}
            errorsOf={errorsOf}
            store={storeLater}
          />
        </div>

        <section
          aria-labelledby="ready-title"
          className="flex min-w-0 flex-col gap-4 border-2 border-ink bg-paper p-4.5"
        >
          <h2 id="ready-title" className="m-0 text-2xl font-black">
            {text('write.ready')}
          </h2>
          <Field
            label={text('change.explanation')}
            name="explanation"
            hint={text('change.explanationHint')}
            errors={errorsOf('explanation')}
          >
            {(control) => (
              <textarea
                {...control}
                aria-required
                rows={5}
                value={content.explanation}
                onChange={(event) => change({ explanation: event.target.value })}
                className={textareaClass}
                data-testid="edit-explanation"
              />
            )}
          </Field>
          <span
            role="status"
            className={`self-start px-2.5 py-1 text-base font-extrabold text-ink ${hasUnsaved ? 'bg-accent' : 'bg-surface-muted'}`}
            data-testid="save-state"
          >
            {saveState}
          </span>
          {/* Not disabled while working: that would take the keyboard's place on the page. */}
          <div className="flex flex-wrap gap-2.5">
            <Button
              look="primary"
              aria-disabled={working !== null}
              onClick={() => void work('submitting', send)}
              testId="submit"
            >
              {text(working === 'submitting' ? 'write.submitting' : 'change.submit')}
            </Button>
            <Button aria-disabled={working !== null} onClick={() => void save()} testId="save">
              {text(working === 'saving' ? 'edit.saving' : 'edit.save')}
            </Button>
            <Button ref={previewButton} onClick={() => setPreviewing(true)} testId="preview">
              {text('edit.preview')}
            </Button>
            {compareButton('compare')}
            {stored && (
              <Button
                aria-disabled={working !== null}
                onClick={() => working === null && setDeleting(true)}
                testId="delete-change"
              >
                {text('change.delete')}
              </Button>
            )}
          </div>
          <p className="m-0 text-meta font-medium text-text-muted">{text('change.submitSaves')}</p>
          <p className="m-0 text-base font-medium">{text('change.editorReads')}</p>
          <p className="m-0 text-base font-medium" data-testid="mail-limit">
            {text('change.mailLimit')}
          </p>
        </section>
      </fieldset>
      {comparison}
      {deleting && stored && (
        <DeleteChangeDialog
          id={id}
          revision={stored.revision}
          isPublic
          onDeleted={() => {
            const state: PlaceState = { changeDeleted: true };
            // In place of this page, which Back would otherwise lead to.
            void navigate(textPath(id), { replace: true, state });
          }}
          onChanged={() => void cannotDelete()}
          onClose={() => setDeleting(false)}
        />
      )}
    </div>
  );

  return (
    <>
      {previewing && (
        <ArticlePreview
          content={asArticle(content, language)}
          writer={byline}
          onBack={() => {
            flushSync(() => setPreviewing(false));
            previewButton.current?.focus();
          }}
        />
      )}
      {/* Stays on the page during the preview, so that the text can still be undone afterwards. */}
      <div hidden={previewing}>{form}</div>
    </>
  );
}
