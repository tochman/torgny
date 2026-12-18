import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
  type EditorialError,
  deleteArticle,
  getEditorialArticle,
  listEditorialArticles,
  listEditorialContributors,
  restoreArticle,
  saveArticle,
} from '../resources/editorialResource';
import { AnalysisLinks } from './AnalysisLinks';
import { DetailFields, ReceivedText, TextFields, type ArticleFieldsProps } from './ArticleFields';
import { AiLabel } from './AnalysisParts';
import { ArticlePreview } from './ArticlePreview';
import { ConfirmDialog, ReasonField } from './Dialog';
import { DraftPanel } from './DraftPanel';
import {
  type ArticleContent,
  type ArticleListItem,
  type Conflict,
  EMPTY_CONTENT,
  type EditorialArticle,
  type EditorialContributor,
  type Problem,
  sameContent,
} from './model';
import { LIST_PATH, type PlaceState, articlePath } from './paths';
import { PublishPanel } from './PublishPanel';
import { useSession } from './sessionContext';
import { proposeSlug } from './slug';
import { type TextKey, useTexts } from './texts';
import { Button, LoadError, Loading, Message, PageTitle, ProblemList } from './ui';
import { useUnsavedWarning } from './unsaved';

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
      className="flex flex-col gap-4 border-2 border-ink p-4.5"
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

  const [contributors, setContributors] = useState<EditorialContributor[]>([]);
  const [contributorsFailed, setContributorsFailed] = useState(false);
  const [articles, setArticles] = useState<ArticleListItem[]>([]);

  const hasUnsaved = !sameContent(content, stored?.content ?? EMPTY_CONTENT);
  useUnsavedWarning(hasUnsaved);

  const show = useCallback((article: EditorialArticle) => {
    setStored(article);
    setContent(article.content);
    setSlugProposed(!article.slugLocked && isProposed(article.content));
    setProblems([]);
    setConflict(null);
    setFailure(null);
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
      setArticles(result.data.filter((item) => item.id !== id && item.state !== 'draft'));
    });
  }, [isOpposing, id, run]);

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
    setProblems([]);
    setSaving(true);
    const sent = content;
    const result = await run(
      saveArticle({ id, revision: stored?.revision ?? null, content: sent, slugProposed }),
    );
    setSaving(false);
    if (!result.ok) {
      setFailure('edit.saveFailed');
      return null;
    }
    switch (result.data.outcome) {
      case 'saved': {
        const { article } = result.data;
        accept(article, sent);
        setConflict(null);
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
        <Link to={LIST_PATH} className="self-start text-base font-bold" data-testid="to-list">
          {text('tool.back')}
        </Link>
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

  return (
    <>
      {previewing && (
        <ArticlePreview
          content={content}
          contributors={contributors}
          articles={articles}
          publishedAt={stored?.publishedAt}
          provenance={stored?.provenance}
          onBack={() => {
            flushSync(() => setPreviewing(false));
            previewButton.current?.focus();
          }}
        />
      )}
      {/* Stays on the page during the preview, so that the text can still be undone afterwards. */}
      <div hidden={previewing} className={previewing ? '' : 'flex flex-col gap-6'}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
          <PageTitle>{text(stored ? 'edit.title' : 'edit.newTitle')}</PageTitle>
          <div className="ml-auto flex flex-wrap items-center gap-2.5">
            <span
              role="status"
              className={`px-2.5 py-1 text-base font-extrabold ${hasUnsaved ? 'bg-accent text-ink' : 'bg-surface-muted text-ink'}`}
              data-testid="save-state"
            >
              {text(saveState)}
            </span>
            <Button ref={previewButton} onClick={() => setPreviewing(true)} testId="preview">
              {text('edit.preview')}
            </Button>
            {/* Not disabled while saving: that would take the keyboard's place on the page. */}
            {!archived && (
              <Button
                look="primary"
                aria-disabled={busy}
                onClick={() => {
                  if (!busy) void save();
                }}
                testId="save"
              >
                {text(saving ? 'edit.saving' : 'edit.save')}
              </Button>
            )}
          </div>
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
          <div className="flex min-w-0 flex-col gap-7">
            {stored && archived ? (
              <ArchivedPanel
                article={stored}
                onRestored={show}
                onConflict={setConflict}
                onDeleted={(imagesLeft) => {
                  const state: PlaceState = { deleted: imagesLeft ? 'images_left' : 'done' };
                  void navigate(LIST_PATH, { state });
                }}
              />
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
              />
            )}
            <fieldset disabled={archived} className="contents">
              {stored?.draft && (
                <DraftPanel
                  articleId={stored.id}
                  draft={stored.draft}
                  language={content.language || undefined}
                  onReviewed={showSources}
                  onReload={() => void refreshSources()}
                />
              )}
              <DetailFields {...fields} />
              {stored && !archived && (
                <AnalysisLinks
                  articleId={stored.id}
                  isAnalysis={stored.analysis !== undefined}
                  originId={stored.draft?.analysis.id}
                  onLinked={() => void refreshSources()}
                />
              )}
            </fieldset>
            {stored && (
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
            )}
          </div>
        </div>
      </div>
    </>
  );
}
