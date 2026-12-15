// Swedish date and time to and from an exact moment, whichever time zone the computer is in (FR7.3).
import { type Result, err, ok } from '../domain/article';

const FORMAT = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Stockholm',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** The values of `<input type="date">` and `<input type="time">`. */
export interface SwedishTime {
  date: string;
  time: string;
}

export function toSwedishTime(moment: Date): SwedishTime {
  const parts = Object.fromEntries(
    FORMAT.formatToParts(moment).map((part) => [part.type, part.value]),
  );
  return {
    date: `${parts.year?.padStart(4, '0')}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

/** Swedish time is one hour ahead of UTC in winter and two in summer. */
const OFFSETS = ['+02:00', '+01:00'];

/**
 * The moment that a Swedish date and time means, as an ISO string. When the clocks go forward
 * an hour is skipped, and a time in it does not exist. When they go back an hour comes twice;
 * then the first of the two is meant.
 */
export function fromSwedishTime({
  date,
  time,
}: SwedishTime): Result<string, 'incomplete' | 'nonexistent'> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}/.test(time)) return err('incomplete');
  const minute = time.slice(0, 5);
  for (const offset of OFFSETS) {
    const moment = new Date(`${date}T${minute}:00${offset}`);
    if (Number.isNaN(moment.getTime())) return err('incomplete');
    const shown = toSwedishTime(moment);
    if (shown.date === date && shown.time === minute) return ok(moment.toISOString());
  }
  return err('nonexistent');
}
