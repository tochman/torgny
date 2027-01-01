// What the article page has only for a text that a contributor has submitted (US-0201).
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link } from 'react-router-dom';
import { useT } from '../i18n/language';
import { ContributorDialog } from './ContributorDialog';
import { type Decision, DecisionDialog, type DecisionDialogProps } from './DecisionDialog';
import { fieldId } from './fieldProblems';
import type { ArticleContent, EditorialContributor, ReviewRecord, Submission } from './model';
import { INBOX_PATH } from './paths';
import { Records } from './Records';
import { useTexts } from './texts';
import { Button, Message } from './ui';
import { useRecordText } from './useRecordText';
import { CopyText } from './WritingParts';

/** Who wrote the text, what they suggest, what was decided before, and whether they lack a profile. */
export function SubmissionPanel({
  submission,
  onProfileSaved,
}: {
  submission: Submission;
  onProfileSaved: (profile: EditorialContributor) => void;
}) {
  const t = useT();
  const { text, moment } = useTexts();
  const [writing, setWriting] = useState(false);
  const { contributorId, suggestedFormat, suggestedSection } = submission;
  const name = submission.contributorName || text('person.former');
  const suggestions = [
    suggestedFormat && t(`format.${suggestedFormat}`),
    suggestedSection && t(`section.${suggestedSection}`),
  ].filter(Boolean);
  const section = useRef<HTMLElement>(null);
  return (
    <section
      ref={section}
      tabIndex={-1}
      aria-label={text('inbox.text')}
      className="flex flex-col gap-3 border-2 border-ink bg-paper p-4.5 text-base font-medium break-words focus:outline-none"
      data-testid="submission-panel"
    >
      <p className="m-0 font-extrabold">
        {submission.submittedAt
          ? text('submission.from', { name, time: moment(submission.submittedAt) })
          : name}
      </p>
      {suggestions.length > 0 && (
        <p className="m-0">
          {text('submission.suggests', { suggestions: suggestions.join(', ') })}
        </p>
      )}
      {submission.profileMissing && (
        <div
          className="flex flex-col gap-2.5 border-2 border-status-note p-3.5"
          data-testid="profile-missing"
        >
          <p className="m-0 font-bold">{text('submission.noProfile', { name })}</p>
          {/* The check before publication leads here (decisions BR2.6). */}
          <Button
            id={fieldId('contributor_id')}
            onClick={() => setWriting(true)}
            testId="write-profile"
            className="self-start"
          >
            {text('submission.writeProfile')}
          </Button>
        </div>
      )}
      {submission.records.length + (submission.changes?.length ?? 0) > 1 && (
        <div className="flex flex-col gap-2.5">
          <h2 className="m-0 text-lg font-extrabold">{text('records.title')}</h2>
          <Records records={submission.records} changes={submission.changes} />
        </div>
      )}
      {writing && (
        <ContributorDialog
          person={{ contributorId, name }}
          onClose={() => setWriting(false)}
          onSaved={(profile) => {
            flushSync(() => {
              setWriting(false);
              onProfileSaved(profile);
            });
            // The button is gone together with the message.
            section.current?.focus();
          }}
        />
      )}
    </section>
  );
}

export interface DecisionButtonsProps extends Pick<
  DecisionDialogProps,
  'article' | 'submission' | 'onRefused'
> {
  onDone: (kind: Decision) => void;
  hasUnsaved: boolean;
  busy: boolean;
  /** Saves what is written. False when that did not work; the page then says why. */
  onSave: () => Promise<boolean>;
  /** Puts back what is stored. */
  onDrop: () => void;
  /** Kept by the page, also while it loads a newer version. */
  comments: Record<Decision, string>;
  onComments: (comments: Record<Decision, string>) => void;
}

/** Return and decline, beside today's ways of publishing (US4.3, US4.4). */
export function DecisionButtons({
  hasUnsaved,
  busy,
  onSave,
  onDrop,
  comments,
  onComments,
  onDone,
  onRefused,
  ...decision
}: DecisionButtonsProps) {
  const { text } = useTexts();
  const [open, setOpen] = useState<Decision | null>(null);
  /** The decision that has to wait, because something is not saved. */
  const [waiting, setWaiting] = useState<Decision | null>(null);
  const buttons = {
    return: useRef<HTMLButtonElement>(null),
    decline: useRef<HTMLButtonElement>(null),
  };

  const choose = (kind: Decision) => {
    if (busy) return;
    if (hasUnsaved) setWaiting(kind);
    else setOpen(kind);
  };
  const go = (kind: Decision) => {
    setWaiting(null);
    setOpen(kind);
  };
  const close = () => {
    const kind = open;
    flushSync(() => setOpen(null));
    if (kind) buttons[kind].current?.focus();
  };

  return (
    <div className="flex flex-col gap-3 border-t-2 border-border pt-4">
      <div className="flex flex-wrap gap-2.5">
        {(['return', 'decline'] as const).map((kind) => (
          <Button
            key={kind}
            ref={buttons[kind]}
            aria-disabled={busy}
            onClick={() => choose(kind)}
            testId={`submission-${kind}`}
          >
            {text(`submission.${kind}`)}
          </Button>
        ))}
      </div>
      {waiting && hasUnsaved && (
        <Message kind="error" testId="decide-unsaved">
          <p className="m-0 mb-3">{text('submission.unsaved')}</p>
          <div className="flex flex-wrap gap-2.5">
            <Button
              aria-disabled={busy}
              onClick={() => {
                if (!busy) void onSave().then((saved) => saved && go(waiting));
              }}
              testId="decide-save"
            >
              {text('edit.save')}
            </Button>
            <Button
              onClick={() => {
                onDrop();
                go(waiting);
              }}
              testId="decide-drop"
            >
              {text('submission.drop')}
            </Button>
          </div>
        </Message>
      )}
      {open && (
        <DecisionDialog
          {...decision}
          kind={open}
          comment={comments[open]}
          onComment={(comment) => onComments({ ...comments, [open]: comment })}
          onClose={close}
          onDone={() => onDone(open)}
          onRefused={(answer) => {
            close();
            onRefused(answer);
          }}
        />
      )}
    </div>
  );
}

/** Somebody else has decided about the text, or the contributor took it back or went on with it (decisions BR1.3). */
export function SomebodyWasFirst({
  record,
  contributorName = '',
  unsaved,
  onLoad,
}: {
  /** Null when the contributor has saved a change in a text that was taken down, which is no decision (after BR4.3). */
  record: ReviewRecord | null;
  contributorName?: string;
  /** What was written and not saved, if there is anything. */
  unsaved: ArticleContent | null;
  /** Only when editors still have the text. */
  onLoad?: () => void;
}) {
  const { text } = useTexts();
  const textOf = useRecordText();
  const load = onLoad && (
    <Button
      onClick={() => (!unsaved || window.confirm(text('conflict.confirm'))) && onLoad()}
      testId="first-load"
    >
      {text('conflict.load')}
    </Button>
  );
  return (
    <Message kind="error" testId="somebody-first">
      <p className="m-0 mb-1.5 text-lg font-black">{text('submission.firstTitle')}</p>
      <p className="m-0 mb-3">
        {record ? textOf(record) : text('held.first', { name: contributorName })}
      </p>
      {unsaved ? (
        <CopyText content={unsaved} label="submission.copy">
          {load}
        </CopyText>
      ) : (
        load
      )}
      <Link to={INBOX_PATH} className="mt-3 inline-block font-bold" data-testid="first-to-inbox">
        {text('submission.toInbox')}
      </Link>
    </Message>
  );
}
