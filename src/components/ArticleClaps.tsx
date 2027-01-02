import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { Article } from '../domain/article';
import { useNearScreen } from '../hooks/useNearScreen';
import { useLanguage } from '../i18n/language';
import {
  MAX_CLAPS,
  forgetClaps,
  readOwnClaps,
  rememberClaps,
  useOwnClaps,
} from '../lib/clapMemory';
import { getClaps, saveClaps, takeBackClaps } from '../resources/clapsResource';

/** Claps are sent when the reader has paused for this long, so one call carries many (FR3.1). */
const PAUSE_MS = 1_000;
/** How long the bubble stays after the last press. */
const BUBBLE_MS = 4_000;

const HAND =
  'M8.6 12.6 5.3 9.3a1.4 1.4 0 0 1 2-2l4.3 4.3M11 11 6.8 6.8a1.4 1.4 0 0 1 2-2l5 5M13.2 9.2 9.9 5.9a1.4 1.4 0 0 1 2-2l5.3 5.3V7.4a1.5 1.5 0 0 1 3 0v6.4a6 6 0 0 1-1.8 4.3l-1 1a6 6 0 0 1-8.5 0l-4.6-4.6a1.4 1.4 0 0 1 2-2l2.3 2.3';
const LINES = 'M17.2 1v2.2M20.7 2.2l-1.3 1.7M3 17.5l-1.8.8M5.2 20.5l-1.2 1.5';

type ClappedArticle = Pick<Article, 'id' | 'headline' | 'language'>;
type Notice = 'max' | 'saveFailed' | 'undoFailed' | 'limit';

/**
 * Claps for the article, at its end (US-0311): an icon and the total, and nothing else until the reader
 * claps (FR2.2). The total is fetched when the reader nears the end. Until then the icon's height is kept
 * free, so that nothing moves when it arrives (NFR2). If it cannot be fetched, or an editor has turned
 * claps off, the article stands on its own (FR3.4, FR4.3).
 */
export function ArticleClaps({ article }: { article: ClappedArticle }) {
  const place = useRef<HTMLDivElement>(null);
  const isNear = useNearScreen(place);
  /** Null when there is nothing to show. */
  const [total, setTotal] = useState<number | null>();

  useEffect(() => {
    if (!isNear) return;
    let active = true;
    void getClaps(article.id).then((found) => {
      if (active) setTotal(found ?? null);
    });
    return () => {
      active = false;
    };
  }, [isNear, article.id]);

  if (total === null) return null;
  return (
    <div ref={place} className="mx-auto max-w-reading px-4 pb-6 md:px-0">
      <div className="min-h-11">
        {total !== undefined && <Claps article={article} fetchedTotal={total} />}
      </div>
    </div>
  );
}

/**
 * The reader's claps for one article, from the press to the server and back.
 *
 * What the browser remembers is changed when the claps are sent, not when the answer comes: then they are
 * remembered also when the reader leaves before it does. If they could not be saved, the number goes back
 * to what is (FR3.3). One call is made at a time, except when the reader leaves. Calls always say how many
 * claps there are in all, so two at once do no harm (FR3.2).
 */
