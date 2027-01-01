import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { LANGUAGES, SECTIONS, err, ok } from '../domain/article';
import { useT } from '../i18n/language';
import {
  addPicture,
  getOwnText,
  markOpened,
  saveOwnText,
  submitOwnText,
  takeBackText,
} from '../resources/contributorResource';
import type { EditorialError } from '../resources/editorialResource';
import { ArticlePreview } from './ArticlePreview';
import { BodyField } from './BodyField';
import {
  EMPTY_TEXT,
  type OwnText,
  SUGGESTED_FORMATS,
  type TextContent,
  isWritable,
  sameText,
} from './contributorModel';
import { DeleteTextDialog } from './DeleteTextDialog';
import { useFieldErrors } from './fieldProblems';
import { ImageUpload, type StoreImage } from './ImageUpload';
import { type Conflict, EMPTY_CONTENT, type Problem } from './model';
import { LIST_PATH, type PlaceState, textPath } from './paths';
import { Comment } from './Records';
import { useSession } from './sessionContext';
import { type TextKey, useTexts } from './texts';
import {
  Button,
  Field,
  LoadError,
  Loading,
  Message,
  PageTitle,
  ProblemList,
  inputClass,
  textareaClass,
} from './ui';
import { useUnsavedWarning } from './unsaved';
import { useSaveKeys } from './useSaveKeys';
import {
  ChoiceField,
  ConflictNotice,
  LeftOver,
  MailToTorgny,
  TextState,
  TextTime,
  TextToRead,
} from './WritingParts';

/** The field of a problem has the database's name, "suggested_format", and the form's is suggestedFormat. */
const inForm = (field: string) =>
  field.replace(/_(\w)/g, (_, letter: string) => letter.toUpperCase());

export interface WriteTextPageProps {
  id: string;
  /** Not saved yet, so there is nothing to load. */
  isNew: boolean;
}

