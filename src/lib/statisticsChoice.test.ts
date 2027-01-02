import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  QUESTION_VERSION,
  STATISTICS_STORAGE_KEY,
  readStatisticsChoice,
  saveStatisticsChoice,
  useStatisticsChoice,
} from './statisticsChoice';

const NOW = '2027-01-02T12:00:00.000Z';
const DAY = 24 * 60 * 60 * 1000;
const store = (value: unknown) =>
  window.localStorage.setItem(STATISTICS_STORAGE_KEY, JSON.stringify(value));

describe('the choice about statistics', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(NOW) });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    // Also forgets what could not be stored.
    saveStatisticsChoice('no');
    vi.useRealTimers();
  });

  it.each(['yes', 'no'] as const)(
    'saves a %s with its date and the version of the question, and nothing else (FR2.1)',
    (answer) => {
      saveStatisticsChoice(answer);
      expect(JSON.parse(window.localStorage.getItem(STATISTICS_STORAGE_KEY) ?? '')).toEqual({
        answer,
        date: NOW,
        version: QUESTION_VERSION,
      });
      expect(readStatisticsChoice()?.answer).toBe(answer);
    },
  );

  it('is valid for 12 months, also a no (FR2.4)', () => {
    saveStatisticsChoice('no');
    vi.setSystemTime(Date.parse(NOW) + 365 * DAY - 1);
    expect(readStatisticsChoice()?.answer).toBe('no');
    vi.setSystemTime(Date.parse(NOW) + 365 * DAY);
    expect(readStatisticsChoice()).toBeUndefined();
  });

  it.each([
    [
      'another version of the question',
      { answer: 'yes', date: NOW, version: QUESTION_VERSION + 1 },
    ],
    [
      'a date in the future',
      { answer: 'yes', date: '2027-01-03T12:00:00Z', version: QUESTION_VERSION },
    ],
    ['a broken date', { answer: 'yes', date: 'i dag', version: QUESTION_VERSION }],
    ['another answer', { answer: 'kanske', date: NOW, version: QUESTION_VERSION }],
    ['nothing', null],
  ])('is no choice with %s (FR2.4)', (_, value) => {
    store(value);
    expect(readStatisticsChoice()).toBeUndefined();
  });

  it('is no choice when the browser has something that is not JSON', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    window.localStorage.setItem(STATISTICS_STORAGE_KEY, '{yes');
    expect(readStatisticsChoice()).toBeUndefined();
    expect(warn).toHaveBeenCalledOnce();
  });

  it('is valid while the page is open when nothing can be saved (FR2.5)', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    const { result } = renderHook(() => useStatisticsChoice());
    act(() => saveStatisticsChoice('yes'));
    expect(window.localStorage.getItem(STATISTICS_STORAGE_KEY)).toBeNull();
    expect(result.current?.answer).toBe('yes');
  });

  it('follows a change in this tab and in another one (FR2.3)', () => {
    const { result, unmount } = renderHook(() => useStatisticsChoice());
    expect(result.current).toBeUndefined();
    act(() => saveStatisticsChoice('yes'));
    expect(result.current?.answer).toBe('yes');

    act(() => {
      store({ answer: 'no', date: NOW, version: QUESTION_VERSION });
      window.dispatchEvent(new StorageEvent('storage', { key: STATISTICS_STORAGE_KEY }));
    });
    expect(result.current?.answer).toBe('no');
    unmount();
  });
});
