import { useRef, useState } from 'react';
import { decideOnAnalysis } from '../resources/editorialResource';
import { DecisionLabel } from './AnalysisParts';
import { type Analysis, DECISIONS, type Decision } from './analysisModel';
import { fieldId, useFieldErrors } from './fieldProblems';
import type { Problem } from './model';
import { useSession } from './sessionContext';
import { type TextKey, useTexts } from './texts';
import { Button, Field, FieldErrors, Message, textareaClass } from './ui';

export interface AnalysisDecisionProps {
  analysis: Analysis;
  /** The analysis as the database has it after a decision. */
  onChanged: (analysis: Analysis) => void;
  /** Loads the analysis again. What is written here stays. */
  onReload: () => void;
}

/** Every decision, the latest first, and which version it was about (review FR1.4). */
function History({ analysis }: { analysis: Analysis }) {
  const { text, moment } = useTexts();
  if (analysis.decisions.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <h3 className="m-0 text-lg font-extrabold">{text('decision.history')}</h3>
      <ol className="m-0 flex list-none flex-col gap-3 p-0" data-testid="decision-history">
        {analysis.decisions.map((item, index) => (
          <li
            key={index}
            className="border-l-4 border-border pl-3 text-base font-medium break-words"
            data-testid="decision-record"
          >
            <strong className="font-extrabold">{text(`decision.${item.decision}`)}</strong>{' '}
            <span className="text-meta">
              {text('decision.by', { name: item.decidedBy, time: moment(item.decidedAt) })}{' '}
              {text(
                item.version === analysis.version
                  ? 'decision.thisVersion'
                  : 'decision.otherVersion',
                { version: item.version },
              )}
            </span>
            {item.note && <p className="m-0 whitespace-pre-wrap">{item.note}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** What Torgny thinks of an analysis: the decision, the choices and the history (review FR1, FR2.2). */
export function AnalysisDecision({ analysis, onChanged, onReload }: AnalysisDecisionProps) {
  const { text } = useTexts();
  const { run } = useSession();
  const [choice, setChoice] = useState<Decision | null>(null);
  const [note, setNote] = useState('');
  const [working, setWorking] = useState(false);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; key: TextKey } | null>(null);
  /** The version that a decision was refused for, because a newer one has arrived (review FR1.5). */
  const [outdated, setOutdated] = useState<string | null>(null);
  const firstChoice = useRef<HTMLInputElement>(null);
  const errorsOf = useFieldErrors(problems);
  const choiceErrors = errorsOf('decision');
  const isWithdrawn = analysis.status === 'withdrawn';
  // A withdrawn analysis cannot be selected (review FR1.7).
  const choices = DECISIONS.filter((name) => name !== 'selected' || !isWithdrawn);

  const decide = async () => {
    setMessage(null);
    setOutdated(null);
    const chosen = choices.find((name) => name === choice);
    if (!chosen) {
      setProblems([{ field: 'decision', reason: 'missing' }]);
      firstChoice.current?.focus();
      return;
    }
    if (chosen === 'rejected' && note.trim() === '') {
      setProblems([{ field: 'note', reason: 'missing' }]);
      document.getElementById(fieldId('note'))?.focus();
      return;
    }
    setProblems([]);
    setWorking(true);
    const result = await run(decideOnAnalysis(analysis, chosen, note));
    setWorking(false);
    if (!result.ok) {
      // The answer may have been lost, but not the decision. Show how it is.
      setMessage({ kind: 'error', key: 'decision.failed' });
      return onReload();
    }
    switch (result.data.outcome) {
      case 'done':
        setChoice(null);
        setNote('');
        setMessage({ kind: 'info', key: 'decision.done' });
        return onChanged(result.data.analysis);
      case 'problems':
        return setProblems(result.data.problems);
      case 'new_version':
        return setOutdated(analysis.version);
      case 'withdrawn':
        setMessage({ kind: 'error', key: 'decision.isWithdrawn' });
        return onReload();
      case 'not_found':
        return setMessage({ kind: 'error', key: 'analysis.notFound' });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-base font-bold">
        {text('decision.now')} <DecisionLabel decision={analysis.decision} />
      </p>
      {!analysis.decision && analysis.decisions.length > 0 && (
        <p className="m-0 text-base font-medium" data-testid="decision-outdated">
          {text('decision.versionUndecided')}
        </p>
      )}
      <fieldset
        aria-describedby={choiceErrors.length > 0 ? 'decision-error' : undefined}
        className="m-0 flex flex-col gap-1.5 border-0 p-0"
      >
        <legend className="mb-1.5 p-0 text-base font-extrabold">{text('decision.choose')}</legend>
        {choices.map((name, index) => (
          <label key={name} className="flex min-h-9 items-start gap-2.5 text-base font-medium">
            <input
              ref={index === 0 ? firstChoice : undefined}
              type="radio"
              name="decision"
              value={name}
              checked={choice === name}
              onChange={() => {
                setChoice(name);
                setProblems([]);
              }}
              className="h-5.5 w-5.5 shrink-0 accent-ink"
              data-testid={`decide-${name.replaceAll('_', '-')}`}
            />
            <span>
              <strong className="font-bold">{text(`decision.${name}`)}</strong>
              {' – '}
              {text(`decision.${name}Hint`)}
            </span>
          </label>
        ))}
        <FieldErrors id="decision-error" errors={choiceErrors} />
      </fieldset>
      {isWithdrawn && (
        <p className="m-0 text-base font-medium" data-testid="decision-withdrawn">
          {text('decision.isWithdrawn')}
        </p>
      )}
      <Field
        label={text('decision.note')}
        name="note"
        hint={text('decision.noteHint')}
        errors={errorsOf('note')}
      >
        {(control) => (
          <textarea
            {...control}
            rows={3}
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setProblems([]);
            }}
            className={textareaClass}
            data-testid="decision-note"
          />
        )}
      </Field>
      {/* Not disabled while it works: that would take the keyboard's place on the page. */}
      <Button
        look="primary"
        aria-disabled={working}
        onClick={() => {
          if (!working) void decide();
        }}
        testId="decide"
        className="self-start"
      >
        {text(working ? 'edit.saving' : 'decision.save')}
      </Button>
      {outdated === analysis.version && (
        <Message kind="error" testId="decision-new-version">
          <p className="m-0 mb-3">{text('decision.newVersion')}</p>
          <Button onClick={onReload} testId="decision-load">
            {text('decision.load')}
          </Button>
        </Message>
      )}
      {message && (
        <Message kind={message.kind} testId="decision-message">
          {text(message.key)}
        </Message>
      )}
      <History analysis={analysis} />
    </div>
  );
}
