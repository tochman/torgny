import { type SyntheticEvent, useCallback, useState } from 'react';
import { useLanguage, useT } from '../i18n/language';
import { LANGUAGES } from '../domain/article';
import type { MessageKey } from '../i18n/dictionaries';
import { FILM_SECONDS, GUIDE_MB, GUIDE_URL } from './guideFiles';

const GUIDE_LINK_CLASS =
  'self-start text-lg font-extrabold underline decoration-accent decoration-3 underline-offset-4';

/** Only one film at a time. */
function pauseOthers({ currentTarget }: SyntheticEvent<HTMLVideoElement>) {
  for (const film of document.querySelectorAll<HTMLVideoElement>('[data-film]')) {
    if (film !== currentTarget) film.pause();
  }
}

/** One film in the browser's own player. Nothing of it is loaded before play (FR3.5). */
function Film({ number, seconds }: { number: number; seconds: number }) {
  const t = useT();
  const { language } = useLanguage();
  const [failure, setFailure] = useState<{ hadFocus: boolean } | null>(null);
  const focusOnce = useCallback(
    (link: HTMLAnchorElement | null) => {
      if (failure?.hadFocus) link?.focus();
    },
    [failure],
  );
  const title = t(`guide.film${number}` as MessageKey);
  const file = `/guide/film-${number}`;
  return (
    <li className="flex min-w-0 flex-col">
      {failure ? (
        <div
          role="alert"
          className="flex aspect-video flex-col justify-center gap-2 border border-ink bg-surface-muted p-4"
          data-testid={`film-${number}-failed`}
        >
          <p className="m-0 text-base font-medium">{t('guide.failed')}</p>
          <a
            href={GUIDE_URL}
            hrefLang="sv"
            // The player that had the keyboard is gone.
            ref={focusOnce}
            className="self-start text-base font-extrabold underline decoration-accent decoration-3 underline-offset-4"
            data-testid={`film-${number}-guide`}
          >
            {t('guide.open', { size: GUIDE_MB })}
          </a>
        </div>
      ) : (
        <video
          // The address is on the element itself: an address in <source> gives no error here.
          src={`${file}.mp4`}
          poster={`${file}.webp`}
          preload="none"
          controls
          playsInline
          aria-label={t('guide.filmName', { number, title })}
          className="aspect-video w-full border border-ink bg-ink"
          onPlay={pauseOthers}
          onError={({ currentTarget }) =>
            setFailure({ hadFocus: currentTarget === document.activeElement })
          }
          data-film
          data-testid={`film-${number}`}
        >
          {LANGUAGES.map((value) => (
            <track
              key={value}
              kind="subtitles"
              src={`${file}.${value}.vtt`}
              srcLang={value}
              label={value === 'sv' ? 'Svenska' : 'English'}
              default={value === language}
            />
          ))}
        </video>
      )}
      <h3 className="m-0 mt-2.5 text-lg font-extrabold">
        {number}. {title}
      </h3>
      <span className="text-meta font-semibold text-text-meta">
        {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
      </span>
    </li>
  );
}

/** The four films and the guidebook for contributors (US-0214). Their files are made in docs/guide/. */
export function GuideFilms() {
  const t = useT();
  const { language } = useLanguage();
  return (
    <section aria-labelledby="guide-title" className="flex flex-col gap-3.5" data-testid="guide">
      <h2 id="guide-title" className="m-0 text-4xl font-black tracking-tight md:text-subhead">
        {t('guide.title')}
      </h2>
      <p className="m-0 max-w-160 text-lg font-medium">{t('guide.about')}</p>
      <ol className="m-0 my-2.5 grid list-none gap-5 p-0 sm:grid-cols-2 min-[64rem]:grid-cols-4">
        {FILM_SECONDS.map((seconds, index) => (
          // A browser chooses the subtitles when the player is made, so another language needs a new one.
          <Film key={`${language}-${index}`} number={index + 1} seconds={seconds} />
        ))}
      </ol>
      <a href={GUIDE_URL} hrefLang="sv" className={GUIDE_LINK_CLASS} data-testid="guide-link">
        {t('guide.open', { size: GUIDE_MB })}
      </a>
      <p className="m-0 max-w-160 text-meta font-medium text-text-meta">{t('guide.note')}</p>
    </section>
  );
}
