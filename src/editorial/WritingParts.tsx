// What the pages for articles and those for contributors' texts share (US-0201). It gives no rights by itself.
import { type ReactNode, useState } from 'react';
import { CONTACT_EMAIL } from '../app/contact';
import { AnalysisText } from '../components/AnalysisText';
import { type BodyBlock, parseArticleBody } from '../domain/articleBody';
import { useLanguage } from '../i18n/language';
import type { ChangeState, OwnText, TextState as OwnTextState } from './contributorModel';
import type { ArticleContent, Conflict } from './model';
import { ToolPicture } from './PrivatePictures';
import { isImageAddress } from './publishCheck';
import { type TextKey, useTexts } from './texts';
import {
  AttentionLabel,
  Button,
  Field,
  type FieldProps,
  Message,
  inputClass,
  textareaClass,
} from './ui';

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
export function CopyText({
  content,
  label = 'conflict.copy',
  children,
}: {
  content: Written;
  label?: TextKey;
  children?: ReactNode;
}) {
  const { text } = useTexts();
  const [copied, setCopied] = useState<boolean | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(asOne(content));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap gap-2.5">
        <Button onClick={() => void copy()} testId="conflict-copy">
          {text(label)}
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

/** Copies the address of a published text, to share it (US-0206). Says whether it worked. */
export function CopyLink({ address, headline }: { address: string; headline: string }) {
  const { text } = useTexts();
  const [copied, setCopied] = useState<boolean | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + address);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <span className="flex flex-wrap items-center gap-2.5">
      <Button onClick={() => void copy()} testId="copy-link">
        {text('write.copyLink')}
        <span className="sr-only">: {headline}</span>
      </Button>
      <span role="status" className="text-base font-medium" data-testid="link-copied">
        {copied !== null && text(copied ? 'write.linkCopied' : 'write.linkNotCopied')}
      </span>
    </span>
  );
}

/**
 * Says that there is a newer version than the one on the page, and what can be done about it. With a record, it is
 * the contributor who has submitted another version (US-0201).
 */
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
  const name = conflict.changedBy ?? text('conflict.somebody');
  let title: TextKey = conflict.record ? 'submission.againTitle' : 'conflict.title';
  if (onKeep) title = 'write.conflictTitle';
  return (
    <Message kind="error" testId="conflict">
      <p className="m-0 mb-1.5 text-lg font-black">{text(title)}</p>
      <p className="m-0 mb-3">
        {onKeep
          ? text('write.conflictText', { time })
          : text(conflict.record ? 'submission.againText' : 'conflict.text', { name, time })}
      </p>
      <CopyText content={content}>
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
      <CopyText content={content} />
    </div>
  );
}

/** What can only be done by Torgny, with the address to write to. */
export function MailToTorgny({
  about,
  testId,
}: {
  about: 'write.askForChange' | 'write.askToRemove' | 'write.oncePublic';
  testId: string;
}) {
  const { text } = useTexts();
  return (
    <p className="m-0 text-base font-medium" data-testid={testId}>
      {text(about)}{' '}
      <a href={`mailto:${CONTACT_EMAIL}`} className="wrap-anywhere">
        {CONTACT_EMAIL}
      </a>
    </p>
  );
}

function PictureToRead({
  picture: { src, alt, caption, credit },
}: {
  picture: { src: string; alt: string; caption?: string; credit?: string };
}) {
  const words = [caption, credit].filter(Boolean).join(' ');
  return (
    <figure className="m-0 flex flex-col gap-1.5" data-testid="picture-to-read">
      <ToolPicture
        src={src}
        alt={alt}
        className="max-h-120 min-h-10 max-w-full self-start border-2 border-border bg-surface-muted object-contain"
      />
      {words && (
        <figcaption className="text-meta font-medium wrap-anywhere text-text-muted">
          {words}
        </figcaption>
      )}
    </figure>
  );
}

/** The pictures of a text, and what is written between them. */
function withPictures(body: string): (string | Extract<BodyBlock, { kind: 'figure' }>)[] {
  const parts: ReturnType<typeof withPictures> = [];
  for (const block of body.split(/\n\s*\n/)) {
    const [figure] = parseArticleBody(block);
    if (figure?.kind === 'figure') parts.push(figure);
    else if (typeof parts.at(-1) === 'string') parts.push(`${parts.pop() as string}\n\n${block}`);
    else parts.push(block);
  }
  return parts;
}

type ToRead = Written &
  Pick<ArticleContent, 'leadImageUrl' | 'leadImageAlt' | 'leadImageCredit'> & { language: string };

/** A text to read, as it was written and not as the page is laid out for readers. */
export function TextToRead({ content }: { content: ToRead }) {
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
      {isImageAddress(content.leadImageUrl) && (
        <PictureToRead
          picture={{
            src: content.leadImageUrl,
            alt: content.leadImageAlt,
            credit: content.leadImageCredit,
          }}
        />
      )}
      {withPictures(content.body).map((part, index) =>
        typeof part === 'string' ? (
          <AnalysisText key={index} body={part} headingLevel={3} />
        ) : (
          <PictureToRead key={index} picture={part} />
        ),
      )}
    </div>
  );
}

type TextTimes = Pick<
  OwnText,
  'state' | 'savedAt' | 'publishAt' | 'record' | 'deleteOn' | 'takenDownAt'
>;

/** When a contributor's text came to stand where it does, and the day that a declined one is deleted. */
export function TextTime({ of }: { of: TextTimes }) {
  const { text, moment } = useTexts();
  const { formatDate } = useLanguage();
  const { state, savedAt, publishAt, record, deleteOn, takenDownAt } = of;
  switch (state) {
    case 'draft':
      // It waited when the access was removed, and that has been given back since (leaving BR2.3).
      if (record?.kind === 'access_removed') {
        return text('write.last.access_removed', { time: moment(record.at) });
      }
      if (takenDownAt) {
        const kind = record?.kind === 'time_cancelled' ? record.kind : 'taken_down';
        return text(`write.last.${kind}`, { time: moment(takenDownAt) });
      }
      return text('write.savedAt', { time: moment(savedAt) });
    case 'waiting':
      return text('write.submittedAt', { time: moment(savedAt) });
    case 'returned':
    case 'declined':
      return [
        text(`write.last.${state}`, { time: moment(record?.at ?? savedAt) }),
        deleteOn && text('write.deletedOn', { date: formatDate(deleteOn) }),
      ]
        .filter(Boolean)
        .join(' · ');
    case 'scheduled':
    case 'published':
      return text(`write.last.${state}`, { time: moment(publishAt ?? savedAt) });
  }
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

/** Where a change to a published text is, beside where the text is (US-0211 FR5.3). */
export function ChangeLabel({ state }: { state: ChangeState }) {
  const { text } = useTexts();
  return <AttentionLabel testId="change-state">{text(`change.state.${state}`)}</AttentionLabel>;
}
