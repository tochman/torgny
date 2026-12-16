import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LANGUAGES, type Language } from '../domain/article';
import { useLanguage } from '../i18n/language';
import { getDrafts, requestDraft } from '../resources/editorialResource';
import type { Analysis, DraftAnswer, DraftAttempt, DraftsOverview } from './analysisModel';
import { ATTITUDES_PATH, articlePath } from './paths';
import { useSession } from './sessionContext';
import { type TextKey, useTexts } from './texts';
import { Button, Field, LoadError, Loading, Message, inputClass } from './ui';
import { useLoaded } from './useLoaded';

/** How often the page asks how it goes, while something is being written. */
const ASK_EVERY_MS = 5000;

/** Why nothing was started. The other answers are shown as the draft's state. */
const REFUSED: Partial<Record<DraftAnswer['outcome'], TextKey>> = {
  not_found: 'draft.notFound',
  new_version: 'draft.newVersion',
  withdrawn: 'draft.withdrawn',
  not_selected: 'draft.notSelected',
  no_evidence: 'draft.noEvidence',
  not_set_up: 'draft.notSetUp',
  line_not_approved: 'draft.lineNotApproved',
  no_attitudes: 'draft.noAttitudes',
  too_large: 'draft.tooLarge',
  budget: 'draft.budget',
};
/** These say that the analysis is not as the page shows it. */
const IS_OLD: DraftAnswer['outcome'][] = ['not_found', 'new_version', 'withdrawn', 'not_selected'];

const FAILED: Record<string, TextKey> = {
  ai_unavailable: 'draft.failed.ai_unavailable',
  ai_key: 'draft.failed.ai_key',
  ai_refused: 'draft.failed.ai_refused',
  ai_incomplete: 'draft.failed.ai_incomplete',
  ai_timeout: 'draft.failed.ai_timeout',
  invalid_answer: 'draft.failed.invalid_answer',
  not_stored: 'draft.failed.not_stored',
  stopped: 'draft.failed.stopped',
};

const isUnderWay = (draft?: DraftAttempt) =>
  draft?.state === 'waiting' || draft?.state === 'writing';

/** Why no draft can be written from what the page shows. The database checks the same (drafts FR2.1, FR3.2). */
function refusalOf({ status, decision, specialists }: Analysis): TextKey | null {
  if (status === 'withdrawn') return 'draft.withdrawn';
  if (decision !== 'selected') return 'draft.notSelected';
  if (!specialists?.some(({ findings }) => findings.length > 0)) return 'draft.noEvidence';
  return null;
}

function Attempt({ draft }: { draft: DraftAttempt }) {
  const { t } = useLanguage();
  const { text, moment } = useTexts();
  const name = t(`language.${draft.language}`);
  return (
    <li
      className="flex flex-col gap-1.5 border-l-4 border-border pl-3.5 text-base font-medium"
      data-testid={`draft-${draft.language}`}
    >
      <strong className="font-extrabold">{name}</strong>
      <span data-testid="draft-state">
        {text(`draft.state.${draft.state}`)}
        {draft.state === 'failed' && (
          <> {text(FAILED[draft.failure ?? ''] ?? 'draft.failed.other')}</>
        )}
      </span>
      {draft.articleId && (
        <Link
          to={articlePath(draft.articleId)}
          className="self-start font-bold"
          data-testid="draft-article"
        >
          {text('draft.open')} <span className="sr-only">({name})</span>
        </Link>
      )}
      <span className="text-meta">
        {text('draft.requested', { time: moment(draft.requestedAt), name: draft.requestedBy })}
      </span>
    </li>
  );
}

function Cost({ monthCostUsd, budgetUsd }: DraftsOverview) {
  const { language } = useLanguage();
  const { text } = useTexts();
  const dollars = (amount: number) =>
    new Intl.NumberFormat(language, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
      amount,
    );
  return (
    <p className="m-0 text-meta font-semibold" data-testid="draft-cost">
      {text('draft.cost', { cost: dollars(monthCostUsd), budget: dollars(budgetUsd) })}{' '}
      {text('draft.costHint')}
    </p>
  );
}

