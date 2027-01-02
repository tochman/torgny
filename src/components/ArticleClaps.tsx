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

/**
 * Two hands that clap, drawn for Torgny in a square of 512: the lines, the palm and fingers of the hand in
 * front, and the marks beside them.
 */
const HANDS =
  'M62 212l9 16-9 4-7 4-6 6-4 6-3 8-2 8 1 9 2 8 91 145 18 23 20 20 22 15 24 10 10 2 15 3 20-1 15-2 11-4 9-3 15-8 19-14 13-13 7-8 12-18 7-15 3-10 4-19 2-27 8-17 5-19 3-18 1-19-1-20-3-20-9-41-23-80-5-10-7-7-9-6-9-3-10 0-10 2-9 4-8 7-5 8-4 10-1 0-38-59-6-7-8-5-13-4-7 0-7 1-12 6-9 10-9-5-10-3-9-1-10 2-9 5-8 7-5 9-3 11-11 1-10 4-8 6-6 9-4 9-1 11 2 10 5 11-10 4-7 4-6 6-4 8-3 8-1 9 1 9zM318 170l-2-2-8-27 0-8 2-6 4-4 6-3 7 0 4 2 4 2 2 3 2 5 27 97 7 37 0 5-2 2-3 0-2-2-21-74-3-7-4-7-6-5-6-4zM65 272l-1-5 0-5 2-4 4-4 4-2 5-1 5 1 4 3 3 3 58 94 6 4 6 0 5-3 3-4 1-4-1-4-80-129-1-4 0-5 1-4 2-4 5-3 6-1 6 1 5 4 80 128 4 3 5 2 5-2 5-4 2-5 0-5-85-135-1-5 0-4 1-4 2-4 5-3 7-2 6 2 4 4 84 134 4 3 4 2 5-1 6-4 3-5-1-6-72-115-2-8 3-7 5-5 6-2 7 2 5 4 79 126 3 3 4 2 5 0 4-3 3-4 1-4-18-61 0-8 3-7 6-4 7-2 8 2 5 4 3 6 24 87 8 38 2 27-2 25-3 16-9 21-9 14-11 12-7 6-15 11-21 10-20 4-15 0-20-3-19-9-13-8-12-10-12-12-11-13-10-15zM270 195l-3 2-3-2-61-98-2-5 1-6 3-5 4-3 5-2 5 1 4 1 4 4 57 91 0 3-9 9zM171 138l-3 1-2-2-21-34-1-6 2-5 4-4 5-3 8 0 6 4 22 33-1 4-11 5zM121 139l-9 8-2-1-4-6-2-6 1-6 3-4 4-4 6-1 5 0 7 5 4 6 0 2-2 2z';
const FRONT_HAND =
  'M63 273l83 133 11 15 11 14 11 12 13 10 13 8 20 9 20 3 15 0 21-5 21-10 16-11 7-6 10-12 10-14 9-21 3-17 2-25-2-27-8-38-24-88-4-6-6-5-8-2-8 2-6 5-4 8 0 8 18 60-1 4-2 4-3 1-4 1-3-2-3-2-80-127-6-4-7-2-7 3-6 5-2 4-1 4 2 9 72 115 1 4-2 4-5 4-5 1-3-2-3-2-84-135-5-4-7-2-8 2-5 4-3 4-1 5 0 5 2 5 84 135 0 4-1 4-5 3-4 2-4-1-3-3-80-128-6-5-7-1-6 1-6 4-3 4-1 5 0 5 1 5 80 128 1 4-1 4-2 2-5 3-5 0-4-3-59-94-3-4-5-2-5-2-6 1-5 3-4 4-2 5 0 6z';
const MARKS = 'M344 20v34M422 42l-20 30M482 106l-34 14';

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
            width="40"
            height="40"
            viewBox="0 0 512 512"
            fill="currentColor"
            aria-hidden="true"
            className={`overflow-visible ${presses > 0 ? 'animate-clap' : ''}`}
          >
            {own > 0 && (
              <path d={FRONT_HAND} className="fill-accent" data-testid="claps-own-mark" />
            )}
            <path d={HANDS} fillRule="evenodd" />
            <path d={MARKS} stroke="currentColor" strokeWidth="24" strokeLinecap="round" />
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
