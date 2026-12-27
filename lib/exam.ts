import type { Exam, ExamPaper, ScopeItem, SchoolPeriod, Subject } from "@/types";
import { weekdayOf, toISODate } from "./date";
import { parseISO, eachDayOfInterval } from "date-fns";

export interface Progress {
  done: number;
  total: number;
  percent: number;
}

function fromFlags(done: number, total: number): Progress {
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 };
}

/**
 * 과목 하나의 진행률. 범위 항목이 있으면 체크된 항목 비율, 없으면 ready
 * 체크 1건으로 센다 — 범위를 안 적은 과목이 진행률에서 그냥 사라지지
 * 않도록 하기 위함 (안 적었는데 100%로 보이는 사고 방지).
 */
export function paperProgress(p: ExamPaper): Progress {
  if (p.scope.length > 0) {
    return fromFlags(p.scope.filter((s) => s.done).length, p.scope.length);
  }
  return fromFlags(p.ready ? 1 : 0, 1);
}

/**
 * 시험 전체 진행률 = 모든 과목의 범위 항목을 합산한 값.
 * 저장된 체크 상태를 그대로 계산하는 순수 함수라, "시험 당일에 맞춰
 * 100%가 된다" 같은 별도 로직은 없다 — 오늘 체크한 만큼 오늘 바로
 * 반영된다.
 */
export function examProgress(e: Exam): Progress {
  let done = 0;
  let total = 0;
  for (const p of e.papers) {
    const r = paperProgress(p);
    done += r.done;
    total += r.total;
  }
  return fromFlags(done, total);
}

/** 과목 중 범위를 100% 채운 과목 수 (시험 페이지 요약용). */
export function readySubjectCount(e: Exam): { done: number; total: number } {
  const done = e.papers.filter((p) => paperProgress(p).percent >= 100).length;
  return { done, total: e.papers.length };
}

let idCounter = 0;
/** crypto.randomUUID가 없는 아주 오래된 브라우저를 위한 폴백까지 포함. */
export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  idCounter += 1;
  return `id-${Date.now()}-${idCounter}`;
}

/**
 * 정리된 줄 목록 → ScopeItem[]. 기존 항목과 text가 같으면 체크한 상태를
 * 유지한다 — 범위를 나중에 한 줄 덧붙였다고 이미 체크한 항목이 풀리면
 * 안 되기 때문.
 */
export function scopeFromLines(
  lines: string[],
  prev: ScopeItem[] = [],
  source: ScopeItem["source"] = "manual"
): ScopeItem[] {
  const seen = new Map(prev.map((s) => [s.text.trim(), s]));
  return lines
    .map((l) => l.trim())
    .filter(Boolean)
    .map((text) => ({
      id: newId(),
      text,
      done: seen.get(text)?.done ?? false,
      doneDate: seen.get(text)?.doneDate,
      source,
    }));
}

/** textarea 붙여넣기 → ScopeItem[]. 줄마다 앞의 불릿 기호만 정리한다. */
export function parseScope(text: string, prev: ScopeItem[] = []): ScopeItem[] {
  const lines = text
    .split("\n")
    .map((l) => l.replace(/^[\s\-•*]+/, "").trim())
    .filter(Boolean);
  return scopeFromLines(lines, prev, "manual");
}

/**
 * 학교 시간표(요일 반복)를 시험 기간의 실제 날짜에 매칭해 과목 행을
 * 자동으로 채운다. 등록된 과목과 이름이 같으면 subjectId를 연결하고,
 * 없으면 subjectName만 채운다.
 */
export function buildPapersFromSchedule(
  periods: (SchoolPeriod & { id: string })[],
  subjects: (Subject & { id: string })[],
  startDate: string,
  endDate: string
): ExamPaper[] {
  const byName = new Map(subjects.map((s) => [s.name, s.id]));
  const days = eachDayOfInterval({ start: parseISO(startDate), end: parseISO(endDate) });
  const papers: ExamPaper[] = [];
  for (const d of days) {
    const iso = toISODate(d);
    const wd = weekdayOf(iso);
    const todays = periods
      .filter((p) => p.day === wd)
      .sort((a, b) => a.period - b.period);
    for (const p of todays) {
      papers.push({
        id: newId(),
        subjectId: byName.get(p.subject),
        subjectName: byName.has(p.subject) ? undefined : p.subject,
        date: iso,
        period: p.period,
        scope: [],
        ready: false,
      });
    }
  }
  return papers;
}
