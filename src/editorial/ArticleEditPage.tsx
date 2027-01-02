import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
  type EditorialError,
  getArticleDates,
  getCorrections,
  getEditorialArticle,
  getTranslation,
  listEditorialArticles,
  listEditorialContributors,
  restoreArticle,
  saveArticle,
} from '../resources/editorialResource';
import { type Result, ok } from '../domain/article';
import { useT } from '../i18n/language';
import { AnalysisLinks } from './AnalysisLinks';
import type { LinkedAnalysis } from './analysisModel';
import { ArchiveSection } from './ArchiveSection';
import { DetailFields, ReceivedText, TextFields, type ArticleFieldsProps } from './ArticleFields';
import { AiLabel } from './AnalysisParts';
import { ArticlePreview } from './ArticlePreview';
import type { CorrectionsOverview } from './correctionsModel';
import { ClapsSection } from './ClapsSection';
import { CorrectionsSection } from './CorrectionsSection';
import { ConfirmDialog, ReasonField } from './Dialog';
import { DeleteForGood } from './DeleteForGood';
import { DraftPanel } from './DraftPanel';
import { HeldTextPage } from './HeldTextPage';
import {
  type ArticleContent,
  type ArticleDates,
  type ArticleListItem,
  type Conflict,
  EMPTY_CONTENT,
  type EditorialArticle,
  type EditorialContributor,
  type Problem,
  type ReviewRecord,
  type StateChanged,
  type TranslationOverview,
  choosablePairs,
  sameContent,
} from './model';
import { INBOX_PATH, LIST_PATH, type PlaceState, articlePath, lastListSearch } from './paths';
import { PublishPanel } from './PublishPanel';
import { RecordsDialog } from './Records';
import { useSession } from './sessionContext';
import { proposeSlug } from './slug';
import { DecisionButtons, SomebodyWasFirst, SubmissionPanel } from './SubmissionPanel';
import { type TextKey, useTexts } from './texts';
import { TranslationLink } from './TranslationLink';
import {
  Button,
  Collapsible,
  LoadError,
  Loading,
  Message,
  PageTitle,
  ProblemList,
  StateBadge,
} from './ui';
import { useUnsavedWarning } from './unsaved';
import { useLoaded } from './useLoaded';
import type { EmptiedField, KeptField, Restored } from './versions';
import { useRecordText } from './useRecordText';
import { useSaveKeys } from './useSaveKeys';
import { VersionsDialog } from './VersionsDialog';
import { ConflictNotice } from './WritingParts';

/** After these decisions editors still have the text, so there is a newer version to load. */
const WITH_EDITORS = ['accepted', 'time_changed', 'taken_down', 'time_cancelled'] as const;

const slugFor = (headline: string) => proposeSlug(headline, 'artikel');

/** Whether an address looks like the one proposed from the headline, perhaps with a number added. */
function isProposed({ slug, headline }: ArticleContent): boolean {
  const proposed = slugFor(headline);
  return (
    slug === proposed ||
    (slug.startsWith(`${proposed}-`) && /^\d+$/.test(slug.slice(proposed.length + 1)))
  );
}

const RESTORED_FIELDS: Record<KeptField | EmptiedField, TextKey> = {
  slug: 'edit.slug',
  origin: 'edit.origin',
  format: 'edit.format',
  contributorId: 'edit.contributor',
  pairedArticleId: 'edit.pair',
};

/** Says that an earlier version is in the form, and what of it is not (US-0609 FR3.1, FR3.3, FR3.4). */
function RestoredNotice({
  restored: { kept, emptied },
  hasUnsaved,
}: {
  restored: Restored;
  hasUnsaved: boolean;
}) {
  const { text } = useTexts();
  const names = (fields: (KeptField | EmptiedField)[]) => ({
    fields: fields.map((field) => text(RESTORED_FIELDS[field])).join(', '),
  });
  return (
    <Message kind="info" testId="version-restored">
      <p className="m-0">
        {text('versions.restored')} {hasUnsaved && text('versions.notSaved')}
      </p>
      {kept.length > 0 && <p className="m-0 mt-1.5">{text('versions.kept', names(kept))}</p>}
      {emptied.length > 0 && (
        <p className="m-0 mt-1.5">{text('versions.emptied', names(emptied))}</p>
      )}
    </Message>
  );
}

/** What is deleted for good, as it was when the page was opened (leaving BR4.2). */
const toDelete = ({ id, revision, content, submission }: EditorialArticle) => ({
  id,
  revision,
  headline: content.headline,
  contributorState: submission?.contributorState,
  writer: submission?.hasAccess ? submission.contributorName : undefined,
});

