import { useCallback, useEffect, useRef, useState } from 'react';
import { getOwnChange } from '../resources/contributorResource';
import type { ChangeSummary, OwnText } from './contributorModel';
import { DeleteChangeDialog } from './DeleteChangeDialog';
import { useTexts } from './texts';
import { Button, LoadError, Loading, Message } from './ui';
import { useLoaded } from './useLoaded';
import { CopyText, TextToRead } from './WritingParts';

/**
 * A change to a text that is not public any more. It cannot be submitted, but it can be read, copied and deleted
 * (US-0211 FR4.4).
 */
export function KeptChange({
  own: { id, state, takenDownAt, content },
  summary,
}: {
  own: OwnText;
  summary: ChangeSummary;
}) {
  const { text, moment } = useTexts();
  const request = useCallback(() => getOwnChange(id), [id]);
  const { data, error, reload } = useLoaded(request);
  const [reading, setReading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);
  const message = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The button that was used is gone.
    if (isDeleted) message.current?.focus();
  }, [isDeleted]);

  if (isDeleted) {
    return (
      <div ref={message} tabIndex={-1} className="focus:outline-none">
        <Message kind="info" testId="change-deleted">
          {text('change.deleted')}
        </Message>
      </div>
    );
  }
  const change = data?.outcome === 'done' ? data.page.change : null;
  return (
    <section
      aria-labelledby="kept-title"
      className="flex flex-col gap-3 border-2 border-ink bg-paper p-4.5 text-base font-medium"
      data-testid="kept-change"
    >
      <h2 id="kept-title" className="m-0 text-2xl font-black">
        {text(summary.closed ? 'change.keptTitle' : 'change.titleWaiting')}
      </h2>
      <p className="m-0 max-w-200">
        {summary.closed
          ? text('change.keptClosed', { time: moment(summary.at) })
          : text('change.keptOther')}
        {summary.closed && state === 'draft' && takenDownAt && ` ${text('change.keptDraft')}`}
      </p>
      {error && <LoadError title="change.failed" error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {change && (
        <>
          <CopyText content={change.content} label="change.copy">
            <Button
              aria-expanded={reading}
              onClick={() => setReading(!reading)}
              testId="read-change"
            >
              {text('change.read')}
            </Button>
            <Button onClick={() => setDeleting(true)} testId="delete-change">
              {text('change.deleteIt')}
            </Button>
          </CopyText>
          {reading && <TextToRead content={{ ...change.content, language: content.language }} />}
        </>
      )}
      {deleting && change && (
        <DeleteChangeDialog
          id={id}
          revision={change.revision}
          isPublic={false}
          onDeleted={() => setIsDeleted(true)}
          onChanged={() => {
            setDeleting(false);
            reload();
          }}
          onClose={() => setDeleting(false)}
        />
      )}
    </section>
  );
}
