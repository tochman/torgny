import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../i18n/language';
import {
  addReport,
  decideReport,
  publishCorrection,
  withdrawCorrection,
} from '../resources/editorialResource';
import {
  type ArticleCorrection,
  type ArticleReport,
  type CorrectionsOverview,
  REPORT_OUTCOMES,
} from './correctionsModel';
import { ConfirmDialog } from './Dialog';
import { fieldId } from './fieldProblems';
import type { EditorialArticle, TranslationLink } from './model';
import { useSession } from './sessionContext';
import { toSwedishTime } from './stockholmTime';
import { type TextKey, useTexts } from './texts';
import {
  AttentionLabel,
  Button,
  Field,
  LoadError,
  Loading,
  Message,
  inputClass,
  textareaClass,
} from './ui';
import type { Loaded } from './useLoaded';

/** As in the database. */
const MAX_LENGTH = 2000;
const WRITTEN_CLASS = 'm-0 text-base font-medium whitespace-pre-wrap break-words';

/** One report: whether it is open, what it says, and every time it was closed or opened again. */
export function ReportFacts({ report }: { report: ArticleReport }) {
  const { text, moment } = useTexts();
  const { formatDate } = useLanguage();
  const [latest] = report.decisions;
  return (
    <>
      <AttentionLabel testId="report-state">
        {report.open || !latest
          ? text('reports.open')
          : text('reports.closed', { outcome: text(`reports.outcome.${latest.outcome}`) })}
      </AttentionLabel>
      <p className={WRITTEN_CLASS}>{report.summary}</p>
      <p className="m-0 text-meta font-medium text-text-muted">
        {text('reports.received', {
          day: formatDate(report.receivedOn),
          time: moment(report.createdAt),
          name: report.createdBy,
        })}
      </p>
      {report.decisions.length > 0 && (
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {report.decisions.map((decision, index) => (
            <li
              key={index}
              className="border-l-4 border-border pl-3 text-base font-medium break-words"
              data-testid="report-decision"
            >
              <strong className="font-extrabold">
                {text(`reports.outcome.${decision.outcome}`)}
              </strong>{' '}
              <span className="text-meta">
                {text('decision.by', { name: decision.actor, time: moment(decision.at) })}
              </span>
              {decision.note && <p className={WRITTEN_CLASS}>{decision.note}</p>}
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

/** One correction as readers see it, and who published it or took it away. */
export function CorrectionFacts({
  correction: { whatChanged, why, publishedAt, publishedBy, withdrawn },
  report,
}: {
  correction: ArticleCorrection;
  /** The report that led to it, if any. */
  report?: ArticleReport;
}) {
  const { text, moment } = useTexts();
  return (
    <>
      <p className={WRITTEN_CLASS}>
        <strong className="block text-meta font-extrabold">{text('corrections.what')}</strong>
        {whatChanged}
      </p>
      <p className={WRITTEN_CLASS}>
        <strong className="block text-meta font-extrabold">{text('corrections.why')}</strong>
        {why}
      </p>
      <p className="m-0 text-meta font-medium break-words text-text-muted">
        {text('corrections.published', { time: moment(publishedAt), name: publishedBy })}{' '}
        {report && text('corrections.fromReport', { summary: report.summary })}
      </p>
      {withdrawn && (
        <div className="border-l-4 border-border pl-3" data-testid="correction-withdrawn">
          <p className="m-0 text-base font-extrabold">
            {text('corrections.withdrawn', { time: moment(withdrawn.at), name: withdrawn.by })}
          </p>
          <p className={WRITTEN_CLASS}>{withdrawn.note}</p>
        </div>
      )}
    </>
  );
}

type Asked =
  | { kind: 'close'; report: ArticleReport }
  | { kind: 'withdraw'; correction: ArticleCorrection }
  | { kind: 'publish' };

const excerpt = (text: string) => (text.length > 60 ? `${text.slice(0, 60)}…` : text);

export interface CorrectionsSectionProps {
  article: Pick<EditorialArticle, 'id' | 'state' | 'hasChanges'>;
  /** Something in the article's form is not saved. */
  hasUnsaved: boolean;
  /** The article's other language version, if it is linked to one. */
  link?: TranslationLink;
  /** Loaded by the page, whose preview shows the corrections. */
  loaded: Loaded<CorrectionsOverview | null>;
  /** Tells the page whether something is written here that has not been sent. */
  onWriting: (writing: boolean) => void;
}

/**
 * The reports about an article and the corrections that its readers get (corrections FR2, FR3, FR5.1).
 * Every change applies at once, beside the article: what is written and its publication are not touched.
 */
export function CorrectionsSection({
  article,
  hasUnsaved,
  link,
  loaded: { data, error, reload, replace },
  onWriting,
}: CorrectionsSectionProps) {
  const { text } = useTexts();
  const { formatDate } = useLanguage();
  const { run } = useSession();
  /**
   * What is written in each field, by its name. It stays until it has been stored, also when a dialog is
   * closed (corrections NFR5). The fields in the dialogs are named after their report or correction.
   */
  const [written, setWritten] = useState<Record<string, string>>({});
  const [missing, setMissing] = useState<string[]>([]);
  const [asked, setAsked] = useState<Asked | null>(null);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; words: string } | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  const reports = data?.reports ?? [];
  const corrections = data?.corrections ?? [];
  // Somebody else has closed or withdrawn these, so a note about it can no longer be sent.
  const settled = [
    ...reports.filter(({ open }) => !open),
    ...corrections.filter(({ withdrawn }) => withdrawn),
  ];
  const hasWritten = Object.entries(written).some(
    ([name, value]) => value.trim() !== '' && !settled.some(({ id }) => name.endsWith(id)),
  );
  useEffect(() => onWriting(hasWritten), [hasWritten, onWriting]);

  const today = toSwedishTime(new Date()).date;
  const valueOf = (name: string) => written[name] ?? (name === 'day' ? today : '');
  const write = (name: string, value: string) => {
    setWritten((now) => ({ ...now, [name]: value }));
    setMissing((now) => now.filter((other) => other !== name));
  };
  const errorsOf = (name: string, key: TextKey) => (missing.includes(name) ? [text(key)] : []);

  /** Whether all of these are filled in. If not, it says so and leads to the first that is not. */
  const filled = (...names: string[]) => {
    const empty = names.filter((name) => {
      const value = valueOf(name).trim();
      return value === '' || (name === 'day' && value > today);
    });
    setMissing(empty);
    if (empty[0]) document.getElementById(fieldId(empty[0]))?.focus();
    return empty.length === 0;
  };

  /** Sends a change. `names` are the fields that it stores, which are then emptied. */
  const send = async (
    change: ReturnType<typeof addReport>,
    done: TextKey,
    ...names: string[]
  ): Promise<void> => {
    setAsked(null);
    setMessage(null);
    setWorking(true);
    const result = await run(change);
    setWorking(false);
    if (result.ok && result.data.outcome === 'done') {
      replace(result.data.overview);
      setWritten((now) =>
        Object.fromEntries(
          // What was written meanwhile has not been stored.
          Object.entries(now).filter(
            ([name, value]) => !names.includes(name) || value !== written[name],
          ),
        ),
      );
      setMessage({ kind: 'info', words: text(done) });
    } else {
      setMessage({
        kind: 'error',
        words: result.ok
          ? text(
              `corrections.${result.data.outcome as Exclude<typeof result.data.outcome, 'done'>}`,
            )
          : `${text(`error.${result.error}`)} ${text('corrections.kept')}`,
      });
      // It is not as it was shown, or the answer was lost but not the change. Show how it is.
      reload();
    }
    // The button that was used may be gone: keep the keyboard's place here.
    titleRef.current?.focus();
  };

  const longText = (
    name: string,
    label: TextKey,
    error: TextKey,
    testId: string,
    hint?: string,
  ) => (
    <Field label={text(label)} name={name} hint={hint} errors={errorsOf(name, error)}>
      {(control) => (
        <textarea
          {...control}
          rows={3}
          maxLength={MAX_LENGTH}
          value={valueOf(name)}
          onChange={(event) => write(name, event.target.value)}
          className={textareaClass}
          data-testid={testId}
        />
      )}
    </Field>
  );

  const close = (report: ArticleReport) => {
    const [outcomeName, noteName] = [`outcome-${report.id}`, `note-${report.id}`];
    const outcome = REPORT_OUTCOMES.find((name) => name === valueOf(outcomeName));
    if (!filled(outcomeName, noteName) || !outcome) return;
    void send(
      decideReport(report.id, outcome, valueOf(noteName)),
      'corrections.doneClosed',
      outcomeName,
      noteName,
    );
  };
  const withdraw = ({ id }: ArticleCorrection) => {
    const name = `note-${id}`;
    if (!filled(name)) return;
    void send(withdrawCorrection(id, valueOf(name)), 'corrections.doneWithdrawn', name);
  };

  return (
    <div className="flex flex-col gap-6" data-testid="corrections">
      <section aria-labelledby="reports-title" className="flex flex-col gap-4">
        <h3 id="reports-title" ref={titleRef} tabIndex={-1} className="m-0 text-lg font-black">
          {text('reports.title')}
        </h3>
        {message && (
          <Message kind={message.kind} testId="corrections-message">
            {message.words}
          </Message>
        )}
        {error && <LoadError title="reports.failed" error={error} onRetry={reload} />}
        {!data && !error && <Loading />}
        {data && reports.length === 0 && (
          <p className="m-0 text-base font-medium">{text('reports.none')}</p>
        )}
        <ul className="m-0 flex list-none flex-col gap-4 p-0 empty:hidden">
          {reports.map((report) => (
            <li
              key={report.id}
              className="flex flex-col items-start gap-2 border-b-2 border-border pb-4"
              data-testid="report"
            >
              <ReportFacts report={report} />
              <Button
                disabled={working}
                onClick={() =>
                  report.open
                    ? setAsked({ kind: 'close', report })
                    : void send(decideReport(report.id, 'reopened', ''), 'corrections.doneReopened')
                }
                aria-label={`${text(report.open ? 'reports.close' : 'reports.reopen')}: ${excerpt(report.summary)}`}
                testId={report.open ? 'report-close' : 'report-reopen'}
              >
                {text(report.open ? 'reports.close' : 'reports.reopen')}
              </Button>
            </li>
          ))}
        </ul>

        <h4 className="m-0 text-base font-black">{text('reports.add')}</h4>
        {longText(
          'summary',
          'reports.summary',
          'corrections.missing.summary',
          'report-summary',
          text('reports.privacy'),
        )}
        <Field
          label={text('reports.day')}
          name="day"
          errors={errorsOf('day', 'corrections.missing.day')}
        >
          {(control) => (
            <input
              {...control}
              type="date"
              max={today}
              value={valueOf('day')}
              onChange={(event) => write('day', event.target.value)}
              className={inputClass}
              data-testid="report-day"
            />
          )}
        </Field>
        <Button
          disabled={working}
          onClick={() => {
            if (!filled('summary', 'day')) return;
            void send(
              addReport(article.id, valueOf('summary'), valueOf('day')),
              'corrections.doneAdded',
              'summary',
              'day',
            );
          }}
          testId="report-save"
          className="self-start"
        >
          {text('reports.save')}
        </Button>
      </section>

      <section
        aria-labelledby="corrections-section-title"
        className="flex flex-col gap-4 border-t-2 border-border pt-5"
      >
        <h3 id="corrections-section-title" className="m-0 text-lg font-black">
          {text('corrections.title')}
        </h3>
        {data && corrections.length === 0 && (
          <p className="m-0 text-base font-medium">{text('corrections.none')}</p>
        )}
        <ul className="m-0 flex list-none flex-col gap-4 p-0 empty:hidden">
          {corrections.map((correction) => (
            <li
              key={correction.id}
              className="flex flex-col items-start gap-2 border-b-2 border-border pb-4"
              data-testid="correction"
            >
              <CorrectionFacts
                correction={correction}
                report={reports.find(({ id }) => id === correction.reportId)}
              />
              {!correction.withdrawn && (
                <Button
                  disabled={working}
                  onClick={() => setAsked({ kind: 'withdraw', correction })}
                  aria-label={`${text('corrections.withdraw')}: ${excerpt(correction.whatChanged)}`}
                  testId="correction-withdraw"
                >
                  {text('corrections.withdraw')}
                </Button>
              )}
            </li>
          ))}
        </ul>

        {article.state !== 'published' ? (
          <p className="m-0 text-base font-semibold" data-testid="corrections-not-published">
            {text('corrections.notPublished')}
          </p>
        ) : (
          <>
            <h4 className="m-0 text-base font-black">{text('corrections.write')}</h4>
            <p className="m-0 text-base font-medium" data-testid="corrections-guideline">
              {text('corrections.guideline')}
            </p>
            {longText(
              'what',
              'corrections.what',
              'corrections.missing.what',
              'correction-what',
              text('corrections.language'),
            )}
            {longText('why', 'corrections.why', 'corrections.missing.why', 'correction-why')}
            {reports.length > 0 && (
              <Field label={text('corrections.report')}>
                {(control) => (
                  <select
                    {...control}
                    value={valueOf('report')}
                    onChange={(event) => write('report', event.target.value)}
                    className={inputClass}
                    data-testid="correction-report"
                  >
                    <option value="">{text('corrections.noReport')}</option>
                    {reports.map(({ id, receivedOn, summary }) => (
                      <option key={id} value={id}>
                        {`${formatDate(receivedOn)}: ${excerpt(summary)}`}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
            )}
            <Button
              disabled={working}
              onClick={() => filled('what', 'why') && setAsked({ kind: 'publish' })}
              testId="correction-publish"
              className="self-start"
            >
              {text('corrections.publish')}
            </Button>
          </>
        )}
      </section>

      {asked?.kind === 'publish' && (
        <ConfirmDialog
          title={text('corrections.publishTitle')}
          text={text('corrections.publishText')}
          confirmLabel={text('corrections.publish')}
          onCancel={() => setAsked(null)}
          onConfirm={() =>
            void send(
              publishCorrection(
                article.id,
                valueOf('what'),
                valueOf('why'),
                valueOf('report') || null,
              ),
              'corrections.donePublished',
              'what',
              'why',
              'report',
            )
          }
        >
          {(article.hasChanges || hasUnsaved) && (
            <p
              className="m-0 border-2 border-status-note p-3 text-base font-semibold"
              data-testid="correction-unpublished-changes"
            >
              {text('corrections.unpublishedChanges')}
            </p>
          )}
          {link && (
            <p
              className="m-0 border-2 border-border p-3 text-base font-semibold break-words"
              data-testid="correction-other-version"
            >
              {text('corrections.otherVersion', { headline: link.other.headline })}
            </p>
          )}
        </ConfirmDialog>
      )}
      {asked?.kind === 'close' && (
        <ConfirmDialog
          title={text('reports.closeTitle')}
          text={text('reports.closeText')}
          confirmLabel={text('reports.close')}
          onCancel={() => setAsked(null)}
          onConfirm={() => close(asked.report)}
        >
          <Field
            label={text('reports.outcomeLabel')}
            name={`outcome-${asked.report.id}`}
            errors={errorsOf(`outcome-${asked.report.id}`, 'corrections.missing.outcome')}
          >
            {(control) => (
              <select
                {...control}
                value={valueOf(`outcome-${asked.report.id}`)}
                onChange={(event) => write(`outcome-${asked.report.id}`, event.target.value)}
                className={inputClass}
                data-testid="report-outcome"
              >
                <option value="">{text('reports.chooseOutcome')}</option>
                {REPORT_OUTCOMES.map((name) => (
                  <option key={name} value={name}>
                    {text(`reports.outcome.${name}`)}
                  </option>
                ))}
              </select>
            )}
          </Field>
          {longText(
            `note-${asked.report.id}`,
            'reports.note',
            'corrections.missing.note',
            'report-note',
            text('reports.privacy'),
          )}
        </ConfirmDialog>
      )}
      {asked?.kind === 'withdraw' && (
        <ConfirmDialog
          title={text('corrections.withdrawTitle')}
          text={text('corrections.withdrawText')}
          confirmLabel={text('corrections.withdraw')}
          onCancel={() => setAsked(null)}
          onConfirm={() => withdraw(asked.correction)}
        >
          {longText(
            `note-${asked.correction.id}`,
            'reports.note',
            'corrections.missing.note',
            'correction-note',
          )}
        </ConfirmDialog>
      )}
    </div>
  );
}