/**
 * What can be done with an archived article: restore it, and for an administrator delete it for good
 * (US-0612 FR2.3, FR3.3, FR4.2). The database checks both again.
 */
function ArchivedPanel({
  article,
  onRestored,
  onConflict,
  onDeleted,
}: {
  article: EditorialArticle;
  onRestored: (article: EditorialArticle) => void;
  /** Also when its contributor has gone on with it, and it has left the archive (after BR4.4). */
  onConflict: (conflict: Conflict | StateChanged) => void;
  onDeleted: (imagesLeft: boolean) => void;
}) {
  const { text } = useTexts();
  const { run } = useSession();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState('');
  const [working, setWorking] = useState<'restore' | 'delete' | null>(null);
  const [message, setMessage] = useState<TextKey | null>(null);

  const restore = async () => {
    setAsking(false);
    setWorking('restore');
    const result = await run(restoreArticle(article.id, article.revision, reason.trim()));
    setWorking(null);
    if (!result.ok) return setMessage('removal.failed');
    switch (result.data.outcome) {
      case 'done':
        return onRestored(result.data.article);
      case 'conflict':
      case 'state_changed':
        return onConflict(result.data);
      case 'not_archived':
        return setMessage('restore.notArchived');
      default:
        return setMessage('removal.failed');
    }
  };

  return (
    <section
      aria-labelledby="archived-title"
      className="flex flex-col gap-4 border-2 border-dashed border-status-note p-4.5"
      data-testid="archived-panel"
    >
      <h2 id="archived-title" className="m-0 text-2xl font-black">
        {text('archived.title')}
      </h2>
      <div className="flex flex-wrap gap-2.5">
        <Button
          look="primary"
          disabled={working !== null}
          onClick={() => {
            setReason('');
            setMessage(null);
            setAsking(true);
          }}
          testId="article-restore"
        >
          {text('restore.button')}
        </Button>
        {article.mayDelete && (
          <DeleteForGood
            article={toDelete(article)}
            disabled={working !== null}
            onDeleted={onDeleted}
            onConflict={onConflict}
            onWorking={(now) => setWorking(now ? 'delete' : null)}
          />
        )}
      </div>
      {working === 'restore' && (
        <Message kind="info" testId="archived-working">
          {text('publish.working')}
        </Message>
      )}
      {message && (
        <Message kind="error" testId="archived-message">
          {text(message)}
        </Message>
      )}
      {asking && (
        <ConfirmDialog
          title={text('restore.title')}
          text={text('restore.text')}
          confirmLabel={text('restore.button')}
          onCancel={() => setAsking(false)}
          onConfirm={() => void restore()}
        >
          <ReasonField value={reason} onChange={setReason} />
        </ConfirmDialog>
      )}
    </section>
  );
}

export interface ArticleEditPageProps {
  id: string;
  /** Not saved yet, so there is nothing to load. */
  isNew: boolean;
  /** Opened from Inkommet, which is then the way back (US-0201). */
  fromInbox?: boolean;
  /** A text that waited has been decided about, so the number that waits is another. */
  onDecided?: () => void;
}

/**
 * Writes, previews and publishes one article (FR3 to FR7). For a text that a contributor has submitted it also
 * says who wrote it and what was decided before, and it can be returned or declined (US4.1 to US4.4).
 */
