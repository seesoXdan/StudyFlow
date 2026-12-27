/** 과목별 성적과 목표. 등급은 고교 내신 5등급제(1이 가장 높다). */
import type { TermGrades } from "@/types";

export const GRADES = [1, 2, 3, 4, 5];

/** 시험을 보는 학기. "2026-2"(2026년 2학기)처럼 적는다. 1~2월은 지난해 2학기에 든다. */
export function termOf(iso: string): string {
  const [y, m] = iso.split("-").map(Number);
  if (m <= 2) return `${y - 1}-2`;
  return m <= 7 ? `${y}-1` : `${y}-2`;
}

export function shiftTerm(term: string, by: number): string {
  const [y, half] = term.split("-").map(Number);
  const n = y * 2 + (half - 1) + by;
  return `${Math.floor(n / 2)}-${(n % 2) + 1}`;
}

export function termLabel(term: string): string {
  const [y, half] = term.split("-");
  return `${y}년 ${half}학기`;
}

/** 지금 목표로 삼을 학기. 기말고사가 끝나는 7월·12월 중순부터는 다음 학기를 본다. */
export function goalTerm(iso: string): string {
  const year = Number(iso.slice(0, 4));
  const day = iso.slice(5);
  if (day < "07-15") return `${year}-1`;
  return day < "12-15" ? `${year}-2` : `${year + 1}-1`;
}

export interface SubjectGoal {
  name: string;
  last?: number; // 이 학기 전에 받은 가장 최근 등급
  target?: number;
}

/** 과목마다 지난 등급과 이 학기 목표. */
export function subjectGoals(
  names: string[],
  grades: Map<string, TermGrades>,
  term: string
): SubjectGoal[] {
  const before = Array.from(grades.keys())
    .filter((t) => t < term)
    .sort()
    .reverse();
  return names.map((name) => ({
    name,
    last: before.map((t) => grades.get(t)?.results?.[name]).find((g) => g !== undefined),
    target: grades.get(term)?.targets?.[name],
  }));
}

/** 목표가 지난 등급보다 높은 과목. 많이 올려야 하는 것부터. */
export function toRaise(goals: SubjectGoal[]): (SubjectGoal & { last: number; target: number })[] {
  return goals
    .filter(
      (g): g is SubjectGoal & { last: number; target: number } =>
        g.last !== undefined && g.target !== undefined && g.target < g.last
    )
    .sort((a, b) => b.last - b.target - (a.last - a.target));
}
