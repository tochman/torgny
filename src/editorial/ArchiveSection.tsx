import { useState } from 'react';
import { archiveArticle, getEditorialArticle } from '../resources/editorialResource';
import { ConfirmDialog, ReasonField } from './Dialog';
import type { Conflict, EditorialArticle } from './model';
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
  onConflict: (conflict: Conflict) => void;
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
    if (!result.ok) return setMessage({ kind: 'error', key: 'archive.failed' });
    const answer = result.data;
    switch (answer.outcome) {
      case 'done':
        return onChanged(answer.article);
      case 'conflict':
        return onConflict(answer);
      case 'already_archived': {
        const now = await run(getEditorialArticle(current.id));
        if (now.ok && now.data) onChanged(now.data);
        return setMessage({ kind: 'info', key: 'archive.already' });
      }
      case 'not_yet':
        return setMessage({ kind: 'error', key: 'publish.notYet' });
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

  const warning: TextKey =
    article.state === 'published'
      ? 'archive.textLive'
      : article.state === 'scheduled'
        ? 'archive.textScheduled'
        : 'archive.text';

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
      <p className="m-0 text-meta font-medium text-text-muted">{text('section.removeHint')}</p>
      {working && (
        <Message kind="info" testId="archive-working">
          {text('publish.working')}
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
          text={text(warning)}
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
