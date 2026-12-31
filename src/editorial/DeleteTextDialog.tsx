import { useState } from 'react';
import { deleteOwnText, getOwnText } from '../resources/contributorResource';
import type { OwnText } from './contributorModel';
import { Dialog } from './Dialog';
import { useSession } from './sessionContext';
import { type TextKey, useTexts } from './texts';
import { Button, Message } from './ui';

export interface DeleteTextDialogProps {
  own: OwnText;
  onDeleted: () => void;
  /** It is not a draft any more, or readers have seen it. With the text as it is now, if that is known. */
  onChanged: (now: OwnText) => void;
  /** Shows the version that was saved somewhere else. */
  onLoad: () => void;
  onClose: () => void;
}

/** Asks before a contributor's own text is deleted for good, and deletes it (US2.5). */
export function DeleteTextDialog({
  own,
  onDeleted,
  onChanged,
  onLoad,
  onClose,
}: DeleteTextDialogProps) {
  const { text } = useTexts();
  const { run, contributorId = '' } = useSession();
  const [working, setWorking] = useState(false);
  const [failure, setFailure] = useState<TextKey | null>(null);

  /** What became of it, when no answer came (pictures BR6.4). */
  const look = async () => {
    const now = await run(getOwnText(own.id));
    if (now.ok && now.data === null) return onDeleted();
    setFailure(now.ok ? 'write.notDeleted' : 'write.deleteNoAnswer');
  };

  const send = async () => {
    const result = await run(deleteOwnText(contributorId, own.id, own.revision));
    if (!result.ok) return result.error === 'network' ? look() : setFailure('write.notDeleted');
    switch (result.data.outcome) {
      case 'deleted':
      case 'not_found':
        return onDeleted();
      case 'conflict':
        return setFailure('write.deleteConflict');
      case 'state_changed':
        return onChanged(result.data.text);
      case 'once_public':
        return onChanged({ ...own, oncePublic: true });
    }
  };

  const remove = async () => {
    if (working) return;
    setFailure(null);
    setWorking(true);
    await send();
    setWorking(false);
  };

  const headline = own.content.headline || text('write.noHeadline');
  return (
    <Dialog
      title={text('write.deleteTitle', { headline })}
      // Nobody should leave without knowing whether it is deleted.
      onClose={() => !working && onClose()}
      startAtTitle
      testId="delete-dialog"
    >
      <p className="m-0 text-md font-medium">{text('write.deleteText')}</p>
      {failure && (
        <Message kind="error" testId="delete-failed">
          {text(failure)}
        </Message>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          aria-disabled={working}
          onClick={() => !working && onClose()}
          testId="delete-cancel"
        >
          {text('tool.cancel')}
        </Button>
        {failure === 'write.deleteConflict' ? (
          <Button look="primary" onClick={onLoad} testId="delete-load">
            {text('conflict.load')}
          </Button>
        ) : (
          <Button
            look="primary"
            aria-disabled={working}
            onClick={() => void remove()}
            testId="delete-confirm"
          >
            {text(working ? 'write.deleting' : 'write.deleteConfirm')}
          </Button>
        )}
      </div>
    </Dialog>
  );
}
