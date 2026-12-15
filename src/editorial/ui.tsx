// Small parts that the tool's pages share: buttons, labelled fields and messages.
import { type ButtonHTMLAttributes, type ReactNode, type Ref, useId } from 'react';
import { useT } from '../i18n/language';
import type { EditorialError } from '../resources/editorialResource';
import { fieldId } from './fieldProblems';
import type { Problem } from './model';
import { type TextKey, useTexts } from './texts';

const BUTTONS = {
  primary: 'bg-ink text-paper',
  secondary: 'bg-paper text-ink',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  look?: keyof typeof BUTTONS;
  testId: string;
  ref?: Ref<HTMLButtonElement>;
}

export function Button({ look = 'secondary', testId, className = '', ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 cursor-pointer items-center justify-center border-2 border-ink px-4 py-1.5 text-base font-bold decoration-accent decoration-3 underline-offset-4 hover:underline disabled:cursor-default disabled:border-disabled-border disabled:bg-surface-muted disabled:text-text-muted disabled:no-underline ${BUTTONS[look]} ${className}`}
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