function useClaps(article: string, fetchedTotal: number, onNotice: () => void) {
  const stored = useOwnClaps(article);
  /** The total as the server last gave it, and how many of the reader's own claps it includes. */
  const [server, setServer] = useState(() => ({
    total: fetchedTotal,
    included: readOwnClaps(article)?.claps ?? 0,
  }));
  const [waiting, setWaiting] = useState(0);
  const [isUndoing, setIsUndoing] = useState(false);
  const [notice, setNotice] = useState<Notice>();
  /** What a screen reader hears: once after a series of claps, and at once when something stops them. */
  const [news, setNews] = useState<Notice | 'undone' | { given: number }>();
  /** What the calls need to know right now, whatever has been drawn. */
  const now = useRef({
    waiting: 0,
    isUndoing: false,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
    queue: Promise.resolve(),
    calls: 0,
    /** What the server is known to have. */
    confirmed: { code: '', claps: 0 },
  });

  const wait = (claps: number) => {
    clearTimeout(now.current.timer);
    now.current.waiting = claps;
    setWaiting(claps);
  };
  const tell = useCallback(
    (what: Notice) => {
      setNotice(what);
      setNews(what);
      onNotice();
    },
    [onNotice],
  );

  /** Sends the claps that wait, if there are any. Never rejects. */
  const send = useCallback(async () => {
    const at = now.current;
    const added = at.waiting;
    if (added === 0) return;
    wait(0);
    // While earlier claps are being taken back, new ones get a code of their own.
    const before = at.isUndoing ? undefined : readOwnClaps(article);
    const code = before?.code ?? crypto.randomUUID();
    const claps = Math.min(MAX_CLAPS, (before?.claps ?? 0) + added);
    // Another tab has reached the limit meanwhile.
    if (claps === before?.claps) return;
    if (at.calls === 0 || at.confirmed.code !== code) {
      at.confirmed = { code, claps: before?.claps ?? 0 };
    }
    rememberClaps(article, { code, claps });

    at.calls += 1;
    const answer = await saveClaps(article, code, claps);
    at.calls -= 1;
    const own = readOwnClaps(article);
    if (answer === 'failed' || answer === 'limit') {
      // Not if something else has been sent since then, which says by itself how it went.
      if (own?.code === code && own.claps === claps) {
        rememberClaps(article, {
          code,
          claps: at.confirmed.code === code ? at.confirmed.claps : 0,
        });
      }
      if (!at.isUndoing) tell(answer === 'limit' ? 'limit' : 'saveFailed');
      return;
    }
    if (own?.code !== code) {
      // Another tab took the claps back while these were on their way.
      await takeBackClaps(article, code);
      return;
    }
    if (at.confirmed.code === code && answer.claps > at.confirmed.claps) {
      at.confirmed = { code, claps: answer.claps };
    }
    const given = Math.max(own.claps, answer.claps);
    if (given > own.claps) rememberClaps(article, { code, claps: given });
    if (at.isUndoing) return;
    // An answer to an earlier call may come last.
    setServer((last) =>
      answer.claps < last.included ? last : { total: answer.total, included: answer.claps },
    );
    if (at.waiting === 0) setNews({ given });
  }, [article, tell]);

  // The reader leaves the page, or closes the browser: what waits is sent at once (FR3.1).
  useEffect(() => {
    const at = now.current;
    const leave = () => {
      at.queue = Promise.all([at.queue, send()]).then(() => undefined);
    };
    const hide = () => {
      if (document.visibilityState === 'hidden') leave();
    };
    window.addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('pagehide', leave);
      document.removeEventListener('visibilitychange', hide);
      leave();
    };
  }, [send]);

  const clap = () => {
    const at = now.current;
    setNotice(undefined);
    setNews(undefined);
    const saved = at.isUndoing ? 0 : (readOwnClaps(article)?.claps ?? 0);
    if (saved + at.waiting >= MAX_CLAPS) return tell('max');
    wait(at.waiting + 1);
    at.timer = setTimeout(() => {
      at.queue = at.queue.then(send);
    }, PAUSE_MS);
  };

  /** Takes all claps back. It waits for a call under way, so that none can bring them back (FR1.4). */
  const undo = () => {
    const at = now.current;
    const code = readOwnClaps(article)?.code;
    wait(0);
    setNotice(undefined);
    setNews(code ? undefined : 'undone');
    if (!code) return;
    at.isUndoing = true;
    setIsUndoing(true);
    at.queue = at.queue.then(async () => {
      const answer = await takeBackClaps(article, code);
      // The code goes too, unless newer claps already have another (FR5.6).
      if (answer !== 'failed' && readOwnClaps(article)?.code === code) forgetClaps(article);
      at.isUndoing = false;
      setIsUndoing(false);
      if (answer === 'failed') return tell('undoFailed');
      setServer((last) => ({
        total: answer.total ?? Math.max(0, last.total - last.included),
        included: 0,
      }));
      setNews('undone');
    });
  };

  const own = Math.min(MAX_CLAPS, (isUndoing ? 0 : stored) + waiting);
  return {
    own,
    total: Math.max(own, server.total + own - server.included),
    /** Without those that are not sent, so that it does not change with every press. */
    sent: isUndoing ? 0 : stored,
    notice,
    news,
    clap,
    undo,
  };
}