/** Writes and submits one text, and shows it to read once it is submitted (US2.1, US3.1). */
export function WriteTextPage({ id, isNew }: WriteTextPageProps) {
  const t = useT();
  const { text, moment } = useTexts();
  const { run, recheck, contributorId = '', byline } = useSession();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState<EditorialError | 'not_found' | null>(null);
  /** The text as it is stored. */
  const [stored, setStored] = useState<OwnText | null>(null);
  /** What is written on the page. */
  const [content, setContent] = useState<TextContent>(EMPTY_TEXT);
  const [working, setWorking] = useState<'saving' | 'submitting' | 'taking_back' | null>(null);
  const [failure, setFailure] = useState<TextKey | null>(null);
  const [problems, setProblems] = useState<Problem[]>([]);
  /** The text is saved, but was not submitted because of the problems. */
  const [notSubmitted, setNotSubmitted] = useState(false);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  /** The page is another one now, since the text has changed state here. */
  const [notice, setNotice] = useState<TextKey | null>(null);
  /** What was written and could not be saved, because the text can no longer be changed here. */
  const [leftOver, setLeftOver] = useState<TextContent | null>(null);
  /** The text has been deleted, on another page or in another window. */
  const [isGone, setIsGone] = useState(false);
  /** A new text was saved by itself, since a picture belongs to a saved one (pictures BR1.4). */
  const [savedForPicture, setSavedForPicture] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const canWrite = stored === null || isWritable(stored.state);
  const hasUnsaved = canWrite && !sameText(content, stored?.content ?? EMPTY_TEXT);
  useUnsavedWarning(hasUnsaved || leftOver !== null);

  /** What the last save sent, and the revision it was from, when no answer came. */
  const unanswered = useRef<{ sent: TextContent; from: number | null } | null>(null);

  const clearMessages = () => {
    setFailure(null);
    setProblems([]);
    setNotSubmitted(false);
    setConflict(null);
    setNotice(null);
    setIsGone(false);
    setSavedForPicture(false);
  };

  const show = useCallback((own: OwnText) => {
    setStored(own);
    setContent(own.content);
    setProblems([]);
    setConflict(null);
    setFailure(null);
  }, []);

  const fetchText = useCallback(async () => {
    const result = await run(getOwnText(id));
    setLoading(false);
    if (!result.ok) setLoadError(result.error);
    else if (result.data === null) setLoadError('not_found');
    else show(result.data);
  }, [id, run, show]);

  // Only when the page opens: after its first save a new text is already here.
  const startedNew = useRef(isNew);
  useEffect(() => {
    if (!startedNew.current) void fetchText();
  }, [fetchText]);

  // The page says itself that the text was taken down, so Mina texter need not any more (after BR3.6). When this
  // fails nothing is lost: the message is shown there once more.
  const isUnseen = stored?.takeDownUnseen === true;
  useEffect(() => {
    if (isUnseen) void run(markOpened(contributorId, id));
  }, [isUnseen, contributorId, id, run]);

  const load = () => {
    setLoading(true);
    setLoadError(null);
    void fetchText();
  };

  const change = (part: Partial<TextContent>) => {
    setContent((now) => ({ ...now, ...part }));
    // What is corrected is no longer pointed out. The next try checks everything again.
    setProblems((now) => now.filter(({ field }) => !(inForm(field) in part)));
    setNotSubmitted(false);
  };

  /** Takes over what was stored, but keeps what has been written since `sent` was sent. */
  const accept = (own: OwnText, sent: TextContent) => {
    setStored(own);
    setContent((now) => {
      const written = (Object.keys(EMPTY_TEXT) as (keyof TextContent)[]).filter(
        (key) => now[key] !== sent[key],
      );
      return { ...own.content, ...Object.fromEntries(written.map((key) => [key, now[key]])) };
    });
    if (!stored) {
      const state: PlaceState = { keepPlace: true };
      void navigate(textPath(id), { replace: true, state });
    }
  };

  /** The text is not a draft any more. What was written here can still be copied. */
  const showChangedState = (own: OwnText, written: TextContent) => {
    if (!sameText(own.content, written)) setLeftOver(written);
    // It was taken down, and an editor has published it again meanwhile (after BR4.1).
    if (stored?.takenDownAt && own.state === 'published') setNotice('write.publicAgain');
    show(own);
  };

  /** There are new terms, which now cover the page. What to do is here when they are accepted (entry W2). */
  const waitForTerms = async (next: TextKey) => {
    setFailure(next);
    await recheck();
  };

  /** Saves over the revision given. Null when nothing was saved, and the page then says why. */
  const store = async (revision: number | null): Promise<OwnText | null> => {
    const sent = content;
    let from = revision;
    const earlier = unanswered.current;
    if (earlier) {
      // That save may have been done all the same, and is then not somebody else's change (entry BR4.2).
      const now = await run(getOwnText(id));
      if (!now.ok) {
        setFailure(now.error === 'network' ? 'write.noAnswer' : 'write.saveFailed');
        return null;
      }
      if (
        now.data &&
        (now.data.revision === earlier.from || sameText(now.data.content, earlier.sent))
      ) {
        from = now.data.revision;
      }
    }
    const result = await run(saveOwnText({ contributorId, id, revision: from, content: sent }));
    unanswered.current = null;
    if (!result.ok) {
      if (result.error !== 'network') {
        setFailure('write.saveFailed');
        return null;
      }
      unanswered.current = { sent, from };
      // It may have been saved all the same: look before anybody tries again (BR4.8).
      const now = await run(getOwnText(id));
      if (now.ok && now.data && sameText(now.data.content, sent)) {
        unanswered.current = null;
        accept(now.data, sent);
        return now.data;
      }
      setFailure('write.noAnswer');
      return null;
    }
    switch (result.data.outcome) {
      case 'saved':
        accept(result.data.text, sent);
        return result.data.text;
      case 'problems':
        setProblems(result.data.problems);
        return null;
      case 'conflict':
        setConflict({ outcome: 'conflict', changedAt: result.data.changedAt });
        return null;
      case 'state_changed':
        showChangedState(result.data.text, sent);
        return null;
      case 'terms_required':
        await waitForTerms('write.saveAgain');
        return null;
      case 'not_found':
        if (stored) setIsGone(true);
        else setFailure('write.saveFailed');
        return null;
    }
  };

  /** Adds a picture to the text, which is saved first if it never has been (pictures BR1.4). */
  const storePicture: StoreImage = async (picture) => {
    if (!stored) {
      // Something else is being saved right now, and two first saves would be in each other's way.
      if (working) return err('failed');
      clearMessages();
      setWorking('saving');
      const own = await store(null);
      setWorking(null);
      if (!own) return err('not_saved');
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

  const save = async () => {
    if (working) return;
    clearMessages();
    setWorking('saving');
    await store(stored?.revision ?? null);
    setWorking(null);
  };

  useSaveKeys(() => {
    if (hasUnsaved && !deleting) void save();
  });

  /** Saves what is on the page over a version from somewhere else, whatever that one is now (AC2.1.5). */
  const keep = async () => {
    if (working) return;
    clearMessages();
    setWorking('saving');
    const now = await run(getOwnText(id));
    if (!now.ok) setFailure('write.saveFailed');
    else if (now.data) await store(now.data.revision);
    else setIsGone(true);
    setWorking(null);
  };

  const showSubmitted = (own: OwnText) => {
    show(own);
    setNotice('write.submitted');
  };

  const send = async () => {
    // Always once, so that somebody who has written nothing also gets to know what is missing (NFR7.12).
    const own = stored && !hasUnsaved ? stored : await store(stored?.revision ?? null);
    if (!own || !isWritable(own.state)) return;
    const result = await run(submitOwnText(contributorId, id, own.revision));
    if (!result.ok) {
      // It may have been submitted all the same.
      const now = result.error === 'network' ? await run(getOwnText(id)) : null;
      if (now?.ok && now.data?.state === 'waiting') return showSubmitted(now.data);
      return setFailure(result.error === 'network' ? 'write.noAnswer' : 'write.submitFailed');
    }
    switch (result.data.outcome) {
      case 'submitted':
        return showSubmitted(result.data.text);
      case 'problems':
        setNotSubmitted(true);
        return setProblems(result.data.problems);
      case 'conflict':
        return setConflict({ outcome: 'conflict', changedAt: result.data.changedAt });
      case 'state_changed':
        return showChangedState(result.data.text, own.content);
      case 'terms_required':
        return waitForTerms('write.submitAgain');
      case 'not_found':
        return setIsGone(true);
    }
  };

  const submit = async () => {
    if (working) return;
    clearMessages();
    setWorking('submitting');
    await send();
    setWorking(null);
  };

  /** It is a draft again, or an editor was first. Says which. */
  const showTakenBack = (own: OwnText) => {
    show(own);
    setNotice(
      own.state === 'draft' || own.state === 'waiting'
        ? 'write.takenBack'
        : `write.first.${own.state}`,
    );
  };

  /** Needs no question: nothing is lost, and the text can be submitted again (US3.2). */
  const takeBack = async () => {
    if (working) return;
    clearMessages();
    setWorking('taking_back');
    const result = await run(takeBackText(contributorId, id));
    if (result.ok) {
      if (result.data.outcome === 'not_found') setFailure('write.takeBackFailed');
      else showTakenBack(result.data.text);
    } else {
      // It may have been done all the same, or an editor was first: look before anybody tries again.
      const now = result.error === 'network' ? await run(getOwnText(id)) : null;
      if (now?.ok && now.data && now.data.state !== 'waiting') showTakenBack(now.data);
      else setFailure(now && !now.ok ? 'write.takeBackNoAnswer' : 'write.takeBackFailed');
    }
    setWorking(null);
  };

  /** The question was answered with yes, but the text is another one than when it was asked. */
  const cannotDelete = (now: OwnText) => {
    setDeleting(false);
    if (isWritable(now.state)) {
      setStored(now);
      setNotice('write.oncePublic');
    } else {
      showChangedState(now, content);
      setNotice('write.deleteSubmitted');
    }
  };

  const messages = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The list of what is missing, which leads to each field.
    if (problems.length > 0 && notSubmitted) messages.current?.focus();
  }, [problems, notSubmitted]);
  useEffect(() => {
    // The buttons can be far below, and what went wrong must not be missed.
    if (failure || conflict || isGone) messages.current?.scrollIntoView?.({ block: 'nearest' });
  }, [failure, conflict, isGone]);
  const previewButton = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The button that was used is gone, and the page is another one now.
    if (notice) title.current?.focus();
  }, [notice]);

  const errorsOf = useFieldErrors(problems);
  const heading = (name: string, state?: ReactNode) => (
    <div className="flex flex-col gap-3">
      <Link to={LIST_PATH} className="self-start text-base font-bold" data-testid="to-texts">
        <span aria-hidden="true">←&nbsp;</span>
        {text('write.back')}
      </Link>
      <div
        ref={title}
        tabIndex={-1}
        className="flex flex-wrap items-center gap-x-4 gap-y-2 focus:outline-none"
      >
        <PageTitle>{name}</PageTitle>
        {state}
      </div>
    </div>
  );

  if (loading) return <Loading />;
  if (loadError) {
    return (
      <div className="flex flex-col gap-4">
        {heading(text('write.edit'))}
        {loadError === 'not_found' ? (
          <Message kind="error" testId="text-not-found">
            {text('write.notFound')}
          </Message>
        ) : (
          <LoadError title="write.oneFailed" error={loadError} onRetry={load} />
        )}
      </div>
    );
  }

  // The comment comes first, before the text it is about (US4.3, US4.4).
  const comment = stored?.record?.comment;
  const fromEditors = stored && (comment || stored.changedByEditor) && (
    <section
      aria-labelledby={comment && 'comment-title'}
      className="flex flex-col gap-2 border-2 border-ink bg-paper p-4.5"
      data-testid="from-editors"
    >
      {comment && (
        <>
          <h2 id="comment-title" className="m-0 text-2xl font-black">
            {text('write.comment')}
          </h2>
          <Comment>{comment}</Comment>
        </>
      )}
      {stored.changedByEditor && (
        <p className="m-0 text-base font-bold">{text('write.changedByEditor')}</p>
      )}
    </section>
  );
  const noticeMessage = notice && (
    <Message kind="info" testId={notice === 'write.submitted' ? 'text-submitted' : 'text-notice'}>
      {text(notice)}
    </Message>
  );

  if (stored && !isWritable(stored.state)) {
    const { state } = stored;
    const { language, suggestedFormat } = stored.content;
    return (
      <div className="flex flex-col gap-6" data-testid="read-text">
        {heading(
          text(state === 'waiting' ? 'inbox.text' : 'write.read'),
          <TextState state={state} />,
        )}
        {noticeMessage}
        {leftOver && (
          <Message kind="error" testId="state-changed">
            {notice !== 'write.publicAgain' && (
              <p className="m-0 mb-3">{text('write.stateChanged')}</p>
            )}
            <LeftOver content={leftOver} />
          </Message>
        )}
        <p className="m-0 text-meta font-medium text-text-muted">
          {language && `${t(`language.${language}`)} · `}
          {suggestedFormat && `${t(`format.${suggestedFormat}`)} · `}
          <TextTime of={stored} />
        </p>
        {fromEditors}
        {stored.articleAddress && (
          <Link
            to={stored.articleAddress}
            className="self-start text-base font-bold"
            data-testid="open-on-site"
          >
            {text('write.openOnSite')}
          </Link>
        )}
        {state === 'scheduled' || state === 'published' ? (
          <MailToTorgny about="write.askForChange" testId="ask-for-change" />
        ) : (
          stored.oncePublic && <MailToTorgny about="write.oncePublic" testId="once-public" />
        )}
        {state === 'waiting' && (
          <div className="flex flex-col gap-3">
            <p className="m-0 max-w-200 text-base font-medium">{text('write.takeBackAbout')}</p>
            {failure && (
              <Message kind="error" testId="take-back-failed">
                {text(failure)}
              </Message>
            )}
            <Button
              aria-disabled={working !== null}
              onClick={() => void takeBack()}
              testId="take-back"
              className="self-start"
            >
              {text(working === 'taking_back' ? 'write.takingBack' : 'write.takeBack')}
            </Button>
          </div>
        )}
        <TextToRead content={stored.content} />
      </div>
    );
  }

  const language = content.language || undefined;
  let saveState: string = text('edit.notSavedYet');
  if (working === 'saving') saveState = text('edit.saving');
  else if (hasUnsaved) saveState = text('edit.unsaved');
  else if (stored) saveState = text('write.savedAt', { time: moment(stored.savedAt) });

  const form = (
    <div className="flex flex-col gap-6">
      {heading(
        text(stored ? 'write.edit' : 'write.new'),
        stored && <TextState state={stored.state} />,
      )}
      {noticeMessage}
      {stored?.takenDownAt && (
        <p className="m-0 max-w-200 text-base font-bold" data-testid="was-taken-down">
          {text(
            stored.record?.kind === 'time_cancelled' ? 'write.timeCancelled' : 'write.takenDown',
            { time: moment(stored.takenDownAt) },
          )}
        </p>
      )}
      {fromEditors}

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
        {isGone && (
          <Message kind="error" testId="text-gone">
            <p className="m-0 mb-3">{text('write.gone')}</p>
            <LeftOver content={content} />
          </Message>
        )}
        {savedForPicture && (
          <Message kind="info" testId="saved-for-picture">
            {text('write.savedForPicture')}
          </Message>
        )}
        {conflict && (
          <ConflictNotice
            conflict={conflict}
            content={content}
            onLoad={load}
            onKeep={() => void keep()}
          />
        )}
        <ProblemList problems={problems} />
        {notSubmitted && (
          <Message kind="info" testId="not-submitted">
            {text('write.notSubmitted')}
          </Message>
        )}
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_25rem]">
        {/* Not while it is submitted: what is written then would be on no page afterwards. */}
        <fieldset
          disabled={working === 'submitting'}
          className="m-0 flex min-w-0 flex-col gap-5 border-0 p-0"
          aria-label={text('edit.text')}
        >
          <div className="grid gap-5 md:grid-cols-3">
            <ChoiceField
              label={text('edit.language')}
              name="language"
              errors={errorsOf('language')}
              value={content.language}
              options={LANGUAGES.map((value) => ({ value, label: t(`language.${value}`) }))}
              empty={text('edit.chooseLanguage')}
              onChoose={(chosen) => change({ language: chosen })}
              testId="edit-language"
            />
            <ChoiceField
              label={text('write.suggestFormat')}
              name="suggested_format"
              errors={errorsOf('suggested_format')}
              value={content.suggestedFormat}
              options={SUGGESTED_FORMATS.map((value) => ({ value, label: t(`format.${value}`) }))}
              empty={text('write.noSuggestion')}
              onChoose={(suggestedFormat) => change({ suggestedFormat })}
              testId="edit-suggested-format"
            />
            <ChoiceField
              label={text('write.suggestSection')}
              name="suggested_section"
              errors={errorsOf('suggested_section')}
              value={content.suggestedSection}
              options={SECTIONS.map((value) => ({ value, label: t(`section.${value}`) }))}
              empty={text('write.noSuggestion')}
              onChoose={(suggestedSection) => change({ suggestedSection })}
              testId="edit-suggested-section"
            />
          </div>
          <Field
            label={text('edit.headline')}
            name="headline"
            hint={text('edit.headlineLimit')}
            errors={errorsOf('headline')}
          >
            {(control) => (
              <input
                {...control}
                lang={language}
                value={content.headline}
                onChange={(event) => change({ headline: event.target.value })}
                className={`${inputClass} h-14 text-2xl font-black`}
                data-testid="edit-headline"
              />
            )}
          </Field>
          <Field
            label={text('edit.standfirst')}
            name="standfirst"
            hint={text('edit.standfirstLimit')}
            errors={errorsOf('standfirst')}
          >
            {(control) => (
              <textarea
                {...control}
                lang={language}
                rows={3}
                value={content.standfirst}
                onChange={(event) => change({ standfirst: event.target.value })}
                className={textareaClass}
                data-testid="edit-standfirst"
              />
            )}
          </Field>
          <BodyField
            value={content.body}
            onChange={(body) => change({ body })}
            language={language}
            errors={errorsOf('body')}
            store={storeLater}
          />
          <ImageUpload
            label={text('edit.leadImage')}
            store={storeLater}
            name="lead_image_url"
            url={content.leadImageUrl}
            // What is said about a picture goes with it.
            onChange={(leadImageUrl) =>
              change(
                leadImageUrl
                  ? { leadImageUrl }
                  : { leadImageUrl, leadImageAlt: '', leadImageCredit: '' },
              )
            }
            errors={errorsOf('lead_image_url')}
            testId="lead-image"
          />
          {content.leadImageUrl && (
            <>
              <Field
                label={text('edit.leadImageAlt')}
                name="lead_image_alt"
                hint={text('edit.altHint')}
                errors={errorsOf('lead_image_alt')}
              >
                {(control) => (
                  <input
                    {...control}
                    lang={language}
                    value={content.leadImageAlt}
                    onChange={(event) => change({ leadImageAlt: event.target.value })}
                    className={inputClass}
                    data-testid="edit-lead-image-alt"
                  />
                )}
              </Field>
              <Field
                label={text('edit.leadImageCredit')}
                name="lead_image_credit"
                hint={text('edit.creditHint')}
                errors={errorsOf('lead_image_credit')}
              >
                {(control) => (
                  <input
                    {...control}
                    value={content.leadImageCredit}
                    onChange={(event) => change({ leadImageCredit: event.target.value })}
                    className={inputClass}
                    data-testid="edit-lead-image-credit"
                  />
                )}
              </Field>
            </>
          )}
        </fieldset>

        <section
          aria-labelledby="ready-title"
          className="flex flex-col gap-4 border-2 border-ink bg-paper p-4.5"
        >
          <h2 id="ready-title" className="m-0 text-2xl font-black">
            {text('write.ready')}
          </h2>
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
              onClick={() => void submit()}
              testId="submit"
            >
              {text(working === 'submitting' ? 'write.submitting' : 'write.submit')}
            </Button>
            <Button aria-disabled={working !== null} onClick={() => void save()} testId="save">
              {text(working === 'saving' ? 'edit.saving' : 'edit.save')}
            </Button>
            <Button ref={previewButton} onClick={() => setPreviewing(true)} testId="preview">
              {text('edit.preview')}
            </Button>
            {stored && !stored.oncePublic && (
              <Button
                aria-disabled={working !== null}
                onClick={() => working === null && setDeleting(true)}
                testId="delete-text"
              >
                {text('write.delete')}
              </Button>
            )}
          </div>
          <p className="m-0 text-meta font-medium text-text-muted">{text('write.submitSaves')}</p>
          <p className="m-0 text-base font-medium">{text('write.editorReads')}</p>
          <p className="m-0 text-base font-medium" data-testid="mail-limit">
            {text('write.mailLimit')}
          </p>
          {stored?.oncePublic && <MailToTorgny about="write.oncePublic" testId="once-public" />}
        </section>
      </div>
      {deleting && stored && (
        <DeleteTextDialog
          own={stored}
          onDeleted={() => {
            const state: PlaceState = { deleted: 'done' };
            // In place of this page, which Back would otherwise lead to.
            void navigate(LIST_PATH, { replace: true, state });
          }}
          onChanged={cannotDelete}
          onLoad={() => {
            if (hasUnsaved && !window.confirm(text('conflict.confirm'))) return;
            setDeleting(false);
            load();
          }}
          onClose={() => setDeleting(false)}
        />
      )}
    </div>
  );

  return (
    <>
      {previewing && (
        <ArticlePreview
          content={{
            ...EMPTY_CONTENT,
            headline: content.headline,
            standfirst: content.standfirst,
            body: content.body,
            language: content.language,
            leadImageUrl: content.leadImageUrl,
            leadImageAlt: content.leadImageAlt,
            leadImageCredit: content.leadImageCredit,
            origin: 'contributor',
            format: content.suggestedFormat || 'column',
          }}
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
