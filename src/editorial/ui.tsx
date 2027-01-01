// Small parts that the tool's pages share: buttons, labelled fields and messages.
import { type ButtonHTMLAttributes, type ReactNode, type Ref, useId, useState } from 'react';
import { useT } from '../i18n/language';
import type { EditorialError } from '../resources/editorialResource';
import { fieldId } from './fieldProblems';
import type { ArticleState, Problem } from './model';
import { type TextKey, useTexts } from './texts';

const BUTTONS = {
  primary: 'bg-ink text-paper',
  secondary: 'bg-paper text-ink',
  /** A choice that is switched on, such as a filter (US-0613 FR2.3). */
  accent: 'bg-accent text-ink',
};

const BUTTON_CLASS =
  'inline-flex min-h-11 cursor-pointer items-center justify-center border-2 border-ink px-4 py-1.5 text-base font-bold decoration-accent decoration-3 underline-offset-4 hover:underline disabled:cursor-default disabled:border-disabled-border disabled:bg-surface-muted disabled:text-text-muted disabled:no-underline';
/** For links that look like buttons. */
export const primaryLinkClass = `${BUTTON_CLASS} ${BUTTONS.primary}`;
export const secondaryLinkClass = `${BUTTON_CLASS} ${BUTTONS.secondary}`;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  look?: keyof typeof BUTTONS;
  testId: string;
  ref?: Ref<HTMLButtonElement>;
}

export function Button({ look = 'secondary', testId, className = '', ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={`${BUTTON_CLASS} ${BUTTONS[look]} ${className}`}
      data-testid={testId}
      {...rest}
    />
  );
}

const CONTROL_CLASS =
  'w-full border-2 border-ink bg-paper px-3 text-base font-medium text-ink disabled:border-disabled-border disabled:bg-surface-muted';

export const inputClass = `h-11 ${CONTROL_CLASS}`;
export const textareaClass = `py-2.5 ${CONTROL_CLASS}`;

/** What a control needs to belong to its label, hint and error. */
export interface ControlProps {
  id: string;
  'aria-describedby': string | undefined;
  'aria-invalid': true | undefined;
}

export interface FieldProps {
  label: string;
  /** The name that problems use for this field, so that a list of problems can lead here. */
  name?: string;
  hint?: string;
  errors?: string[];
  children: (control: ControlProps) => ReactNode;
}

/** A label, a control, and a hint or errors beside it (NFR3). */
export function Field({ label, name, hint, errors = [], children }: FieldProps) {
  const generated = useId();
  const id = name ? fieldId(name) : generated;
  const hintId = hint ? `${id}-hint` : '';
  const errorId = errors.length > 0 ? `${id}-error` : '';
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-base font-extrabold">
        {label}
      </label>
      {children({
        id,
        'aria-describedby': [errorId, hintId].filter(Boolean).join(' ') || undefined,
        'aria-invalid': errors.length > 0 || undefined,
      })}
      <FieldErrors id={errorId} errors={errors} />
      {hint && (
        <span id={hintId} className="text-meta font-medium text-text-muted">
          {hint}
        </span>
      )}
    </div>
  );
}

export function FieldErrors({ id, errors }: { id: string; errors: string[] }) {
  if (errors.length === 0) return null;
  return (
    <span
      id={id}
      className="flex flex-col text-meta font-bold text-status-note"
      data-testid="field-error"
    >
      {errors.map((error) => (
        <span key={error} className="break-words">
          {error}
        </span>
      ))}
    </span>
  );
}

