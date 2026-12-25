import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
  type EditorialError,
  deleteArticle,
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
import { CorrectionsSection } from './CorrectionsSection';
import { ConfirmDialog, ReasonField } from './Dialog';
import { DraftPanel } from './DraftPanel';
import {
  type ArticleContent,
  type ArticleDates,
  type ArticleListItem,
  type Conflict,
  EMPTY_CONTENT,
  type EditorialArticle,
  type EditorialContributor,
  type Problem,
  type TranslationOverview,
  choosablePairs,
  sameContent,
} from './model';
import { LIST_PATH, type PlaceState, articlePath, lastListSearch } from './paths';
import { PublishPanel } from './PublishPanel';
import { useSession } from './sessionContext';
import { proposeSlug } from './slug';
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
import { VersionsDialog } from './VersionsDialog';

const slugFor = (headline: string) => proposeSlug(headline, 'artikel');

/** Whether an address looks like the one proposed from the headline, perhaps with a number added. */
function isProposed({ slug, headline }: ArticleContent): boolean {
  const proposed = slugFor(headline);
  return (
    slug === proposed ||
    (slug.startsWith(`${proposed}-`) && /^\d+$/.test(slug.slice(proposed.length + 1)))
  );
}

function ConflictNotice({
  conflict,
  content,
  onLoad,
}: {
  conflict: Conflict;
  content: ArticleContent;
  onLoad: () => void;
}) {
  const { text, moment } = useTexts();
  const [copied, setCopied] = useState<boolean | null>(null);

  const copy = async () => {
    const parts = [content.headline, content.standfirst, content.body];
    try {
      await navigator.clipboard.writeText(parts.filter(Boolean).join('\n\n'));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Message kind="error" testId="conflict">
      <p className="m-0 mb-1.5 text-lg font-black">{text('conflict.title')}</p>
      <p className="m-0 mb-3">
        {text('conflict.text', {
          name: conflict.changedBy ?? text('conflict.somebody'),
          time: moment(conflict.changedAt),
        })}
      </p>
      <div className="flex flex-wrap gap-2.5">
        <Button onClick={() => void copy()} testId="conflict-copy">
          {text('conflict.copy')}
        </Button>
        <Button
          onClick={() => window.confirm(text('conflict.confirm')) && onLoad()}
          testId="conflict-load"
        >
          {text('conflict.load')}
        </Button>
      </div>
      {copied !== null && (
        <p className="m-0 mt-3" data-testid="conflict-copied">
          {text(copied ? 'conflict.copied' : 'conflict.copyFailed')}
        </p>
      )}
    </Message>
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
  onConflict: (conflict: Conflict) => void;
  onDeleted: (imagesLeft: boolean) => void;
}) {
  const { text } = useTexts();
  const { run } = useSession();
  const [ask, setAsk] = useState<'restore' | 'delete' | null>(null);
  const [reason, setReason] = useState('');
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<TextKey | null>(null);

  const open = (what: 'restore' | 'delete') => {
    setReason('');
    setMessage(null);
    setAsk(what);
  };

  const restore = async () => {
    const result = await run(restoreArticle(article.id, article.revision, reason.trim()));
    if (!result.ok) return setMessage('removal.failed');
    switch (result.data.outcome) {
      case 'done':
        return onRestored(result.data.article);
      case 'conflict':
        return onConflict(result.data);
      case 'not_archived':
        return setMessage('restore.notArchived');
      default:
        return setMessage('removal.failed');
    }
  };

  const remove = async () => {
    const result = await run(deleteArticle(article.id, article.revision, reason.trim()));
    if (!result.ok) return setMessage('removal.failed');
    switch (result.data.outcome) {
      case 'done':
        return onDeleted(result.data.imagesLeft);
      case 'conflict':
        return onConflict(result.data);
      case 'not_allowed':
        return setMessage('delete.notAllowed');
      case 'not_archived':
        return setMessage('delete.notArchived');
      case 'not_found':
        return setMessage('removal.failed');
    }
  };

  const act = async () => {
    const what = ask;
    setAsk(null);
    setWorking(true);
    await (what === 'delete' ? remove() : restore());
    setWorking(false);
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
          disabled={working}
          onClick={() => open('restore')}
          testId="article-restore"
        >
          {text('restore.button')}
        </Button>
        {article.mayDelete && (
          <Button disabled={working} onClick={() => open('delete')} testId="article-delete">
            {text('delete.button')}
          </Button>
        )}
      </div>
      {working && (
        <Message kind="info" testId="archived-working">
          {text('publish.working')}
        </Message>
      )}
      {message && (
        <Message kind="error" testId="archived-message">
          {text(message)}
        </Message>
      )}
      {ask && (
        <ConfirmDialog
          title={text(ask === 'delete' ? 'delete.title' : 'restore.title')}
          text={
            ask === 'delete'
              ? text('delete.text', { headline: article.content.headline })
              : text('restore.text')
          }
          confirmLabel={text(ask === 'delete' ? 'delete.button' : 'restore.button')}
          onCancel={() => setAsk(null)}
          onConfirm={() => void act()}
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
}

/** Writes, previews and publishes one article (FR3 to FR7). */
export function ArticleEditPage({ id, isNew }: ArticleEditPageProps) {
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

  const [contributors, setContributors] = useState<EditorialContributor[]>([]);
  const [contributorsFailed, setContributorsFailed] = useState(false);
  const [articles, setArticles] = useState<ArticleListItem[]>([]);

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
   * not saved nor an external analysis can have one.
   */
  const linkable = stored !== null && stored.analysis === undefined;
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

  /** The reports about the article and its corrections (corrections FR5.1). A new article has none. */
  const isStored = stored !== null;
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
        setRestored(null);
        if (!stored) {
          const state: PlaceState = { keepPlace: true };
          void navigate(articlePath(id), { replace: true, state });
        }
        return article;
      }
      case 'conflict':
        setConflict(result.data);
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
  const saveRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    saveRef.current = () => {
      if (!busy && hasUnsaved) void save();
    };
  });
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') return;
      event.preventDefault();
      if (!document.querySelector('dialog[open]')) saveRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const previewButton = useRef<HTMLButtonElement>(null);
  const problemsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (problems.length > 0) problemsRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [problems]);

  // Back to the list as the editor left it, search and filters included (US-0613 FR1.4).
  const backLink = (
    <Link
      to={`${LIST_PATH}${lastListSearch.articles}`}
      className="self-start text-base font-bold"
      data-testid="to-list"
    >
      <span aria-hidden="true">←&nbsp;</span>
      {text('tool.back')}
    </Link>
  );

  if (loading) return <Loading />;
  if (loadError) {
    return (
      <div className="flex flex-col gap-4">
        {loadError === 'not_found' ? (
          <Message kind="error" testId="article-not-found">
            {text('edit.notFound')}
          </Message>
        ) : (
          <LoadError title="edit.failed" error={loadError} onRetry={load} />
        )}
        {backLink}
      </div>
    );
  }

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
  };
  // Read-only until it is restored: the database refuses every change anyway (US-0612 FR2.2).
  const archived = stored?.archived === true;
  const person = (name?: string) => name ?? text('edit.unknownPerson');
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
  // A problem may point into a closed section: it opens, so that the problem leads to its field.
  const hasProblems = problems.length > 0;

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
          <PageTitle>{text(stored ? 'edit.title' : 'edit.newTitle')}</PageTitle>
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
          <ProblemList problems={problems} />
          {restored && (
            <div ref={restoredRef} tabIndex={-1}>
              <RestoredNotice restored={restored} hasUnsaved={hasUnsaved} />
            </div>
          )}
        </div>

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
                  onChanged={(article, replaceText) =>
                    replaceText ? show(article) : accept(article, stored?.content ?? content)
                  }
                  onProblems={setProblems}
                  onConflict={setConflict}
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
            {stored && !archived && (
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
            {stored && (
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
                onConflict={setConflict}
                onDeleted={(imagesLeft) => {
                  const state: PlaceState = { deleted: imagesLeft ? 'images_left' : 'done' };
                  void navigate(LIST_PATH, { state });
                }}
              />
            )}
            {stored && !archived && (
              <ArchiveSection
                article={stored}
                hasUnsaved={hasUnsaved}
                busy={busy}
                save={save}
                onChanged={show}
                onConflict={setConflict}
                onWorking={setPublishing}
              />
            )}
          </div>
        </div>
      </div>
    </>
  );
}
