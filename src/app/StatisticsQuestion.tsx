import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n/language';
import {
  type StatisticsAnswer,
  type StatisticsChoice,
  saveStatisticsChoice,
} from '../lib/statisticsChoice';
import { PRIVACY_PATH } from './navigation';

/** So that a screen reader has begun with the page, and the change is noticed as one. */
const ANNOUNCE_AFTER_MS = 1000;

export interface StatisticsQuestionProps {
  choice: StatisticsChoice | undefined;
  /**
   * That the visitor pressed the link in the footer, a new object each time, and the choice then. When the
   * choice changes, also in another tab, the question has been answered.
   */
  opened: { choice: StatisticsChoice | undefined } | undefined;
  /** Moves focus away, before the button that has it is gone. */
  onClose: () => void;
}

/**
 * The question whether the visit may be counted (US-1014 FR1): a strip at the bottom of the window, which stops
 * nobody from reading. No and yes look the same. It comes early in the page's order, so that keyboard users do
 * not have to pass the whole page, and is shown last, so that it moves nothing and hides nothing at the end.
 */
export function StatisticsQuestion({ choice, opened, onClose }: StatisticsQuestionProps) {
  const { t, formatDate } = useLanguage();
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [isAnnounced, setIsAnnounced] = useState(false);
  const [hasAnswered, setHasAnswered] = useState(false);

  const isReopened = choice !== undefined && opened?.choice === choice;
  const isShown = choice === undefined || isReopened;

  useEffect(() => {
    if (choice) return;
    const timer = window.setTimeout(() => setIsAnnounced(true), ANNOUNCE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [choice]);

  // Only when the visitor asked for it: the first time, nobody loses their place (NFR3).
  useEffect(() => {
    if (opened) headingRef.current?.focus({ preventScroll: true });
  }, [opened]);

  const answer = (next: StatisticsAnswer) => {
    onClose();
    saveStatisticsChoice(next);
    setHasAnswered(true);
  };

  let status = '';
  if (!choice) status = isAnnounced ? t('statistics.question') : '';
  else if (hasAnswered && !isShown) {
    status = t(choice.answer === 'yes' ? 'statistics.counted' : 'statistics.notCounted');
  }

  return (
    <>
      {/* Always present, so that screen readers announce a change. */}
      <p role="status" className="sr-only" data-testid="statistics-status">
        {status}
      </p>
      {isShown && (
        <section
          aria-labelledby={headingId}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && isReopened) onClose();
          }}
          className="statistics-question sticky bottom-0 z-40 order-last border-t-4 border-ink bg-paper text-ink"
          data-testid="statistics-question"
        >
          {/* At most half the window: then the text scrolls, and the buttons stay in view. */}
          <div className="mx-auto flex max-h-[calc(50dvh-4px)] max-w-page flex-col gap-3.5 p-4 md:flex-row md:items-center md:gap-10 md:px-8 md:py-5">
            <div
              className="min-h-0 overflow-y-auto md:flex-1 md:self-stretch"
              data-testid="statistics-text"
            >
              <h2
                id={headingId}
                ref={headingRef}
                tabIndex={-1}
                className="m-0 text-xl font-black focus:outline-none"
              >
                {t('statistics.question')}
              </h2>
              <p className="m-0 mt-1.5 text-base font-medium">
                {choice && (
                  <>
                    <b className="font-extrabold">
                      {t(choice.answer === 'yes' ? 'statistics.saidYes' : 'statistics.saidNo', {
                        date: formatDate(choice.date),
                      })}
                    </b>{' '}
                  </>
                )}
                {t(choice?.answer === 'yes' ? 'statistics.change' : 'statistics.text')}{' '}
                <Link
                  to={PRIVACY_PATH}
                  className="font-extrabold underline decoration-accent decoration-2 underline-offset-3"
                  data-testid="statistics-privacy-link"
                >
                  {t('statistics.more')}
                </Link>
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              {(['no', 'yes'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={choice && choice.answer === option}
                  onClick={() => answer(option)}
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 border-2 border-ink bg-paper px-4.5 text-base font-bold text-ink decoration-accent decoration-3 underline-offset-4 hover:underline md:w-30 md:flex-none"
                  data-testid={`statistics-${option}`}
                >
                  {choice?.answer === option && <span aria-hidden="true">✓</span>}
                  {t(`statistics.${option}`)}
                </button>
              ))}
              {isReopened && (
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-11 bg-transparent px-1 text-base font-extrabold underline decoration-accent decoration-2 underline-offset-3"
                  data-testid="statistics-close"
                >
                  {t('statistics.close')}
                </button>
              )}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
