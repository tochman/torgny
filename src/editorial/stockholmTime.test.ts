import { afterEach, describe, expect, it, vi } from 'vitest';
import { fromSwedishTime, toSwedishTime } from './stockholmTime';

describe('Swedish time (FR7.3)', () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each(['Europe/Stockholm', 'America/New_York', 'Asia/Tokyo', 'UTC'])(
    'means the same moment on a computer in %s',
    (zone) => {
      vi.stubEnv('TZ', zone);
      expect(fromSwedishTime({ date: '2026-12-24', time: '15:00' })).toEqual({
        ok: true,
        data: '2026-12-24T14:00:00.000Z',
      });
      expect(fromSwedishTime({ date: '2027-06-01', time: '00:30' })).toEqual({
        ok: true,
        data: '2027-05-31T22:30:00.000Z',
      });
      expect(toSwedishTime(new Date('2027-05-31T22:30:00Z'))).toEqual({
        date: '2027-06-01',
        time: '00:30',
      });
    },
  );

  it('refuses a time that is skipped when the clocks go forward', () => {
    expect(fromSwedishTime({ date: '2027-03-28', time: '02:30' })).toEqual({
      ok: false,
      error: 'nonexistent',
    });
    expect(fromSwedishTime({ date: '2027-03-28', time: '03:00' })).toEqual({
      ok: true,
      data: '2027-03-28T01:00:00.000Z',
    });
  });

  it('means the first of two when the clocks go back', () => {
    expect(fromSwedishTime({ date: '2026-10-25', time: '02:30' })).toEqual({
      ok: true,
      data: '2026-10-25T00:30:00.000Z',
    });
  });

  it.each([
    { date: '', time: '15:00' },
    { date: '2026-12-24', time: '' },
    { date: '2026-13-45', time: '15:00' },
  ])('refuses an incomplete time: %o', (value) => {
    expect(fromSwedishTime(value)).toEqual({ ok: false, error: 'incomplete' });
  });
});
