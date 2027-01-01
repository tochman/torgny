import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useT } from '../i18n/language';
import { listPastSubmissions } from '../resources/accessResource';
import type { PastSubmission, Waiting } from './contributorModel';
import { type PlaceState, submissionPath, submittedChangePath } from './paths';
import { RecordsDialog } from './Records';
import { useSession } from './sessionContext';
import { useTexts } from './texts';
import { AttentionLabel, Button, ListPage, LoadError, Loading, Message } from './ui';
import { type Loaded, useLoaded } from './useLoaded';

const firstPast = () => listPastSubmissions();

/**
 * The texts that have left the list without being published, 20 at a time (decisions BR3.3). Only shown when there
 * are any. It is loaded when the first list has come, and never holds that one up (decisions NFR7.32).
 */
function PastSubmissions() {
  const { text, moment } = useTexts();
  const { run } = useSession();
  const { data, error, reload, replace } = useLoaded(firstPast);
  const [working, setWorking] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);
  const [open, setOpen] = useState<PastSubmission | null>(null);
  const last = data?.texts.at(-1);

  const showMore = async () => {
    if (!data || working) return;
    setWorking(true);
    setMoreFailed(false);
    const next = await run(listPastSubmissions(last));
    setWorking(false);
    if (!next.ok) return setMoreFailed(true);
    replace({ more: next.data.more, texts: [...data.texts, ...next.data.texts] });
  };

  if (data?.texts.length === 0) return null;
  return (
    <section aria-labelledby="past-title" className="mt-4 flex flex-col gap-4">
      <h2 id="past-title" className="m-0 text-3xl font-black">
        {text('inbox.pastTitle')}
      </h2>
      {error && <LoadError title="inbox.pastFailed" error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && (
        <ul className="m-0 list-none border border-border bg-paper px-4 py-0">
          {data.texts.map((past) => (
            <li
              key={past.recordId}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-border-soft py-4 last:border-b-0"
              data-testid="past-row"
            >
              <span className="flex min-w-0 flex-col gap-1">
                <strong className="text-xl font-black wrap-anywhere">{past.headline}</strong>
                <span className="text-meta font-medium break-words text-text-muted">
                  {past.contributorName} ·{' '}
                  {text(`write.last.${past.kind}`, { time: moment(past.at) })}
                </span>
              </span>
              <Button
                onClick={() => setOpen(past)}
                aria-label={text('records.showNamed', { headline: past.headline })}
                testId="past-records"
              >
                {text('records.show')}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {moreFailed && (
        <Message kind="error" testId="past-more-failed">
          {text('inbox.pastFailed')}
        </Message>
      )}
      {data?.more && (
        <Button
          aria-disabled={working}
          onClick={() => void showMore()}
          testId="past-more"
          className="self-start"
        >
          {text(working ? 'tool.loading' : 'inbox.more')}
        </Button>
      )}
      {open && (
        <RecordsDialog id={open.id} headline={open.headline} onClose={() => setOpen(null)} />
      )}
    </section>
  );
}

const DECIDED = {
  return: 'inbox.returned',
  decline: 'inbox.declined',
  change_published: 'review.published',
  change_returned: 'review.returned',
} as const;

/** The submitted texts, and changes to published ones, that wait for a decision, the oldest first (US4.1). The menu shows their number. */
export function InboxPage({ waiting }: { waiting: Loaded<Waiting> }) {
  const t = useT();
  const { text, moment } = useTexts();
  const { data, error, reload } = waiting;
  // One list, whatever they are: the one that has waited longest comes first (US-0211 FR3.1).
  const rows = data && [
    ...data.texts.map((row) => ({ ...row, isChange: false })),
    ...(data.changes ?? []).map((row) => ({ ...row, isChange: true, profileMissing: false })),
  ];
  rows?.sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt));
  // Set by the text's page after a decision, which has taken the editor here.
  const decided = (useLocation().state as PlaceState | null)?.decided;
  const message = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (decided) message.current?.focus();
  }, [decided]);
  return (
    <ListPage
      title={text('inbox.title')}
      count={
        data &&
        data.count > 0 && (
          <p className="m-0 text-base font-medium" data-testid="inbox-count">
            {text(data.count === 1 ? 'inbox.countOne' : 'inbox.countMany', { count: data.count })}
          </p>
        )
      }
      intro={
        <p className="m-0 max-w-200 text-base font-medium" data-testid="inbox-mail-limit">
          {text('inbox.mailLimit')}
        </p>
      }
    >
      {decided && (
        <div ref={message} tabIndex={-1} className="focus:outline-none">
          <Message kind="info" testId="inbox-decided">
            {text(DECIDED[decided.kind], { name: decided.name })}
          </Message>
        </div>
      )}
      {error && <LoadError title="inbox.failed" error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {rows?.length === 0 && (
        <p className="m-0 text-md font-medium" data-testid="inbox-empty">
          {text('inbox.empty')}
        </p>
      )}
      {rows && rows.length > 0 && (
        <ul className="m-0 list-none border border-border bg-paper px-4 py-0">
          {rows.map(
            ({
              id,
              contributorName,
              headline,
              language,
              submittedAt,
              submittedBefore,
              profileMissing,
              isChange,
            }) => (
              <li
                key={`${isChange ? 'change' : 'text'}-${id}`}
                className="flex flex-col gap-1 border-b border-border-soft py-4 last:border-b-0"
                data-testid="inbox-row"
              >
                <Link
                  to={isChange ? submittedChangePath(id) : submissionPath(id)}
                  lang={language}
                  className="self-start text-xl font-black wrap-anywhere"
                  data-testid="inbox-row-link"
                >
                  {headline}
                </Link>
                <span className="text-meta font-medium break-words text-text-muted">
                  {[
                    contributorName,
                    t(`language.${language}`),
                    text('write.submittedAt', { time: moment(submittedAt) }),
                  ].join(' · ')}
                </span>
                {(isChange || submittedBefore || profileMissing) && (
                  <span className="flex flex-wrap gap-2">
                    {isChange && (
                      <AttentionLabel testId="inbox-change">{text('change.label')}</AttentionLabel>
                    )}
                    {submittedBefore && (
                      <AttentionLabel testId="inbox-again">{text('inbox.again')}</AttentionLabel>
                    )}
                    {profileMissing && (
                      <AttentionLabel testId="inbox-no-profile">
                        {text('inbox.noProfile')}
                      </AttentionLabel>
                    )}
                  </span>
                )}
              </li>
            ),
          )}
        </ul>
      )}
      {(data || error) && <PastSubmissions />}
    </ListPage>
  );
}
