import { useEffect, useRef, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useScrollToNewPage } from '../hooks/useScrollToNewPage';
import { useT } from '../i18n/language';
import { countOutboundLink, measurementId, pauseMeasuring, stopWithoutYes } from '../lib/analytics';
import { useStatisticsChoice } from '../lib/statisticsChoice';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import { StatisticsQuestion, type StatisticsQuestionProps } from './StatisticsQuestion';

/** A link that opens with the left or the middle button, or with the keyboard (US-1014 FR3.3). */
function onLinkOpened(event: MouseEvent) {
  if (event.type === 'auxclick' && event.button !== 1) return;
  const link = event.target instanceof Element ? event.target.closest('a') : null;
  if (link) countOutboundLink(link);
}

/** Page shell with semantic landmarks and a skip link (NFR1, FR4). */
export function Layout() {
  const t = useT();
  useScrollToNewPage();
  const mainRef = useRef<HTMLElement>(null);

  // Here, and not in the tool, the visitor is asked and may be measured (US-1014 FR1.4, FR4.3).
  const choice = useStatisticsChoice();
  const isYes = choice?.answer === 'yes';
  const [opened, setOpened] = useState<StatisticsQuestionProps['opened']>();
  const statisticsButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    stopWithoutYes();
    if (!isYes) return;
    document.addEventListener('click', onLinkOpened);
    document.addEventListener('auxclick', onLinkOpened);
    return () => {
      document.removeEventListener('click', onLinkOpened);
      document.removeEventListener('auxclick', onLinkOpened);
    };
  }, [isYes]);
  useEffect(() => pauseMeasuring, []);

  const closeQuestion = () => {
    if (opened) statisticsButtonRef.current?.focus();
    else mainRef.current?.focus({ preventScroll: true });
    setOpened(undefined);
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <a className="skip-link" href="#main" data-testid="skip-link">
        {t('skipLink')}
      </a>
      {measurementId() && (
        <StatisticsQuestion choice={choice} opened={opened} onClose={closeQuestion} />
      )}
      <SiteHeader />
      {/* At least one screen tall, so the footer never sits in view while content loads and then jumps (NFR3, CLS). */}
      <main ref={mainRef} id="main" className="min-h-dvh grow focus:outline-none" tabIndex={-1}>
        <Outlet />
      </main>
      <SiteFooter
        statisticsButtonRef={statisticsButtonRef}
        onOpenStatistics={measurementId() ? () => setOpened({ choice }) : undefined}
      />
    </div>
  );
}
