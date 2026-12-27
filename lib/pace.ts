/**
 * 끝나는 날까지 하루치를 정하는 규칙 (문제집·인강, 시험 범위).
 *
 * 남은 분량을 남은 날로 매일 다시 나눈다. 하루를 빠뜨려도 밀린 것으로 쌓이지
 * 않고 남은 날에 조금씩 더해진다. 앞날부터 채우므로 분량이 날보다 적으면 일찍
 * 끝난다.
 */
import { evenSizes } from "./amount";
import { addDaysISO, dateRange, dayDiff, weekdayOf } from "./date";
import type { DayOverride, Exam, ExamPaper, Goal, GoalPart, ScopeItem, StudyTask } from "@/types";

type Row<T> = T & { id: string };

export interface PaceData {
  tasks: Row<StudyTask>[];
  overrides: Map<string, DayOverride>;
}

/** 이날만 빼기, 체크한 기록에 쓰는 이름. */
export const goalKey = (id: string) => `goal-${id}`;
export const scopeKey = (id: string) => `scope-${id}`;

function skippedOn(overrides: Map<string, DayOverride>, iso: string, key: string): boolean {
  return overrides.get(iso)?.skip?.includes(key) ?? false;
}

/* ------------------------- 문제집, 인강 ------------------------- */

/** 체크한 기록 가운데 가장 뒤 번호. 아직 시작하지 않았으면 처음 번호 앞. */
export function doneUpTo(goal: Row<Goal>, tasks: PaceData["tasks"]): number {
  return tasks.reduce(
    (max, t) => (t.completed && t.goal?.id === goal.id ? Math.max(max, t.goal.to) : max),
    goal.from - 1
  );
}

/** 오늘부터 끝내는 날까지, 실제로 하는 날. 오늘 몫을 이미 했으면 내일부터. */
function daysLeft(goal: Row<Goal>, data: PaceData, today: string): string[] {
  const did = data.tasks.some((t) => t.completed && t.goal?.id === goal.id && t.date === today);
  return dateRange(did ? addDaysISO(today, 1) : today, goal.dueDate).filter(
    (d) => goal.days.includes(weekdayOf(d)) && !skippedOn(data.overrides, d, goalKey(goal.id))
  );
}

/** 이날 할 만큼. 지난날이거나 하지 않는 날이면 null. */
export function goalPartOn(
  goal: Row<Goal>,
  data: PaceData,
  iso: string,
  today: string
): GoalPart | null {
  const done = doneUpTo(goal, data.tasks);
  const days = daysLeft(goal, data, today);
  const at = days.indexOf(iso);
  const sizes = evenSizes(Math.max(0, goal.to - done), days.length);
  if (at < 0 || !sizes[at]) return null;
  const from = done + 1 + sizes.slice(0, at).reduce((sum, n) => sum + n, 0);
  return { id: goal.id, from, to: from + sizes[at] - 1 };
}

export interface GoalStatus {
  done: number; // 여기까지 했음
  left: number;
  percent: number;
  days: number; // 남은 할 날
  perDay: number; // 가장 많은 날의 분량
}

export function goalStatus(goal: Row<Goal>, data: PaceData, today: string): GoalStatus {
  const done = doneUpTo(goal, data.tasks);
  const total = goal.to - goal.from + 1;
  const left = Math.max(0, goal.to - done);
  const days = daysLeft(goal, data, today).length;
  return {
    done,
    left,
    percent: Math.floor(((total - left) / total) * 100),
    days,
    perDay: evenSizes(left, days)[0] ?? 0,
  };
}

/* --------------------------- 시험 범위 --------------------------- */

export interface ScopeEntry {
  exam: Row<Exam>;
  paper: ExamPaper;
  item: ScopeItem;
}

/** 과목이 골고루 섞이도록, 각 과목 안에서의 위치(처음 0, 끝 1) 순서로 세운다. */
function inTurn(exam: Row<Exam>): ScopeEntry[] {
  return exam.papers
    .flatMap((paper) =>
      paper.scope.map((item, i) => ({ exam, paper, item, at: (i + 0.5) / paper.scope.length }))
    )
    .sort((a, b) => a.at - b.at || a.paper.date.localeCompare(b.paper.date));
}

/** 이날 할 시험 범위. 이날 체크한 것도 함께 돌려준다. */
export function scopeOn(
  exam: Row<Exam>,
  overrides: Map<string, DayOverride>,
  iso: string,
  today: string
): ScopeEntry[] {
  const all = inTurn(exam);
  const doneOn = (d: string) => all.filter((e) => e.item.done && e.item.doneDate === d);
  const shown = doneOn(iso);
  if (iso < today || iso > exam.endDate) return shown;

  const kept = (d: string) => (e: ScopeEntry) => !skippedOn(overrides, d, scopeKey(e.item.id));
  const open = all.filter((e) => !e.item.done);

  // 시험 기간에는 다음에 볼 과목만.
  if (today >= exam.startDate) {
    const next = exam.papers.map((p) => p.date).filter((d) => d > iso).sort()[0];
    return [...shown, ...open.filter((e) => e.paper.date === next).filter(kept(iso))];
  }
  if (iso >= exam.startDate) return shown;

  // 시험 전날까지 나눈다. 오늘 몫은 오늘 체크한 만큼 줄어든다.
  const days = dayDiff(today, exam.startDate);
  const did = doneOn(today).length;
  const quota = Math.max(0, evenSizes(open.length + did, days)[0] - did);
  const todays = open.slice(0, quota).filter(kept(today));
  if (iso === today) return [...shown, ...todays];

  const rest = open.filter((e) => !todays.includes(e));
  const sizes = evenSizes(rest.length, days - 1);
  const at = dayDiff(today, iso) - 1;
  const start = sizes.slice(0, at).reduce((sum, n) => sum + n, 0);
  return rest.slice(start, start + sizes[at]).filter(kept(iso));
}
