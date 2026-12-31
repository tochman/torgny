import type { ReviewRecord } from './model';
import { useTexts } from './texts';

/** What was done with a contributor's text, by whom and when, in one sentence (US-0201). */
export function useRecordText(): (record: ReviewRecord) => string {
  const { text, moment } = useTexts();
  return ({ kind, at, by, publishAt }) => {
    // Publishing at once is recorded like setting a time, but the time has then come.
    const isPublic =
      (kind === 'accepted' || kind === 'time_changed') &&
      publishAt !== undefined &&
      Date.parse(publishAt) <= Date.parse(at);
    return text(`record.${isPublic ? 'published' : kind}`, {
      name: by ?? text('conflict.somebody'),
      time: moment(at),
      publishAt: moment(publishAt ?? ''),
    });
  };
}
