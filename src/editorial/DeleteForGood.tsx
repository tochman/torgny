import { useState } from 'react';
import { deleteArticle } from '../resources/editorialResource';
import { ConfirmDialog, ReasonField } from './Dialog';
import type { Conflict, ContributorState, StateChanged } from './model';
import { useSession } from './sessionContext';
import { type TextKey, useTexts } from './texts';
import { Button, Message } from './ui';

export interface DeleteForGoodProps {
  article: {
    id: string;
    revision: number;
    headline: string;
    /** Who has a contributor's text. Nothing is deleted if that has changed (leaving BR4.2). */
    contributorState?: ContributorState;
    /** Only while the contributor has access, and so loses the text. */
    writer?: string;
  };
  disabled?: boolean;
  onDeleted: (imagesLeft: boolean) => void;
  /** Somebody has done something with it since the page was opened. It is said here too that nothing was deleted. */
  onConflict: (answer: Conflict | StateChanged) => void;
  onWorking?: (working: boolean) => void;
}

/** The question and the button for an administrator who deletes an article for good (US-0612 FR4, leaving BR4.1). */
export function DeleteForGood({
  article: { id, revision, headline, contributorState, writer },
  disabled = false,
  onDeleted,
  onConflict,
  onWorking,
}: DeleteForGoodProps) {
  const { text } = useTexts();
  const { run } = useSession();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState('');
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<TextKey | null>(null);

  const work = (now: boolean) => {
    setWorking(now);
    onWorking?.(now);
  };
  const remove = async () => {
    setAsking(false);
    work(true);
    const result = await run(deleteArticle(id, revision, reason.trim(), contributorState));
    work(false);
    if (!result.ok) return setMessage('removal.failed');
    switch (result.data.outcome) {
      case 'done':
        return onDeleted(result.data.imagesLeft);
      case 'conflict':
      case 'state_changed':
        setMessage('delete.changed');
        return onConflict(result.data);
      case 'not_allowed':
        return setMessage('delete.notAllowed');
      case 'not_archived':
        return setMessage('delete.notArchived');
      case 'not_found':
        return setMessage('removal.failed');
    }
  };

  const question = [
    text('delete.text', { headline }),
    writer && text('delete.forContributor', { name: writer }),
  ];
  return (
    <div className="flex flex-col gap-3">
      <Button
        disabled={disabled || working}
        onClick={() => {
          setReason('');
          setMessage(null);
          setAsking(true);
        }}
        testId="article-delete"
        className="self-start"
      >
        {text('delete.button')}
      </Button>
      {working && (
        <Message kind="info" testId="delete-working">
          {text('publish.working')}
        </Message>
      )}
      {message && (
        <Message kind="error" testId="delete-message">
          {text(message)}
        </Message>
      )}
      {asking && (
        <ConfirmDialog
          title={text('delete.title')}
          text={question.filter(Boolean).join(' ')}
          confirmLabel={text('delete.button')}
          onCancel={() => setAsking(false)}
          onConfirm={() => void remove()}
        >
          <ReasonField value={reason} onChange={setReason} />
        </ConfirmDialog>
      )}
    </div>
  );
}