/** Everything that has to be corrected, each with a way to its field (FR7.1). */
export function ProblemList({ problems }: { problems: Problem[] }) {
  const { text, problem } = useTexts();
  if (problems.length === 0) return null;
  return (
    <div role="alert" className="border-2 border-status-note p-4" data-testid="problem-list">
      <p className="m-0 mb-2 text-base font-extrabold">{text('problems.title')}</p>
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {problems.map((item, index) => (
          <li key={index}>
            <button
              type="button"
              onClick={() => document.getElementById(fieldId(item.field))?.focus()}
              className="min-h-6 cursor-pointer bg-transparent p-0 text-left text-base font-bold break-words underline decoration-accent decoration-2 underline-offset-3"
              data-testid={`problem-${item.field.replaceAll('_', '-')}`}
            >
              {problem(item)}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A message that is read out when it appears: an error at once, anything else politely. */
export function Message({
  kind,
  testId,
  children,
}: {
  kind: 'error' | 'info';
  testId: string;
  children: ReactNode;
}) {
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`p-3.5 text-base font-semibold ${kind === 'error' ? 'border-2 border-status-note' : 'bg-surface-muted'}`}
      data-testid={testId}
    >
      {children}
    </div>
  );
}

/** Says that something could not be loaded, and offers another try. */
export function LoadError({
  title,
  error,
  onRetry,
}: {
  title: TextKey;
  error: EditorialError;
  onRetry: () => void;
}) {
  const t = useT();
  const { text } = useTexts();
  return (
    <Message kind="error" testId="load-error">
      <p className="m-0 mb-3">
        {text(title)} {text(`error.${error}`)}
      </p>
      <Button onClick={onRetry} testId="load-retry">
        {t('action.retry')}
      </Button>
    </Message>
  );
}

export function Loading() {
  const { text } = useTexts();
  return (
    <p role="status" className="m-0 text-base font-medium" data-testid="editorial-loading">
      {text('tool.loading')}
    </p>
  );
}

export function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="m-0 text-5xl font-black tracking-tight">{children}</h1>;
}

/**
 * The layout that every list in the tool shares: title, count and primary action, then search and
 * filters, then the list (US-0613 FR4.1).
 */
export function ListPage({
  title,
  count,
  action,
  intro,
  filters,
  children,
}: {
  title: string;
  count?: ReactNode;
  action?: ReactNode;
  /** What is said about the list before it is searched. */
  intro?: ReactNode;
  filters?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <PageTitle>{title}</PageTitle>
        {count}
        {action && <div className="ml-auto">{action}</div>}
      </div>
      {intro}
      {filters && (
        <div
          className="flex flex-wrap items-end gap-4 border border-border bg-paper p-4 *:min-w-0 *:flex-[1_1_11rem]"
          data-testid="filter-bar"
        >
          {filters}
        </div>
      )}
      {children}
    </div>
  );
}

/** An article's state, with the same words and colours on every page (US-0613 FR5.1). */
export type BadgeState = ArticleState | 'archived';

const STATE_LOOK: Record<BadgeState, string> = {
  draft: 'border-ink bg-paper text-ink',
  scheduled: 'border-ink bg-surface-muted text-ink',
  published: 'border-ink bg-ink text-paper',
  archived: 'border-dashed border-ink bg-surface-muted text-ink',
};

export function StateBadge({ state, testId }: { state: BadgeState; testId: string }) {
  const { text } = useTexts();
  return (
    <span
      className={`border-2 px-2 py-0.5 text-meta font-extrabold whitespace-nowrap ${STATE_LOOK[state]}`}
      data-testid={testId}
    >
      {text(`state.${state}`)}
    </span>
  );
}

/** Something about an article that an editor should look at (US-0613 FR2.3). */
export function AttentionLabel({ testId, children }: { testId: string; children: ReactNode }) {
  return (
    <span
      className="border-2 border-accent bg-paper px-2 py-0.5 text-meta font-extrabold text-ink"
      data-testid={testId}
    >
      {children}
    </span>
  );
}

const sectionKey = (name: string) => `torgny.editor.section.${name}`;

/** Whether the editor left a section open on this computer (US-0613 FR3.4). */
function readOpen(name: string, fallback: boolean): boolean {
  try {
    const stored = window.localStorage.getItem(sectionKey(name));
    return stored === null ? fallback : stored === 'open';
  } catch {
    // Storage can be blocked, as in some private windows: then the section starts as it always does.
    return fallback;
  }
}

function writeOpen(name: string, open: boolean) {
  try {
    window.localStorage.setItem(sectionKey(name), open ? 'open' : 'closed');
  } catch {
    // Blocked or full storage: the section still opens and closes, it is only not remembered.
  }
}

/**
 * A section that opens and closes, with a line that says what is inside it. Its heading is a button
 * (US-0613 FR3.2, FR3.3, NFR1). What is inside stays on the page while it is closed, so that nothing
 * written in it is lost.
 */
export function Collapsible({
  name,
  title,
  summary,
  defaultOpen = true,
  openNow = false,
  testId,
  children,
}: {
  /** Names the section in what this computer remembers. */
  name: string;
  title: string;
  summary?: string;
  defaultOpen?: boolean;
  /** Opens it, for example when a problem points into it. Not remembered. */
  openNow?: boolean;
  testId: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(() => readOpen(name, defaultOpen));
  const id = useId();
  // Opens when it is asked to, once, and can then be closed again.
  const [asked, setAsked] = useState(false);
  if (openNow !== asked) {
    setAsked(openNow);
    if (openNow) setOpen(true);
  }

  const toggle = () => {
    setOpen(!open);
    writeOpen(name, !open);
  };

  return (
    <section className="border-2 border-ink bg-paper" data-testid={testId}>
      <h2 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={toggle}
          className="flex min-h-14 w-full cursor-pointer items-center gap-3 bg-transparent px-4.5 py-2.5 text-left hover:bg-surface-muted"
          data-testid={`${testId}-toggle`}
        >
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-xl font-black text-ink">{title}</span>
            {summary && (
              <span
                className="text-meta font-medium break-words text-text-muted"
                data-testid={`${testId}-summary`}
              >
                {summary}
              </span>
            )}
          </span>
          <span aria-hidden="true" className="text-2xl font-black text-ink">
            {open ? '−' : '+'}
          </span>
        </button>
      </h2>
      <div id={id} hidden={!open} className="px-4.5 pb-4.5">
        {children}
      </div>
    </section>
  );
}