function Claps({ article, fetchedTotal }: { article: ClappedArticle; fetchedTotal: number }) {
  const { language, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const open = useCallback(() => setIsOpen(true), []);
  const { own, total, sent, notice, news, clap, undo } = useClaps(article.id, fetchedTotal, open);
  const [presses, setPresses] = useState(0);
  const pressedAt = useRef(0);
  const [hasPointer, setHasPointer] = useState(false);
  const [hasKeyboard, setHasKeyboard] = useState(false);
  const icon = useRef<HTMLButtonElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const ownId = useId();

  const isShown = isOpen && (own > 0 || notice !== undefined);
  // It stays while the pointer or the keyboard is there, and a failure stays until the next press.
  const stays = hasPointer || hasKeyboard || (notice !== undefined && notice !== 'max');

  useEffect(() => {
    if (!isOpen || stays) return;
    // A moment at least, so that it does not vanish at the edge of the icon.
    const left = Math.max(300, pressedAt.current + BUBBLE_MS - Date.now());
    const timer = setTimeout(() => setIsOpen(false), left);
    return () => clearTimeout(timer);
  }, [isOpen, stays, presses]);

  useEffect(() => {
    if (!isShown) return;
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // "Ångra" goes away with the bubble: keep the keyboard's place.
      if (bubble.current?.contains(document.activeElement)) icon.current?.focus();
      setIsOpen(false);
    };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [isShown]);

  const press = () => {
    pressedAt.current = Date.now();
    setPresses((count) => count + 1);
    setIsOpen(true);
    clap();
  };
  const takeBack = () => {
    icon.current?.focus();
    undo();
  };

  const count = new Intl.NumberFormat(language).format(total);
  let status = '';
  if (typeof news === 'object') status = t('claps.given', { count: news.given });
  else if (news) status = t(`claps.${news}`);

  return (
    <div className="relative flex items-center gap-2" data-testid="claps">
      <div
        onPointerEnter={({ pointerType }) => {
          // A finger does not point: on a phone the bubble comes with the press.
          if (pointerType === 'touch') return;
          setHasPointer(true);
          setIsOpen(true);
        }}
        onPointerLeave={() => setHasPointer(false)}
        onFocus={({ target }) => {
          if (!target.matches(':focus-visible')) return;
          setHasKeyboard(true);
          setIsOpen(true);
        }}
        onKeyDown={() => setHasKeyboard(true)}
        onBlur={({ currentTarget, relatedTarget }) => {
          if (!currentTarget.contains(relatedTarget)) setHasKeyboard(false);
        }}
      >
        <button
          type="button"
          ref={icon}
          onClick={press}
          aria-describedby={sent > 0 ? ownId : undefined}
          className="-ml-1.5 flex h-11 w-11 cursor-pointer items-center justify-center bg-transparent p-0 text-ink"
          data-testid="claps-button"
        >
          <svg
            // A new one for each press, so that the movement starts again.
            key={presses}
            width="34"
            height="34"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            aria-hidden="true"
            className={`overflow-visible ${presses > 0 ? 'animate-clap' : ''}`}
          >
            {own > 0 && (
              <path d={HAND} stroke="none" className="fill-accent" data-testid="claps-own-mark" />
            )}
            <path d={HAND} />
            <path d={LINES} />
          </svg>
          <span className="sr-only">
            {t('claps.button')}
            <span lang={article.language}>: {article.headline}</span>
          </span>
        </button>
        {isShown && (
          // The space below it belongs to it, so that the pointer can move there from the icon.
          <div
            ref={bubble}
            className="absolute bottom-full -left-1.5 z-10 w-max max-w-full pb-2"
            data-testid="claps-bubble"
          >
            <div className="surface-dark flex flex-wrap items-center gap-x-4 bg-ink px-3.5 text-base font-bold text-paper">
              {/* Said by the button's description and the status below. */}
              <span aria-hidden="true" className="py-2.5" data-testid="claps-bubble-text">
                {notice ? t(`claps.${notice}`) : t('claps.own', { count: own })}
              </span>
              {own > 0 && (
                <button
                  type="button"
                  onClick={takeBack}
                  className="min-h-11 min-w-11 cursor-pointer bg-transparent p-0 font-bold text-paper underline decoration-accent decoration-2 underline-offset-3"
                  data-testid="claps-undo"
                >
                  {t('claps.undo')}
                  <span className="sr-only">. {t('claps.undoLong')}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      {total > 0 && (
        <span className="text-lg font-extrabold" data-testid="claps-total">
          <span aria-hidden="true">{count}</span>
          <span className="sr-only">
            {t(total === 1 ? 'claps.total.one' : 'claps.total.other', { count })}
          </span>
        </span>
      )}
      <span id={ownId} hidden>
        {t('claps.given', { count: sent })}
      </span>
      {/* Always present, so that screen readers announce a change. */}
      <p role="status" className="sr-only" data-testid="claps-status">
        {status}
      </p>
    </div>
  );
}
