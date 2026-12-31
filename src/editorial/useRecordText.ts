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
    // Without a person it was the night, when an invitation had not been used for a year (leaving BR3.6).
    const isUnused = kind === 'access_removed' && by === undefined;
    return text(`record.${isPublic ? 'published' : isUnused ? 'access_unused' : kind}`, {
      name: by ?? text('conflict.somebody'),
      time: moment(at),
      publishAt: moment(publishAt ?? ''),
    });
  };
}
