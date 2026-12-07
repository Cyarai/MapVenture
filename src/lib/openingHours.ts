export type OpenState = 'open' | 'closed' | 'unknown';

export interface OpenStatus {
  state: OpenState;
  label: string;
}

type Interval = [number, number];
type Week = Interval[][];

const DAY = '(?:Mo|Tu|We|Th|Fr|Sa|Su)';
const DAY_SPEC = `${DAY}(?:-${DAY})?(?:,${DAY}(?:-${DAY})?)*`;
const TIME = '\\d{1,2}:\\d{2}';
const TIMES = `${TIME}-${TIME}(?:,\\s*${TIME}-${TIME})*`;
const RULE = new RegExp(`^(?:(${DAY_SPEC})\\s+)?(${TIMES}|off|closed)$`, 'i');
const DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function clock(text: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (min > 59 || h > 24 || (h === 24 && min !== 0)) return null;
  return h * 60 + min;
}

function dayIndexes(spec: string): number[] | null {
  const out = new Set<number>();
  for (const part of spec.split(',')) {
    const [from, to] = part.split('-').map((d) => DAYS.findIndex((x) => x.toLowerCase() === d.toLowerCase()));
    if (from < 0) return null;
    if (to === undefined) {
      out.add(from);
    } else {
      if (to < 0) return null;
      for (let d = from; ; d = (d + 1) % 7) {
        out.add(d);
        if (d === to) break;
      }
    }
  }
  return [...out];
}

/**
 * Reads the common subset of the OpenStreetMap opening_hours syntax: day lists
 * and ranges, one or more time ranges, overnight ranges, "off" and "24/7".
 * Anything else (public holidays, sunrise, months, week numbers, open-ended
 * times) returns null, so the caller shows "unclear" instead of guessing.
 */
export function parseOpeningHours(raw: string): Week | null {
  const text = raw.trim();
  if (!text || text.length > 300) return null;
  const week: Week = Array.from({ length: 7 }, () => []);
  if (/^24\/7$/i.test(text)) return week.map(() => [[0, 1440]] as Interval[]);

  for (const piece of text.split(';')) {
    const rule = piece.trim();
    if (!rule) continue;
    const match = RULE.exec(rule);
    if (!match) return null;
    const days = match[1] ? dayIndexes(match[1]) : [0, 1, 2, 3, 4, 5, 6];
    if (!days) return null;
    const timesText = match[2];
    const intervals: Interval[] = [];
    if (!/^(off|closed)$/i.test(timesText)) {
      for (const range of timesText.split(',')) {
        const [a, b] = range.trim().split('-');
        const start = clock(a);
        let end = clock(b);
        if (start === null || end === null) return null;
        if (end === 0) end = 1440;
        if (end <= start) end += 1440;
        intervals.push([start, end]);
      }
      intervals.sort((x, y) => x[0] - y[0]);
    }
    days.forEach((d) => {
      week[d] = intervals;
    });
  }
  return week;
}

function hhmm(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Whether a place is open right now, judged in the place's own local time. */
export function getOpenStatus(
  hours: string | undefined,
  utcOffsetSeconds: number | null | undefined,
  nowMs: number = Date.now()
): OpenStatus {
  if (!hours) return { state: 'unknown', label: 'Hours not listed' };
  const week = parseOpeningHours(hours);
  if (!week) return { state: 'unknown', label: 'Hours unclear' };
  if (typeof utcOffsetSeconds !== 'number') return { state: 'unknown', label: 'Hours listed' };

  if (week.every((d) => d.length === 1 && d[0][0] === 0 && d[0][1] === 1440)) {
    return { state: 'open', label: 'Open 24 hours' };
  }

  const local = new Date(nowMs + utcOffsetSeconds * 1000);
  const day = (local.getUTCDay() + 6) % 7;
  const minute = local.getUTCHours() * 60 + local.getUTCMinutes();

  const today = week[day].find(([s, e]) => minute >= s && minute < e);
  const spill = week[(day + 6) % 7].find(([, e]) => e > 1440 && minute + 1440 < e);
  const end = today ? today[1] : spill ? spill[1] - 1440 : null;
  if (end !== null) {
    const remaining = today ? today[1] - minute : spill ? spill[1] - 1440 - minute : 0;
    return {
      state: 'open',
      label:
        remaining <= 60
          ? `Open · closes in ${remaining} min`
          : `Open now · until ${end % 1440 === 0 ? 'midnight' : hhmm(end)}`,
    };
  }

  for (let ahead = 0; ahead < 8; ahead += 1) {
    const intervals = week[(day + ahead) % 7].filter(([s]) => ahead > 0 || s > minute);
    if (intervals.length) {
      const when = hhmm(intervals[0][0]);
      const prefix = ahead === 0 ? '' : ahead === 1 ? 'tomorrow ' : `${DAYS[(day + ahead) % 7]} `;
      return { state: 'closed', label: `Closed · opens ${prefix}${when}` };
    }
  }
  return { state: 'closed', label: 'Closed' };
}
