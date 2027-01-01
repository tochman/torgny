import { useCallback, useState } from 'react';
import { useLanguage } from '../i18n/language';
import { ok } from '../domain/article';
import { previewRemoval, removeAccess } from '../resources/accessResource';
import type { Access, RemovalPreview } from './contributorModel';
import { Dialog } from './Dialog';
import { useSession } from './sessionContext';
import { useTexts } from './texts';
import { Button, LoadError } from './ui';
import { useLoaded } from './useLoaded';

/** What the list says afterwards. unknown: no answer came. */
export type RemovalResult = 'removed' | 'changed' | 'unknown';

/** What happens to a person's texts, one line for each kind (leaving BR1.2). */
function useConsequences(): (preview: RemovalPreview) => string[] {
  const { text } = useTexts();
  const { formatDate } = useLanguage();
  return (preview) => {
    const date = formatDate(preview.deleteOn);
    type Counted =
      'takeBack' | 'delete' | 'keep' | 'declined' | 'published' | 'scheduled' | 'written';
    const line = (what: Counted, count: number) =>
      count > 0 && text(`remove.${what}${count === 1 ? 'One' : 'Many'}`, { count, date });
    const { published, scheduled, toKeep } = preview;
    const live = [line('published', published), line('scheduled', scheduled)].filter(Boolean);
    return [
      line('takeBack', preview.toTakeBack),
      line('delete', preview.toDelete),
      line('keep', toKeep),
      preview.unsubmittedChanges &&
        text(toKeep === 1 ? 'remove.changesOne' : 'remove.changesMany', { date }),
      // Changes to texts that stay as they are (US-0211 FR4.5).
      line('written', preview.changes ?? 0),
      line('declined', preview.declined),
      live.length > 0 &&
        text((scheduled || published) === 1 ? 'remove.untouchedOne' : 'remove.untouchedMany', {
          which: live.join(` ${text('remove.and')} `),
        }),
    ].filter((words) => words !== false);
  };
}

/** Asks before somebody's access, or an invitation, is removed, and says what happens to the texts (US6.1). */
export function RemoveAccessDialog({
  person: { contributorId, name, state },
  onDone,
  onClose,
}: {
  person: Pick<Access, 'contributorId' | 'name' | 'state'>;
  onDone: (result: RemovalResult) => void;
  onClose: () => void;
}) {
  const { text } = useTexts();
  const { run } = useSession();
  const consequences = useConsequences();
  const [working, setWorking] = useState(false);
  const request = useCallback(async () => {
    const answer = await previewRemoval(contributorId);
    return answer.ok ? ok({ preview: answer.data }) : answer;
  }, [contributorId]);
  const { data, error, reload } = useLoaded(request);
  const isInvited = state === 'invited';
  const preview = data?.preview;
  const lines = preview ? consequences(preview) : [];
  if (isInvited && preview?.hasProfile && !preview.termsAccepted) {
    lines.push(text('remove.profileFree'));
  }
  if (!isInvited && preview && lines.length === 0) lines.push(text('remove.noTexts', { name }));

  const remove = async () => {
    if (!data || working) return;
    setWorking(true);
    const result = await run(removeAccess(contributorId));
    if (!result.ok) return onDone('unknown');
    onDone(result.data === 'removed' ? 'removed' : 'changed');
  };

  return (
    <Dialog
      title={text(isInvited ? 'remove.titleInvited' : 'remove.title', { name })}
      onClose={working ? undefined : onClose}
      startAtTitle
      testId="remove-access-dialog"
    >
      <p className="m-0 text-md font-medium">
        {text(isInvited ? 'remove.textInvited' : 'remove.text', { name })}
      </p>
      {error ? (
        <LoadError title="remove.failed" error={error} onRetry={reload} />
      ) : (
        // One region from the start, so that the numbers are read aloud when they come (leaving NFR5.11).
        <div role="status" className="text-md font-medium" data-testid="remove-consequences">
          {!data && text('remove.loading')}
          {data && !preview && text('access.result.changed')}
          {lines.length > 0 && (
            <ul className="m-0 flex list-disc flex-col gap-2 pl-5">
              {lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          aria-disabled={working}
          onClick={() => !working && onClose()}
          testId="remove-cancel"
        >
          {text('tool.cancel')}
        </Button>
        {/* Not disabled: that would take the keyboard's place on the page. */}
        <Button
          look="primary"
          aria-disabled={!preview || working}
          onClick={() => preview && void remove()}
          testId="remove-confirm"
        >
          {text(
            working ? 'remove.working' : isInvited ? 'remove.confirmInvited' : 'remove.confirm',
          )}
        </Button>
      </div>
    </Dialog>
  );
}
