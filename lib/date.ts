import {
  addDays,
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
} from "date-fns";
import { ko } from "date-fns/locale";
import type { Weekday } from "@/types";

/** Local date as "YYYY-MM-DD" (not UTC). */
export function toISODate(date: Date = new Date()): string {
  return format(date, "yyyy-MM-dd");
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDaysISO(iso: string, n: number): string {
  return toISODate(addDays(parseISO(iso), n));
}

/** b - a (달력 기준 날짜 수). */
export function dayDiff(a: string, b: string): number {
  return differenceInCalendarDays(parseISO(b), parseISO(a));
}

/** a부터 b까지의 날짜 (양 끝 포함). */
export function dateRange(a: string, b: string): string[] {
  const n = dayDiff(a, b);
  return Array.from({ length: Math.max(0, n + 1) }, (_, i) => addDaysISO(a, i));
}

/** "12월 26일 토요일" */
export function formatDayTitle(iso: string): string {
  return format(parseISO(iso), "M월 d일 EEEE", { locale: ko });
}

/** "2월 28일" */
export function formatMonthDay(iso: string): string {
  return format(parseISO(iso), "M월 d일", { locale: ko });
}

/** "토" */
export function weekdayShort(iso: string): string {
  return format(parseISO(iso), "EEE", { locale: ko });
}

/** "7월 19일 (일)" — compact. */
export function formatShortDate(iso: string): string {
  const d = parseISO(iso);
  if (!isValid(d)) return iso;
  return format(d, "M월 d일 (EEE)", { locale: ko });
}

/** "7월 10일" or "7월 10일 ~ 7월 14일" for a date range. */
export function formatRange(start: string, end: string): string {
  const s = parseISO(start);
  if (!isValid(s)) return start;
  const left = format(s, "M월 d일", { locale: ko });
  if (start === end) return left;
  const e = parseISO(end);
  const right = format(e, "M월 d일", { locale: ko });
  return `${left} ~ ${right}`;
}

/** Due date is before today (and not today). */
export function isOverdueISO(iso: string): boolean {
  return iso < todayISO();
}

/**
 * "D-7" / "D-DAY" / "D+2" for a target date.
 * Uses differenceInCalendarDays (not differenceInDays) — the latter counts
 * hours/minutes and drifts by a day depending on time of day.
 */
export function ddayLabel(iso: string): string {
  const n = differenceInCalendarDays(parseISO(iso), parseISO(todayISO()));
  if (n === 0) return "D-DAY";
  return n > 0 ? `D-${n}` : `D+${-n}`;
}

const WEEKDAY_INDEX: Weekday[] = [
  "sun",
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
];

/** Current weekday key for schedule lookups. */
export function todayWeekday(date: Date = new Date()): Weekday {
  return WEEKDAY_INDEX[date.getDay()];
}

export function weekdayOf(iso: string): Weekday {
  const d = parseISO(iso);
  return WEEKDAY_INDEX[isValid(d) ? d.getDay() : 0];
}