export interface AnalysisDraftProps {
  analysis: Analysis;
  /** Loads the analysis again, when it is not as this page shows it. */
  onReload: () => void;
}

/** Asks Claude for a draft from a selected analysis, and shows how it goes (drafts FR2, FR7.4). */
export function AnalysisDraft({ analysis, onReload }: AnalysisDraftProps) {
  const { t } = useLanguage();
  const { text } = useTexts();
  const { run } = useSession();
  const request = useCallback(() => getDrafts(analysis.id), [analysis.id]);
  const { data, error, reload } = useLoaded(request);
  const [language, setLanguage] = useState<Language>('sv');
  const [asking, setAsking] = useState(false);
  const [message, setMessage] = useState<TextKey | null>(null);

  // Nothing tells the page when the writer is done, so it asks, until the page is left.
  const underWay = data?.drafts.some(isUnderWay) === true;
  useEffect(() => {
    if (!underWay || error) return;
    const timer = window.setTimeout(reload, ASK_EVERY_MS);
    return () => window.clearTimeout(timer);
  }, [data, underWay, error, reload]);

  const refusal = refusalOf(analysis);
  const latest = data?.drafts.find((draft) => draft.language === language);
  const busy = asking || isUnderWay(latest);

  const ask = async () => {
    setMessage(null);
    setAsking(true);
    const result = await run(requestDraft(analysis, language));
    setAsking(false);
    if (!result.ok) setMessage('draft.unsure');
    else {
      const { outcome } = result.data;
      setMessage(REFUSED[outcome] ?? null);
      if (IS_OLD.includes(outcome)) onReload();
    }
    reload();
  };

  let label: TextKey = 'draft.ask';
  if (asking) label = 'draft.asking';
  else if (latest?.state === 'failed') label = 'draft.tryAgain';
  else if (latest?.state === 'finished') label = 'draft.askAgain';

  return (
    <div className="flex flex-col gap-4">
      <p className="m-0 text-base font-medium">{text('draft.text')}</p>
      {error && <LoadError title="draft.loadFailed" error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && (
        <>
          {refusal ? (
            <p className="m-0 text-base font-bold" data-testid="draft-not-possible">
              {text(refusal)}
            </p>
          ) : (
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-full max-w-55">
                <Field label={text('draft.language')}>
                  {(control) => (
                    <select
                      {...control}
                      value={language}
                      onChange={(event) => {
                        setMessage(null);
                        setLanguage(event.target.value === 'en' ? 'en' : 'sv');
                      }}
                      className={inputClass}
                      data-testid="draft-language"
                    >
                      {LANGUAGES.map((value) => (
                        <option key={value} value={value}>
                          {t(`language.${value}`)}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>
              </div>
              {/* Not disabled while it is written: that would take the keyboard's place on the page. */}
              <Button
                look="primary"
                aria-disabled={busy}
                onClick={() => {
                  if (!busy) void ask();
                }}
                testId="draft-ask"
              >
                {text(label)}
              </Button>
            </div>
          )}
          {/* Always on the page, so that a change is read out. */}
          <div role="status" data-testid="draft-states">
            <ul className="m-0 flex list-none flex-col gap-4 p-0 empty:hidden">
              {data.drafts.map((draft) => (
                <Attempt key={draft.language} draft={draft} />
              ))}
            </ul>
          </div>
          {message && (
            <Message kind="error" testId="draft-message">
              {text(message)}
              {message === 'draft.noAttitudes' && (
                <>
                  {' '}
                  <Link to={ATTITUDES_PATH} className="font-bold" data-testid="draft-to-attitudes">
                    {text('draft.toAttitudes')}
                  </Link>
                </>
              )}
            </Message>
          )}
          <Cost {...data} />
        </>
      )}
    </div>
  );
}
