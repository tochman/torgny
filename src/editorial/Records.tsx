// What has been decided about a contributor's text (US-0201).
import { useCallback } from 'react';
import { ok } from '../domain/article';
import { getRecords } from '../resources/accessResource';
import { Dialog } from './Dialog';
import type { ReviewRecord } from './model';
import { useTexts } from './texts';
import { Button, LoadError, Loading } from './ui';
import { useLoaded } from './useLoaded';
import { useRecordText } from './useRecordText';

/** A comment as it was written. It can be in any language, so it is not marked with one. */
export function Comment({ children }: { children: string }) {
  return (
    <p
      className="m-0 text-base font-medium break-words whitespace-pre-wrap"
      data-testid="record-comment"
    >
      {children}
    </p>
  );
}

/** Every submission and decision, the oldest first (decisions BR3.1). */
export function Records({ records }: { records: ReviewRecord[] }) {
  const textOf = useRecordText();
  return (
    <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
      {records.map((record) => (
        <li
          key={record.id}
          className="flex flex-col gap-1 border-l-4 border-border pl-3"
          data-testid="record"
        >
          <span className="text-base font-bold break-words">{textOf(record)}</span>
          {record.comment && <Comment>{record.comment}</Comment>}
        </li>
      ))}
    </ol>
  );
}

/** The decisions about a text that has left the list. The text itself is not shown (decisions BR3.3). */
export function RecordsDialog({
  id,
  headline,
  onClose,
}: {
  id: string;
  /** Left out when it is not known. */
  headline?: string;
  onClose: () => void;
}) {
  const { text } = useTexts();
  const request = useCallback(async () => {
    const answer = await getRecords(id);
    return answer.ok ? ok(answer.data?.records ?? []) : answer;
  }, [id]);
  const { data: records, error, reload } = useLoaded(request);
  return (
    <Dialog
      title={headline ? text('records.dialog', { headline }) : text('records.title')}
      onClose={onClose}
      startAtTitle
      testId="records-dialog"
    >
      {error && <LoadError title="records.failed" error={error} onRetry={reload} />}
      {!records && !error && <Loading />}
      {records?.length === 0 && <p className="m-0">{text('records.none')}</p>}
      {records && <Records records={records} />}
      <Button onClick={onClose} testId="records-close" className="self-start">
        {text('tool.close')}
      </Button>
    </Dialog>
  );
}
