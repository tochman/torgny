// What the pages for articles and those for contributors' texts share (US-0201). It gives no rights by itself.
import { type ReactNode, useState } from 'react';
import { AnalysisText } from '../components/AnalysisText';
import type { TextState as OwnTextState } from './contributorModel';
import type { ArticleContent, Conflict } from './model';
import { useTexts } from './texts';
import { Button, Field, type FieldProps, Message, inputClass, textareaClass } from './ui';

interface ChoiceFieldProps<T extends string> extends Omit<FieldProps, 'children'> {
  value: T | '';
  options: readonly { value: T; label: string }[];
  /** The text for "nothing chosen". Left out when something is always chosen. */
  empty?: string;
  onChoose: (value: T | '') => void;
  testId: string;
}

/** A choice from a list. */
export function ChoiceField<T extends string>({
  value,
  options,
  empty,
  onChoose,
  testId,
  ...field
}: ChoiceFieldProps<T>) {
  return (
    <Field {...field}>
      {(control) => (
        <select
          {...control}
          value={value}
          onChange={(event) =>
            onChoose(options.find((option) => option.value === event.target.value)?.value ?? '')
          }
          className={inputClass}
          data-testid={testId}
        >
          {empty !== undefined && <option value="">{empty}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

type Written = Pick<ArticleContent, 'headline' | 'standfirst' | 'body'>;

/** The parts of a text one after the other, to paste somewhere else. */
const asOne = ({ headline, standfirst, body }: Written): string =>
  [headline, standfirst, body].filter(Boolean).join('\n\n');

/** Copies what is written, for when it cannot be saved. Says whether it worked. */
function CopyText({ content, children }: { content: string; children?: ReactNode }) {
  const { text } = useTexts();
  const [copied, setCopied] = useState<boolean | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap gap-2.5">
        <Button onClick={() => void copy()} testId="conflict-copy">
          {text('conflict.copy')}
        </Button>
        {children}
      </div>
      {copied !== null && (
        <p className="m-0 mt-3" data-testid="conflict-copied">
          {text(!copied ? 'conflict.copyFailed' : children ? 'conflict.copied' : 'write.copied')}
        </p>
      )}
    </>
  );
}

/** Says that there is a newer version than the one on the page, and what can be done about it. */
export function ConflictNotice({
  conflict,
  content,
  onLoad,
  onKeep,
}: {
  conflict: Conflict;
  content: Written;
  onLoad: () => void;
  /** Only for somebody's own text, which nobody else changes: it was changed somewhere else. */
  onKeep?: () => void;
}) {
  const { text, moment } = useTexts();
  const time = moment(conflict.changedAt);
  return (
    <Message kind="error" testId="conflict">
      <p className="m-0 mb-1.5 text-lg font-black">
        {text(onKeep ? 'write.conflictTitle' : 'conflict.title')}
      </p>
      <p className="m-0 mb-3">
        {onKeep
          ? text('write.conflictText', { time })
          : text('conflict.text', {
              name: conflict.changedBy ?? text('conflict.somebody'),
              time,
            })}
      </p>
      <CopyText content={asOne(content)}>
        <Button
          onClick={() => window.confirm(text('conflict.confirm')) && onLoad()}
          testId="conflict-load"
        >
          {text('conflict.load')}
        </Button>
        {onKeep && (
          <Button
            onClick={() => window.confirm(text('write.keepConfirm')) && onKeep()}
            testId="conflict-keep"
          >
            {text('write.keep')}
          </Button>
        )}
      </CopyText>
    </Message>
  );
}

/** What was written and cannot be saved any more. It stays readable, also when it cannot be copied. */
export function LeftOver({ content }: { content: Written }) {
  const { text } = useTexts();
  const written = asOne(content);
  return (
    <div className="flex flex-col gap-3">
      <Field label={text('write.leftOver')}>
        {(control) => (
          <textarea
            {...control}
            readOnly
            rows={6}
            value={written}
            className={textareaClass}
            data-testid="left-over"
          />
        )}
      </Field>
      <CopyText content={written} />
    </div>
  );
}

/** A text to read, as it was written and not as the page is laid out for readers. */
export function TextToRead({ content }: { content: Written & { language: string } }) {
  const { text } = useTexts();
  return (
    <div
      lang={content.language || undefined}
      className="flex max-w-200 min-w-0 flex-col gap-4"
      data-testid="text-to-read"
    >
      <h2 className="m-0 text-4xl font-black wrap-anywhere">
        {content.headline || text('write.noHeadline')}
      </h2>
      {content.standfirst && (
        <p className="m-0 text-ingress font-medium break-words">{content.standfirst}</p>
      )}
      <AnalysisText body={content.body} headingLevel={3} />
    </div>
  );
}

/** Where a contributor's text stands. */
export function TextState({ state }: { state: OwnTextState }) {
  const { text } = useTexts();
  return (
    <span
      className={`border-2 border-ink px-2 py-0.5 text-meta font-extrabold whitespace-nowrap text-ink ${state === 'draft' ? 'bg-paper' : 'bg-surface-muted'}`}
      data-testid="text-state"
    >
      {text(`write.state.${state}`)}
    </span>
  );
}
