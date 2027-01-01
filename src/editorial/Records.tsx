// What has been decided about a contributor's text (US-0201).
import { useCallback } from 'react';
import { ok } from '../domain/article';
import { getRecords } from '../resources/accessResource';
import { Dialog } from './Dialog';
import type { ChangeRecord, ReviewRecord } from './model';
import { useTexts } from './texts';
import { Button, LoadError, Loading } from './ui';
import { useLoaded } from './useLoaded';
import { useChangeRecordText, useRecordText } from './useRecordText';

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

/** Every submission and decision, also about changes to the published text, the oldest first (decisions BR3.1). */
export function Records({
  records = [],
  changes = [],
}: {
  records?: ReviewRecord[];
  changes?: ChangeRecord[];
}) {
  const textOf = useRecordText();
  const changeTextOf = useChangeRecordText();
  const all = [
    ...records.map((record) => ({ ...record, key: `text-${record.id}`, said: textOf(record) })),
    ...changes.map((record) => ({
      ...record,
      key: `change-${record.id}`,
      said: changeTextOf(record),
    })),
  ].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  return (
    <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
      {all.map((record) => (
        <li
          key={record.key}
          className="flex flex-col gap-1 border-l-4 border-border pl-3"
          data-testid="record"
        >
          <span className="text-base font-bold break-words">{record.said}</span>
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
    return answer.ok
      ? ok({ records: answer.data?.records ?? [], changes: answer.data?.changes ?? [] })
      : answer;
  }, [id]);
  const { data, error, reload } = useLoaded(request);
  return (
    <Dialog
      title={headline ? text('records.dialog', { headline }) : text('records.title')}
      onClose={onClose}
      startAtTitle
      testId="records-dialog"
    >
      {error && <LoadError title="records.failed" error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && data.records.length + data.changes.length === 0 && (
        <p className="m-0">{text('records.none')}</p>
      )}
      {data && <Records {...data} />}
      <Button onClick={onClose} testId="records-close" className="self-start">
        {text('tool.close')}
      </Button>
    </Dialog>
  );
}