export function ArticleEditPage({ id, isNew, fromInbox = false, onDecided }: ArticleEditPageProps) {
  const t = useT();
  const { text, moment } = useTexts();
  const { run } = useSession();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState<EditorialError | 'not_found' | null>(null);
  /** The article as it is stored. */
  const [stored, setStored] = useState<EditorialArticle | null>(null);
  /** What is written on the page. */
  const [content, setContent] = useState<ArticleContent>(EMPTY_CONTENT);
  const [slugProposed, setSlugProposed] = useState(isNew);

  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [failure, setFailure] = useState<TextKey | null>(null);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [comparing, setComparing] = useState(false);
  /** An earlier version was put in the form, and has not been saved since (US-0609 FR3.1). */
  const [restored, setRestored] = useState<Restored | null>(null);
  /** What somebody else did with a contributor's text while it was open here (decisions BR1.3). */
  const [first, setFirst] = useState<ReviewRecord | 'saved' | null>(null);
  /** The editor's own decision, whose answer was lost. */
  const [ownDecision, setOwnDecision] = useState<ReviewRecord | null>(null);
  const [showingRecords, setShowingRecords] = useState(false);
  /** What is written to the contributor. It stays when a decision fails (decisions NFR7.39). */
  const [comments, setComments] = useState({ return: '', decline: '' });
  const recordText = useRecordText();

  const [contributors, setContributors] = useState<EditorialContributor[]>([]);
  const [contributorsFailed, setContributorsFailed] = useState(false);
  const [articles, setArticles] = useState<ArticleListItem[]>([]);

  const submission = stored?.submission;
  const isWaiting = submission?.state === 'waiting';
  const hasUnsaved = !sameContent(content, stored?.content ?? EMPTY_CONTENT);
  /** A report or a correction is written and not sent: it is not part of the article's form. */
  const [writingCorrection, setWritingCorrection] = useState(false);
  useUnsavedWarning(hasUnsaved || writingCorrection);

  const show = useCallback((article: EditorialArticle) => {
    setStored(article);
    setContent(article.content);
    setSlugProposed(!article.slugLocked && isProposed(article.content));
    setProblems([]);
    setConflict(null);
    setFailure(null);
    setRestored(null);
    setFirst(null);
    setOwnDecision(null);
  }, []);

  const fetchArticle = useCallback(async () => {
    const result = await run(getEditorialArticle(id));
    setLoading(false);
    if (!result.ok) setLoadError(result.error);
    else if (result.data === null) setLoadError('not_found');
    else show(result.data);
  }, [id, run, show]);

  // Only when the page opens: after its first save a new article is already here.
  const startedNew = useRef(isNew);
  useEffect(() => {
    if (!startedNew.current) void fetchArticle();
  }, [fetchArticle]);

  /** Takes over only where the article comes from: what is written is not touched. */
  const showSources = ({ draft, provenance, sourcesChanged }: EditorialArticle) =>
    setStored((before) => before && { ...before, draft, provenance, sourcesChanged });

  /** Gets how the sources stand after a changed link. What is written is not touched (review FR6.2). */
  const refreshSources = async () => {
    const result = await run(getEditorialArticle(id));
    if (!result.ok || !result.data) return;
    showSources(result.data);
  };

  const load = () => {
    setLoading(true);
    setLoadError(null);
    void fetchArticle();
  };

  useEffect(() => {
    void run(listEditorialContributors()).then((result) => {
      if (result.ok) setContributors(result.data);
      setContributorsFailed(!result.ok);
    });
  }, [run]);

  const isOpposing = content.format === 'opposing_view';
  useEffect(() => {
    if (!isOpposing) return;
    void run(listEditorialArticles()).then((result) => {
      if (!result.ok) return;
      setArticles(choosablePairs(result.data, id));
    });
  }, [isOpposing, id, run]);

  /**
   * The link to the article's other language. Loaded again with every new revision, so that it says
   * whether the text has changed since it was marked (translations FR2.3). Neither an article that is
   * not saved, an external analysis nor a text that waits for a decision can have one.
   */
  const linkable = stored !== null && stored.analysis === undefined && !isWaiting;
  const linkableRevision = linkable ? stored.revision : null;
  const translationRequest = useCallback(
    (): ReturnType<typeof getTranslation> | Promise<Result<null, never>> =>
      linkableRevision === null ? Promise.resolve(ok(null)) : getTranslation(id),
    [id, linkableRevision],
  );
  const translation = useLoaded<TranslationOverview | null>(translationRequest);
  const link = translation.data?.link;
  /** It must keep this language, or both versions would have the same one (translations FR1.6). */
  const lockedLanguage = (link && stored?.content.language) || undefined;

  /**
   * When readers see that it was first published and last updated. Loaded again with every new
   * revision, since a publication is one (updates FR4.3). An article that is not saved has neither.
   */
  const storedRevision = stored?.revision ?? null;
  const datesRequest = useCallback(
    (): ReturnType<typeof getArticleDates> | Promise<Result<null, never>> =>
      storedRevision === null ? Promise.resolve(ok(null)) : getArticleDates(id),
    [id, storedRevision],
  );
  const dates = useLoaded<ArticleDates | null>(datesRequest);

  /**
   * The reports about the article and its corrections (corrections FR5.1). A new article has none, nor a text that
   * waits for a decision.
   */
  const isStored = stored !== null && !isWaiting;
  const correctionsRequest = useCallback(
    (): ReturnType<typeof getCorrections> | Promise<Result<null, never>> =>
      isStored ? getCorrections(id) : Promise.resolve(ok(null)),
    [id, isStored],
  );
  const corrections = useLoaded<CorrectionsOverview | null>(correctionsRequest);
  /** Those that readers see (corrections FR4.6). */
  const shownCorrections = (corrections.data?.corrections ?? []).filter(
    ({ withdrawn }) => !withdrawn,
  );

  const change = (part: Partial<ArticleContent>) => {
    if (part.slug !== undefined) setSlugProposed(false);
    const slug =
      part.headline !== undefined && slugProposed ? { slug: slugFor(part.headline) } : {};
    // From what is written now: an image may be ready long after its upload began.
    setContent((now) => ({ ...now, ...part, ...slug }));
    // What is corrected is no longer pointed out. The next try checks everything again.
    setProblems((now) =>
      now.filter(({ field }) => {
        const name = field.replace(/_(\w)/g, (_, letter: string) => letter.toUpperCase());
        return !(name in part);
      }),
    );
  };

  const restoredRef = useRef<HTMLDivElement>(null);
  /** Puts an earlier version in the form, unsaved. What is stored is not touched (US-0609 FR3.1). */
  const restoreVersion = (version: Restored) => {
    flushSync(() => {
      setComparing(false);
      setContent(version.content);
      // The address stays, also when the restored headline is changed later (US-0609 FR3.3).
      setSlugProposed(false);
      setProblems([]);
      setRestored(version);
    });
    // The button that was used is gone with its dialog: go on from what is said about the form.
    restoredRef.current?.focus();
  };

  /** Takes over what was stored, but keeps what has been written since `sent` was sent. */
  const accept = (article: EditorialArticle, sent: ArticleContent) => {
    setStored(article);
    setContent((now) => {
      const keys = Object.keys(EMPTY_CONTENT) as (keyof ArticleContent)[];
      const written = keys.filter((key) => now[key] !== sent[key]);
      return { ...article.content, ...Object.fromEntries(written.map((key) => [key, now[key]])) };
    });
  };

  /** Back to Inkommet, which says what was decided. */
  const leaveDecided = (kind: 'return' | 'decline') => {
    onDecided?.();
    const state: PlaceState = { decided: { kind, name: submission?.contributorName ?? '' } };
    void navigate(INBOX_PATH, { state });
  };

  /** Loads the article after the editor's own decision, and keeps what has been written since. */
  const showOwnDecision = async (record: ReviewRecord) => {
    if (record.kind === 'returned') return leaveDecided('return');
    if (record.kind === 'declined') return leaveDecided('decline');
    const now = await run(getEditorialArticle(id));
    if (!now.ok || !now.data) return setFailure('edit.failed');
    // Changes that were not published go when a text is taken down, and the question said so (after BR3.4).
    if (record.kind === 'taken_down' || record.kind === 'time_cancelled') show(now.data);
    else accept(now.data, stored?.content ?? now.data.content);
    setOwnDecision(record);
  };

  /**
   * Compares what happened last to a contributor's text with what had happened when the page was opened, and says
   * who was first. False when nothing has been decided since then (decisions BR1.3).
   */
  const sayWhatHappened = (record: ReviewRecord): boolean => {
    if (record.id === submission?.records.at(-1)?.id) return false;
    if (record.kind === 'submitted') {
      const { at: changedAt, by: changedBy } = record;
      setConflict({ outcome: 'conflict', changedAt, changedBy, record });
    } else if (record.own && record.kind !== 'access_removed') {
      void showOwnDecision(record);
    } else {
      setConflict(null);
      setFirst(record);
    }
    onDecided?.();
    return true;
  };

  /** `wasSaving` is false for a deletion, which says for itself that nothing was done. */
  const refused = (answer: Conflict | StateChanged, wasSaving = true) => {
    if (
      answer.outcome === 'state_changed' &&
      (answer.contributorState === 'working' || answer.contributorState === 'left') &&
      answer.record?.kind !== 'taken_back' &&
      answer.record?.kind !== 'access_removed'
    ) {
      // It was taken down, and its contributor has saved a change since: only they have it now (after BR4.3).
      setConflict(null);
      return setFirst('saved');
    }
    if (answer.record && sayWhatHappened(answer.record)) return;
    if (answer.outcome === 'conflict') setConflict({ ...answer, record: undefined });
    else if (wasSaving) setFailure('edit.saveFailed');
  };

  const deleted = (imagesLeft: boolean) => {
    onDecided?.();
    const state: PlaceState = { deleted: imagesLeft ? 'images_left' : 'done' };
    void navigate(LIST_PATH, { state });
  };

  const save = async (): Promise<EditorialArticle | null> => {
    if (stored && !hasUnsaved) return stored;
    setFailure(null);
    if (content.headline.trim() === '') {
      setProblems([{ field: 'headline', reason: 'missing' }]);
      return null;
    }
    if (lockedLanguage && content.language !== lockedLanguage) {
      setProblems([{ field: 'language', reason: 'linked' }]);
      return null;
    }
    setProblems([]);
    setSaving(true);
    const sent = content;
    const result = await run(
      saveArticle({ id, revision: stored?.revision ?? null, content: sent, slugProposed }),
    );
    setSaving(false);
    if (!result.ok) {
      if (result.error === 'invalid' && linkable && sent.language !== stored.content.language) {
        // Perhaps somebody has linked it since the page was opened: then say why it was refused.
        const now = await run(getTranslation(id));
        if (now.ok && now.data.link) {
          translation.replace(now.data);
          setProblems([{ field: 'language', reason: 'linked' }]);
          return null;
        }
      }
      setFailure('edit.saveFailed');
      return null;
    }
    switch (result.data.outcome) {
      case 'saved': {
        const { article } = result.data;
        accept(article, sent);
        setConflict(null);
        setFirst(null);
        setRestored(null);
        if (!stored) {
          const state: PlaceState = { keepPlace: true };
          void navigate(articlePath(id), { replace: true, state });
        }
        return article;
      }
      case 'conflict':
      case 'state_changed':
        refused(result.data);
        return null;
      case 'problems':
        setProblems(result.data.problems);
        return null;
      case 'slug_taken':
        setProblems([{ field: 'slug', reason: 'taken' }]);
        return null;
      case 'slug_locked': {
        // The article was scheduled, and has become public since the page was opened.
        setProblems([{ field: 'slug', reason: 'locked' }]);
        const now = await run(getEditorialArticle(id));
        if (now.ok && now.data) {
          const { data } = now;
          setStored(
            (before) =>
              before && {
                ...before,
                state: data.state,
                slugLocked: true,
                publishedAt: data.publishedAt,
              },
          );
          setContent((written) => ({ ...written, slug: data.content.slug }));
          setSlugProposed(false);
        }
        return null;
      }
      case 'origin_protected':
        setProblems([{ field: 'origin', reason: 'protected' }]);
        return null;
      case 'not_found':
        setFailure('edit.saveFailed');
        return null;
    }
  };

  /** How many analyses the article builds on, for the line under "Source analysis" (US-0613 FR3.3). */
  const [links, setLinks] = useState<{ count: number; flagged: number } | null>(null);
  const showLinks = useCallback(
    (linked: LinkedAnalysis[]) =>
      setLinks({ count: linked.length, flagged: linked.filter((item) => item.flagged).length }),
    [],
  );

  const busy = saving || publishing;
  useSaveKeys(() => {
    if (!busy && hasUnsaved) void save();
  });

  // After a text has been taken down the button that did it is gone: go on from who has the text (after NFR5.9).
  const noteRef = useRef<HTMLDivElement>(null);
  const submissionState = submission?.state;
  const earlierState = useRef(submissionState);
  useEffect(() => {
    if (earlierState.current === 'accepted' && submissionState === 'draft') {
      noteRef.current?.focus();
    }
    earlierState.current = submissionState;
  }, [submissionState]);

  const previewButton = useRef<HTMLButtonElement>(null);
  const problemsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (problems.length > 0) problemsRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [problems]);

  // Back to the list as the editor left it, search and filters included (US-0613 FR1.4).
  const backLink = (
    <Link
      to={fromInbox ? INBOX_PATH : `${LIST_PATH}${lastListSearch.articles}`}
      className="self-start text-base font-bold"
      data-testid={fromInbox ? 'to-inbox' : 'to-list'}
    >
      <span aria-hidden="true">←&nbsp;</span>
      {text(fromInbox ? 'inbox.back' : 'tool.back')}
    </Link>
  );

  if (loading) return <Loading />;
  if (loadError) {
    return (
      <div className="flex flex-col gap-4">
        {loadError === 'not_found' && fromInbox && (
          <Message kind="info" testId="submission-gone">
            <p className="m-0 mb-3">{text('inbox.gone')}</p>
            <Button onClick={() => setShowingRecords(true)} testId="show-records">
              {text('records.show')}
            </Button>
          </Message>
        )}
        {showingRecords && <RecordsDialog id={id} onClose={() => setShowingRecords(false)} />}
        {loadError === 'not_found' && !fromInbox && (
          // A contributor may have it.
          <HeldTextPage id={id} onLoad={load} />
        )}
        {loadError !== 'not_found' && (
          <LoadError title="edit.failed" error={loadError} onRetry={load} />
        )}
        {backLink}
      </div>
    );
  }

  /** Nobody knows the name when the person's data is erased (leaving NFR7.107). */
  const writer = submission && (submission.contributorName || text('person.former'));
  const fields: ArticleFieldsProps = {
    content,
    onChange: change,
    slugLocked: stored?.slugLocked ?? false,
    problems,
    contributors,
    contributorsFailed,
    onContributorSaved: (contributor) => {
      setContributors((now) =>
        [...now, contributor].sort((a, b) => a.name.localeCompare(b.name, 'sv')),
      );
      change({ contributorId: contributor.id });
    },
    articles,
    analysis: stored?.analysis,
    isWrittenDraft: stored?.draft !== undefined,
    lockedLanguage,
    articleId: stored?.id,
    submittedBy: writer,
  };
  // Read-only until it is restored: the database refuses every change anyway (US-0612 FR2.2).
  const archived = stored?.archived === true;
  // Nobody among the editors made or saved it: then it was the contributor.
  const person = (name = writer) => name ?? text('edit.unknownPerson');
  const saveState: TextKey = saving
    ? 'edit.saving'
    : hasUnsaved
      ? 'edit.unsaved'
      : stored
        ? 'edit.saved'
        : 'edit.notSavedYet';

  /** Save and Preview, beside Publish at the top of the side column (US-0613 FR3.5). */
  const publishActions = (
    <div className="flex flex-wrap items-center gap-2.5 border-t-2 border-border pt-4">
      <span
        role="status"
        className={`px-2.5 py-1 text-base font-extrabold ${hasUnsaved ? 'bg-accent text-ink' : 'bg-surface-muted text-ink'}`}
        data-testid="save-state"
      >
        {text(saveState)}
      </span>
      {/* Not disabled while saving: that would take the keyboard's place on the page. */}
      {!archived && (
        <Button
          aria-disabled={busy}
          onClick={() => {
            if (!busy) void save();
          }}
          testId="save"
        >
          {text(saving ? 'edit.saving' : 'edit.save')}
        </Button>
      )}
      <Button ref={previewButton} onClick={() => setPreviewing(true)} testId="preview">
        {text('edit.preview')}
      </Button>
      {stored && submission && isWaiting && (
        <div className="w-full">
          <DecisionButtons
            article={stored}
            submission={submission}
            hasUnsaved={hasUnsaved}
            busy={busy}
            onSave={async () => (await save()) !== null}
            onDrop={() => show(stored)}
            comments={comments}
            onComments={setComments}
            onDone={leaveDecided}
            onRefused={refused}
          />
        </div>
      )}
    </div>
  );

  // The lines under the sections' headings, which say what is inside (US-0613 FR3.3).
  const contributorName = contributors.find(({ id: its }) => its === content.contributorId)?.name;
  const detailsSummary = [
    t(`format.${content.format}`),
    content.language ? t(`language.${content.language}`) : '',
    contributorName ?? '',
  ]
    .filter(Boolean)
    .join(' · ');
  const draft = stored?.draft;
  const draftSummary =
    draft &&
    text(
      draft.flagged
        ? 'section.aiFlagged'
        : stored.state === 'draft'
          ? 'section.aiNotReviewed'
          : 'section.aiDone',
      { source: draft.analysis.sourceName },
    );
  let translationSummary: string | undefined;
  if (link) {
    translationSummary = [
      link.role === 'translation'
        ? text('translation.isTranslation', { mark: text(`translation.mark.${link.mark}`) })
        : text('translation.isOriginal'),
      link.translationChanged || link.originalChanged ? text('translation.changedSummary') : '',
    ]
      .filter(Boolean)
      .join(' · ');
  } else if (translation.data) {
    translationSummary = text('translation.none');
  }
  // The byline is missing because the contributor has no profile, and the way to it is another one.
  const shownProblems = submission?.profileMissing
    ? problems.map((problem) =>
        problem.field === 'contributor_id' ? { ...problem, reason: 'profile_missing' } : problem,
      )
    : problems;
  // A problem may point into a closed section: it opens, so that the problem leads to its field.
  const hasProblems = problems.length > 0;

  /** Who has a text that was taken down, and until when editors can still change it (after BR4.7). */
  const heldNote = submission?.contributorState === 'unchanged' && (
    <div
      ref={noteRef}
      tabIndex={-1}
      className="flex flex-col gap-1.5 border-2 border-ink bg-paper p-4.5 text-base font-medium break-words focus:outline-none"
      data-testid="held-note"
    >
      <p className="m-0 font-bold">
        {text(
          submission.records.at(-1)?.kind === 'time_cancelled'
            ? 'held.noteCancelled'
            : 'held.noteTakenDown',
          { name: submission.contributorName },
        )}
      </p>
      {!archived && (
        <p className="m-0">
          {text('held.noteUntil', { name: submission.contributorName })}{' '}
          {text('held.noteSees', { name: submission.contributorName })}
        </p>
      )}
    </div>
  );

  return (
    <>
      {previewing && (
        <ArticlePreview
          content={content}
          contributors={contributors}
          articles={articles}
          publishedAt={stored?.publishedAt}
          provenance={stored?.provenance}
          translationMark={link?.role === 'translation' ? link.mark : undefined}
          corrections={shownCorrections}
          dates={dates.data ?? undefined}
          onBack={() => {
            flushSync(() => setPreviewing(false));
            previewButton.current?.focus();
          }}
        />
      )}
      {/* Stays on the page during the preview, so that the text can still be undone afterwards. */}
      <div hidden={previewing} className={previewing ? '' : 'flex flex-col gap-6'}>
        <div className="flex flex-col gap-3">
          {backLink}
          <PageTitle>
            {text(isWaiting ? 'inbox.text' : stored ? 'edit.title' : 'edit.newTitle')}
          </PageTitle>
        </div>

        <div ref={problemsRef} className="flex flex-col gap-3 empty:hidden">
          {archived && (
            <Message kind="info" testId="archived-banner">
              {text('archived.banner')}
            </Message>
          )}
          {failure && (
            <Message kind="error" testId="save-failed">
              <p className="m-0 mb-3">{text(failure)}</p>
              <Button disabled={busy} onClick={() => void save()} testId="save-retry">
                {text('edit.save')}
              </Button>
            </Message>
          )}
          {conflict && <ConflictNotice conflict={conflict} content={content} onLoad={load} />}
          {first && (
            <SomebodyWasFirst
              record={first === 'saved' ? null : first}
              contributorName={submission?.contributorName}
              unsaved={hasUnsaved ? content : null}
              onLoad={
                first !== 'saved' && WITH_EDITORS.some((kind) => kind === first.kind)
                  ? load
                  : undefined
              }
            />
          )}
          {ownDecision && (
            <Message kind="info" testId="own-decision">
              {recordText(ownDecision)}
            </Message>
          )}
          <ProblemList problems={shownProblems} />
          {restored && (
            <div ref={restoredRef} tabIndex={-1}>
              <RestoredNotice restored={restored} hasUnsaved={hasUnsaved} />
            </div>
          )}
        </div>

        {heldNote}
        {submission && (
          <SubmissionPanel
            submission={submission}
            onProfileSaved={(profile) => {
              // The database has given every waiting text the byline, without a new revision (decisions BR4.5).
              const contributorId = profile.id;
              setStored((now) =>
                now?.submission
                  ? {
                      ...now,
                      content: { ...now.content, contributorId },
                      submission: { ...now.submission, profileMissing: false },
                    }
                  : now,
              );
              setContributors((now) => [...now, profile]);
              change({ contributorId });
            }}
          />
        )}

        <div className="grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_21rem] lg:grid-cols-[minmax(0,1fr)_25rem]">
          {/* A disabled fieldset makes every control in it read-only, and adds no box of its own. */}
          <fieldset disabled={archived} className="contents">
            {stored?.analysis ? (
              <ReceivedText content={content} analysis={stored.analysis} />
            ) : (
              <TextFields {...fields} />
            )}
          </fieldset>
          {/* Stretched to the text's height, so that Publishing can stay in view (US-0613 FR3.7). */}
          <div className="flex min-w-0 flex-col gap-4 self-stretch">
            <div className="z-10 bg-paper lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto">
              {archived ? (
                <section
                  aria-labelledby="publish-title"
                  className="flex flex-col gap-4 border-2 border-ink bg-paper p-4.5"
                  data-testid="publish-archived"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <h2 id="publish-title" className="m-0 text-2xl font-black">
                      {text('publish.title')}
                    </h2>
                    <StateBadge state="archived" testId="publish-badge" />
                  </div>
                  {publishActions}
                </section>
              ) : (
                <PublishPanel
                  article={stored}
                  content={content}
                  hasUnsaved={hasUnsaved}
                  busy={busy}
                  save={save}
                  onChanged={(article, replaceText) => {
                    if (replaceText) show(article);
                    else accept(article, stored?.content ?? content);
                    if (isWaiting && article.submission?.state !== 'waiting') onDecided?.();
                  }}
                  onProblems={setProblems}
                  onConflict={refused}
                  onRecord={sayWhatHappened}
                  onWorking={setPublishing}
                  actions={publishActions}
                />
              )}
            </div>
            <Collapsible
              name="details"
              title={text('section.details')}
              summary={detailsSummary}
              openNow={hasProblems}
              testId="section-details"
            >
              <fieldset disabled={archived} className="contents">
                <DetailFields {...fields} />
              </fieldset>
            </Collapsible>
            {stored?.draft && (
              <Collapsible
                name="ai"
                title={text('section.ai')}
                summary={draftSummary}
                defaultOpen={false}
                openNow={hasProblems}
                testId="section-ai"
              >
                <fieldset disabled={archived} className="contents">
                  <DraftPanel
                    articleId={stored.id}
                    draft={stored.draft}
                    language={content.language || undefined}
                    onReviewed={showSources}
                    onReload={() => void refreshSources()}
                  />
                </fieldset>
              </Collapsible>
            )}
            {/* A contributor's text is never built on an analysis (decisions NFR1.33). */}
            {stored && !archived && !submission && (
              <Collapsible
                name="sources"
                title={text('section.sources')}
                summary={links ? text('section.sourcesSummary', links) : undefined}
                defaultOpen={false}
                testId="section-sources"
              >
                <AnalysisLinks
                  articleId={stored.id}
                  isAnalysis={stored.analysis !== undefined}
                  originId={stored.draft?.analysis.id}
                  onLinked={() => void refreshSources()}
                  onLoaded={showLinks}
                />
              </Collapsible>
            )}
            {linkable && (
              <Collapsible
                name="translation"
                title={text('section.translation')}
                summary={translationSummary}
                defaultOpen={false}
                testId="section-translation"
              >
                <TranslationLink articleId={id} loaded={translation} locked={archived} />
              </Collapsible>
            )}
            {isStored && (
              <Collapsible
                name="corrections"
                title={text('section.corrections')}
                summary={
                  corrections.data
                    ? text('section.correctionsSummary', {
                        open: corrections.data.reports.filter(({ open }) => open).length,
                        published: shownCorrections.length,
                      })
                    : undefined
                }
                defaultOpen={false}
                testId="section-corrections"
              >
                <CorrectionsSection
                  article={stored}
                  hasUnsaved={hasUnsaved}
                  link={link}
                  loaded={corrections}
                  onWriting={setWritingCorrection}
                />
              </Collapsible>
            )}
            {/* Loaded again when the article is linked to another version: the setting covers both. */}
            {isStored && !archived && <ClapsSection key={link?.other.id} articleId={id} />}
            {stored && (
              <Collapsible
                name="history"
                title={text('section.history')}
                summary={text('section.historySummary', { time: moment(stored.savedAt) })}
                testId="section-history"
              >
                <div
                  className="flex flex-col gap-1 text-meta font-medium text-text-muted"
                  data-testid="article-record"
                >
                  <span>
                    {text('edit.created', {
                      time: moment(stored.createdAt),
                      name: person(stored.createdBy),
                    })}{' '}
                    {stored.draft && <AiLabel testId="article-ai" />}
                  </span>
                  <span>
                    {text('edit.lastSaved', {
                      time: moment(stored.savedAt),
                      name: person(stored.savedBy),
                    })}
                  </span>
                  {stored.releasedAt && (
                    <span>
                      {text('edit.released', {
                        time: moment(stored.releasedAt),
                        name: person(stored.releasedBy),
                      })}
                    </span>
                  )}
                </div>
                <Button
                  onClick={() => setComparing(true)}
                  testId="versions-open"
                  className="mt-3.5"
                >
                  {text('versions.open')}
                </Button>
                {comparing && (
                  <VersionsDialog
                    article={stored}
                    content={content}
                    hasUnsaved={hasUnsaved}
                    busy={busy}
                    // An empty list has not arrived yet, so it does not say that anybody is gone.
                    contributors={
                      contributorsFailed || contributors.length === 0 ? null : contributors
                    }
                    onRestore={restoreVersion}
                    onClose={() => setComparing(false)}
                  />
                )}
              </Collapsible>
            )}
            {/* Apart from the ordinary actions, at the bottom (US-0613 FR3.6). */}
            {stored && archived && (
              <ArchivedPanel
                article={stored}
                onRestored={show}
                onConflict={refused}
                onDeleted={deleted}
              />
            )}
            {/* A contributor's text that has been public need not be archived first (leaving BR4.1). */}
            {stored && !archived && submission?.canDelete && (
              <section
                aria-label={text('delete.button')}
                className="flex flex-col gap-3 border-2 border-dashed border-status-note p-4.5"
                data-testid="delete-section"
              >
                <DeleteForGood
                  article={toDelete(stored)}
                  disabled={busy}
                  onDeleted={deleted}
                  onConflict={(answer) => refused(answer, false)}
                  onWorking={setPublishing}
                />
              </section>
            )}
            {/* A text that waits is returned or declined instead (after BR3.5). */}
            {stored && !archived && !isWaiting && (
              <ArchiveSection
                article={stored}
                hasUnsaved={hasUnsaved}
                busy={busy}
                save={save}
                onChanged={show}
                onConflict={refused}
                onWorking={setPublishing}
              />
            )}
          </div>
        </div>
      </div>
    </>
  );
}
