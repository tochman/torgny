import { useState } from 'react';
import { deleteOwnChange, getOwnChange } from '../resources/contributorResource';
import { Dialog } from './Dialog';
import { useSession } from './sessionContext';
import { type TextKey, useTexts } from './texts';
import { Button, Message } from './ui';

/** Asks before a contributor's change to a published text is deleted, and deletes it. The text stays (US-0211 FR1.5). */
export function DeleteChangeDialog({
  id,
  revision,
  isPublic,
  onDeleted,
  onChanged,
  onClose,
}: {
  id: string;
  revision: number;
  isPublic: boolean;
  onDeleted: () => void;
  /** Nothing was deleted: the change is another one than when it was asked. */
  onChanged: () => void;
  onClose: () => void;
}) {
  const { text } = useTexts();
  const { run, recheck, contributorId = '' } = useSession();
  const [working, setWorking] = useState(false);
  const [failure, setFailure] = useState<TextKey | null>(null);

  const send = async () => {
    const result = await run(deleteOwnChange(contributorId, id, revision));
    if (!result.ok) {
      // What became of it, when no answer came.
      const now = result.error === 'network' ? await run(getOwnChange(id)) : null;
      if (now?.ok && now.data.outcome === 'done' && !now.data.page.change) return onDeleted();
      return setFailure(now && !now.ok ? 'change.deleteNoAnswer' : 'change.notDeleted');
    }
    switch (result.data.outcome) {
      case 'deleted':
      case 'not_found':
        return onDeleted();
      case 'conflict':
      case 'state_changed':
        return onChanged();
      case 'terms_required':
        await recheck();
        return setFailure('change.notDeleted');
      default:
        return setFailure('change.notDeleted');
    }
  };
  const remove = async () => {
    if (working) return;
    setFailure(null);
    setWorking(true);
    await send();
    setWorking(false);
  };

  return (
    <Dialog
      title={text('change.deleteTitle')}
      // Nobody should leave without knowing whether it is deleted.
      onClose={() => !working && onClose()}
      startAtTitle
      testId="delete-change-dialog"
    >
      <p className="m-0 text-md font-medium">
        {text(isPublic ? 'change.deleteText' : 'change.deleteKeptText')}
      </p>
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
        <Button
          look="primary"
          aria-disabled={working}
          onClick={() => void remove()}
          testId="delete-confirm"
        >
          {text(working ? 'write.deleting' : 'change.delete')}
        </Button>
      </div>
    </Dialog>
  );
}
