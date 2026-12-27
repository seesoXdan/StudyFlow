/** 한 줄로 적은 글에서 요일, 날짜, 시간, 끝나는 날을 읽는다. */
import { addDaysISO, dateRange, weekdayOf } from "./date";
import type { Place, Weekday } from "@/types";

const DAY_KEYS: Record<string, Weekday> = {
  월: "mon", 화: "tue", 수: "wed", 목: "thu", 금: "fri", 토: "sat", 일: "sun",
};
export const ALL_DAYS: Weekday[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export interface QuickLine {
  title: string;
  days: Weekday[] | null; // 요일마다 반복
  date: string | null; // 한 번만, 이 날
  until: string | null; // 이 날까지 나눠서
  minutes: number | null;
  start: number | null;
  place: Place | null;
}

/** 그 달의 며칠. 없는 날(2월 30일)이면 그 달 마지막 날. */
function dayIn(year: number, month: number, day: number): string {
  const last = new Date(year, month, 0).getDate();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${year}-${pad(month)}-${pad(Math.min(Math.max(day, 1), last))}`;
}

/** 오늘 이후에 처음 오는 그 월·일. */
function upcoming(today: string, month: number, day: number): string | null {
  if (month < 1 || month > 12) return null;
  const year = Number(today.slice(0, 4));
  const date = dayIn(year, month, day);
  return date >= today ? date : dayIn(year + 1, month, day);
}

type Take = (re: RegExp, use: (m: RegExpMatchArray) => string | null) => void;

/** "2월 28일까지", "2/28까지", "2월까지", "15일까지", "금요일까지", "3주 동안" */
function readUntil(today: string, take: Take) {
  const [, month, day] = today.split("-").map(Number);
  take(/\s(\d{1,2})\s*월\s*(\d{1,2})\s*일\s*까지(?=\s)/, (m) => upcoming(today, +m[1], +m[2]));
  take(/\s(\d{1,2})[/.](\d{1,2})\s*까지(?=\s)/, (m) => upcoming(today, +m[1], +m[2]));
  take(/\s(\d{1,2})\s*월\s*말?\s*까지(?=\s)/, (m) => upcoming(today, +m[1], 31));
  take(/\s이번\s*달\s*말?\s*까지(?=\s)/, () => upcoming(today, month, 31));
  take(/\s(\d{1,2})\s*일\s*까지(?=\s)/, (m) =>
    +m[1] >= day ? upcoming(today, month, +m[1]) : upcoming(today, (month % 12) + 1, +m[1])
  );
  take(/\s(?:이번\s*주\s*)?([월화수목금토일])요일\s*까지(?=\s)/, (m) =>
    dateRange(today, addDaysISO(today, 6)).find((d) => weekdayOf(d) === DAY_KEYS[m[1]])!
  );
  take(/\s(\d{1,2})\s*주\s*(?:동안|안에)(?=\s)/, (m) => addDaysISO(today, +m[1] * 7 - 1));
  take(/\s(\d{1,3})\s*일\s*(?:동안|안에)(?=\s)/, (m) => addDaysISO(today, Math.max(0, +m[1] - 1)));
}

/** "물리 인강 월수금 1시간" → 제목, 반복 요일, 걸리는 시간. */
export function readLine(text: string, today: string): QuickLine {
  const clean = text
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1") // 1,200번
    .replace(/[,，](?=\s|\d)/g, " ");
  let rest = ` ${clean.trim()} `;
  const out: QuickLine = {
    title: "", days: null, date: null, until: null, minutes: null, start: null, place: null,
  };
  const take = (re: RegExp, use: (m: RegExpMatchArray) => void) => {
    const m = rest.match(re);
    if (!m) return;
    use(m);
    rest = rest.replace(m[0], " ");
  };

  readUntil(today, (re, use) => {
    if (!out.until) take(re, (m) => (out.until = use(m)));
  });

  take(/\s매일(?=\s)/, () => (out.days = ALL_DAYS));
  if (!out.days) take(/\s평일(?:마다)?(?=\s)/, () => (out.days = ALL_DAYS.slice(0, 5)));
  if (!out.days) take(/\s주말(?:마다)?(?=\s)/, () => (out.days = ["sat", "sun"]));
  if (!out.days) {
    take(/\s([월화수목금토일](?:[,·/]?[월화수목금토일])+)(?:요일)?(?:마다)?(?=\s)/, (m) => {
      const picked = Array.from(m[1]).map((c) => DAY_KEYS[c]).filter(Boolean);
      out.days = ALL_DAYS.filter((d) => picked.includes(d));
    });
  }
  if (!out.days) {
    take(/\s(?:매주\s*([월화수목금토일])요일(?:마다)?|([월화수목금토일])요일마다)(?=\s)/, (m) => {
      out.days = [DAY_KEYS[m[1] ?? m[2]]];
    });
  }
  if (!out.days && !out.until) {
    take(/\s([월화수목금토일])요일(?:에)?(?=\s)/, (m) => {
      const day = DAY_KEYS[m[1]];
      out.date = dateRange(today, addDaysISO(today, 6)).find((d) => weekdayOf(d) === day)!;
    });
  }
  if (!out.days && !out.date && !out.until) {
    take(/\s(오늘|내일|모레)(?=\s)/, (m) => {
      out.date = addDaysISO(today, ["오늘", "내일", "모레"].indexOf(m[1]));
    });
  }

  take(/\s학교(?:에서)?(?=\s)/, () => (out.place = "school"));
  take(/\s집(?:에서|에 와서)(?=\s)/, () => (out.place = "home"));

  take(/(\d+(?:\.5)?)\s*시간(?:\s*(반)|\s*(\d+)\s*분)?/, (m) => {
    out.minutes = Math.round(Number(m[1]) * 60) + (m[2] ? 30 : 0) + Number(m[3] ?? 0);
  });
  if (out.minutes === null) {
    take(/(\d+)\s*분(?!의)/, (m) => (out.minutes = Number(m[1])));
  }
  take(/(아침|오전|오후|저녁|밤)?\s*(\d{1,2})시(?!간)(?:\s*(반)|\s*(\d{1,2})분)?(?:에)?/, (m) => {
    let hour = Number(m[2]);
    const pm = m[1] === "오후" || m[1] === "저녁" || m[1] === "밤";
    // "7시"라고만 쓰면 저녁으로 본다. 아침이면 "아침 7시"라고 쓴다.
    if (hour < 12 && (pm || (!m[1] && hour < 9))) hour += 12;
    if (hour < 24) out.start = hour * 60 + (m[3] ? 30 : 0) + Number(m[4] ?? 0);
  });
  if (out.start === null) {
    take(/\s(\d{1,2}):(\d{2})(?=\s)/, (m) => {
      if (Number(m[1]) < 24) out.start = Number(m[1]) * 60 + Number(m[2]);
    });
  }

  out.title = rest.replace(/\s+/g, " ").trim();
  return out;
}
