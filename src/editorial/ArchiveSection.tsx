import { useState } from 'react';
import { archiveArticle, getEditorialArticle } from '../resources/editorialResource';
import { ConfirmDialog, ReasonField } from './Dialog';
import type { Conflict, EditorialArticle, StateChanged } from './model';
import { useSession } from './sessionContext';
import { type TextKey, useTexts } from './texts';
import { Button, Message } from './ui';

export interface ArchiveSectionProps {
  article: EditorialArticle;
  hasUnsaved: boolean;
  /** Something is being saved or published: nothing can be archived meanwhile. */
  busy: boolean;
  /** Saves what is written. Null when that did not work; the page then says why. */
  save: () => Promise<EditorialArticle | null>;
  /** The article as it is after the archive, which replaces what is on the page. */
  onChanged: (article: EditorialArticle) => void;
  onConflict: (conflict: Conflict | StateChanged) => void;
  onWorking: (working: boolean) => void;
}

/**
 * Archiving, apart from the ordinary actions at the bottom of the side column (US-0613 FR3.6). It
 * saves what is written, then archives exactly that. A public article is taken off the site in the
 * same step (US-0612 FR1). The page then shows the article as archived.
 */
export function ArchiveSection({
  article,
  hasUnsaved,
  busy,
  save,
  onChanged,
  onConflict,
  onWorking,
}: ArchiveSectionProps) {
  const { text } = useTexts();
  const { run } = useSession();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState('');
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; key: TextKey } | null>(null);

  const archive = async () => {
    const current = hasUnsaved ? await save() : article;
    if (!current) return;
    const result = await run(archiveArticle(current.id, current.revision, reason.trim()));
    if (!result.ok) {
      if (result.error !== 'network') return setMessage({ kind: 'error', key: 'archive.failed' });
      // The answer was lost, perhaps not the change: look before anybody tries again (after NFR7.78).
      const now = await run(getEditorialArticle(current.id));
      if (!now.ok) return setMessage({ kind: 'error', key: 'publish.unknown' });
      if (now.data?.archived) return onChanged(now.data);
      if (!now.data && article.submission) {
        // Editors do not have the text any more, so its contributor has gone on with it.
        return onConflict({ outcome: 'state_changed', contributorState: 'working' });
      }
      return setMessage({ kind: 'error', key: 'archive.failed' });
    }
    const answer = result.data;
    switch (answer.outcome) {
      case 'done':
        return onChanged(answer.article);
      case 'conflict':
      case 'state_changed':
        return onConflict(answer);
      case 'already_archived': {
        const now = await run(getEditorialArticle(current.id));
        if (now.ok && now.data) onChanged(now.data);
        return setMessage({ kind: 'info', key: 'archive.already' });
      }
      default:
        return setMessage({ kind: 'error', key: 'archive.failed' });
    }
  };

  const act = async () => {
    setAsking(false);
    setMessage(null);
    setWorking(true);
    onWorking(true);
    await archive();
    setWorking(false);
    onWorking(false);
  };

  const { state, submission } = article;
  const warnings = [
    text(
      state === 'published'
        ? 'archive.textLive'
        : state === 'scheduled'
          ? 'archive.textScheduled'
          : 'archive.text',
    ),
  ];
  // A contributor's text is also taken down, or loses its time, in the same step (after BR3.5).
  if (submission && state !== 'draft') {
    if (submission.hasAccess) {
      warnings.push(text('takeDown.text', { name: submission.contributorName }));
    }
    if (article.hasChanges || hasUnsaved) warnings.push(text('takeDown.changes'));
  }

  return (
    <section
      aria-labelledby="remove-title"
      className="flex flex-col gap-3 border-2 border-dashed border-status-note p-4.5"
      data-testid="archive-section"
    >
      <h2 id="remove-title" className="m-0 text-lg font-extrabold text-status-note">
        {text('section.remove')}
      </h2>
      <Button
        disabled={busy || working}
        onClick={() => {
          setReason('');
          setAsking(true);
        }}
        testId="publish-archive"
        className="self-start"
      >
        {text('archive.button')}
      </Button>
      {/* A contributor's text that has been public can be deleted at once, with a button of its own. */}
      {!submission?.canDelete && (
        <p className="m-0 text-meta font-medium text-text-muted">{text('section.removeHint')}</p>
      )}
      {working && (
        <Message kind="info" testId="archive-working">
          {text(submission ? 'archive.working' : 'publish.working')}
        </Message>
      )}
      {message && (
        <Message kind={message.kind} testId="archive-message">
          {text(message.key)}
        </Message>
      )}
      {asking && (
        <ConfirmDialog
          title={text('archive.title')}
          text={warnings.join(' ')}
          confirmLabel={text('archive.button')}
          onCancel={() => setAsking(false)}
          onConfirm={() => void act()}
        >
          <ReasonField value={reason} onChange={setReason} />
        </ConfirmDialog>
      )}
    </section>
  );
}
