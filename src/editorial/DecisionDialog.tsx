import { type FormEvent, useState } from 'react';
import { decideOnText } from '../resources/accessResource';
import { Dialog } from './Dialog';
import { useFieldErrors } from './fieldProblems';
import type { Conflict, EditorialArticle, Problem, StateChanged, Submission } from './model';
import { useSession } from './sessionContext';
import { useTexts } from './texts';
import { Button, Field, Message, textareaClass } from './ui';

export type Decision = 'return' | 'decline';

/** As in the database. */
const MAX_COMMENT = 2000;

export interface DecisionDialogProps {
  kind: Decision;
  /** As it is stored: what is decided about is what the contributor gets. */
  article: EditorialArticle;
  submission: Submission;
  /** Kept by the page, so that it is still there when the dialog is opened again. */
  comment: string;
  onComment: (comment: string) => void;
  onClose: () => void;
  onDone: () => void;
  /** Nothing was decided: the text has been changed, or somebody else was first. */
  onRefused: (answer: Conflict | StateChanged) => void;
}

/** sent: there is an answer, and the page shows it. missing: the comment. failed: it can be sent again. */
export type CommentResult = 'sent' | 'missing' | 'failed';

/** Asks for the comment to a contributor that goes with a decision, also about a change to a published text (US-0211). */
export function CommentDialog({
  title,
  about,
  more,
  name,
  confirm,
  comment,
  onComment,
  onClose,
  send,
}: {
  title: string;
  /** What the decision means. */
  about: string;
  more?: string;
  /** The contributor, who reads the comment. */
  name: string;
  confirm: string;
  /** Kept by the page, so that it is still there when the dialog is opened again. */
  comment: string;
  onComment: (comment: string) => void;
  onClose: () => void;
  /** Sends the decision, and leaves the dialog when it is made. */
  send: (comment: string) => Promise<CommentResult>;
}) {
  const { text } = useTexts();
  const [working, setWorking] = useState(false);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [failed, setFailed] = useState(false);
  const errorsOf = useFieldErrors(problems);

  const refuse = (reason: string) => {
    setProblems([{ field: 'comment', reason }]);
    document.getElementById('field-comment')?.focus();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (working) return;
    setProblems([]);
    setFailed(false);
    const written = comment.trim();
    if (!written) return refuse('missing');
    if ([...written].length > MAX_COMMENT) return refuse('too_long');
    setWorking(true);
    const result = await send(written);
    setWorking(false);
    if (result === 'missing') refuse('missing');
    setFailed(result === 'failed');
  };

  return (
    <Dialog
      title={title}
      onClose={working ? undefined : onClose}
      startAtTitle
      testId="decision-dialog"
    >
      <form
        onSubmit={(event) => void submit(event)}
        noValidate
        className="flex flex-col gap-4.5 text-base font-medium"
      >
        <p className="m-0">{about}</p>
        {more && (
          <p className="m-0" data-testid="decision-changes">
            {more}
          </p>
        )}
        <Field
          label={text('decide.comment', { name })}
          name="comment"
          hint={text('decide.commentHint', { name })}
          errors={errorsOf('comment')}
        >
          {(control) => (
            <textarea
              {...control}
              rows={6}
              value={comment}
              onChange={(event) => {
                onComment(event.target.value);
                setProblems([]);
              }}
              className={textareaClass}
              data-testid="decision-comment"
            />
          )}
        </Field>
        {failed && (
          <Message kind="error" testId="decision-failed">
            {text('decide.failed')}
          </Message>
        )}
        <div className="flex flex-wrap gap-3">
          <Button
            aria-disabled={working}
            onClick={() => !working && onClose()}
            testId="decision-cancel"
          >
            {text('tool.cancel')}
          </Button>
          <Button type="submit" look="primary" aria-disabled={working} testId="decision-send">
            {working ? text('decide.sending') : confirm}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** Returns a submitted text to its contributor, or declines it for good, with a comment (US4.3, US4.4). */
export function DecisionDialog({
  kind,
  article,
  submission: { contributorName: name, changed, oncePublic },
  onDone,
  onRefused,
  ...dialog
}: DecisionDialogProps) {
  const { text } = useTexts();
  const { run } = useSession();
  const declines = oncePublic ? 'decide.declineOncePublic' : 'decide.declineText';

  const send = async (comment: string): Promise<CommentResult> => {
    const result = await run(decideOnText(kind, article.id, article.revision, comment));
    // After a lost answer it can be sent again: the same decision twice is one (decisions BR1.4).
    if (!result.ok) return 'failed';
    switch (result.data.outcome) {
      case 'done':
        onDone();
        return 'sent';
      case 'comment_missing':
        return 'missing';
      case 'conflict':
      case 'state_changed':
        onRefused(result.data);
        return 'sent';
      case 'not_found':
        return 'failed';
    }
  };

  return (
    <CommentDialog
      {...dialog}
      title={text(kind === 'return' ? 'decide.returnTitle' : 'decide.declineTitle', { name })}
      about={text(kind === 'return' ? 'decide.returnText' : declines, { name })}
      more={changed ? text('decide.changes') : undefined}
      name={name}
      confirm={text(`submission.${kind}`)}
      send={send}
    />
  );
}
