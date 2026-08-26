import type { ExamKind, Priority, Weekday } from "@/types";

/** Default subjects every student starts with (편성 순서 유지). */
export const DEFAULT_SUBJECTS: { name: string; color: string }[] = [
  { name: "국어", color: "#EF4444" },
  { name: "영어", color: "#2563EB" },
  { name: "수학", color: "#14B8A6" },
  { name: "통합과학", color: "#22C55E" },
  { name: "통합사회", color: "#F59E0B" },
  { name: "한국사", color: "#8B5CF6" },
];

/** Science electives the student can add. */
export const ELECTIVE_SUBJECTS: { name: string; color: string }[] = [
  { name: "물리", color: "#0EA5E9" },
  { name: "화학", color: "#EC4899" },
  { name: "생명과학", color: "#10B981" },
  { name: "지구과학", color: "#F97316" },
];

/** Palette used when a user creates a custom subject. */
export const SUBJECT_COLORS = [
  "#EF4444", "#F97316", "#F59E0B", "#22C55E", "#10B981",
  "#14B8A6", "#0EA5E9", "#2563EB", "#8B5CF6", "#EC4899",
  "#64748B",
];

export const WEEKDAYS: { key: Weekday; label: string; short: string }[] = [
  { key: "mon", label: "월요일", short: "월" },
  { key: "tue", label: "화요일", short: "화" },
  { key: "wed", label: "수요일", short: "수" },
  { key: "thu", label: "목요일", short: "목" },
  { key: "fri", label: "금요일", short: "금" },
  { key: "sat", label: "토요일", short: "토" },
  { key: "sun", label: "일요일", short: "일" },
];

export const PRIORITY_META: Record<
  Priority,
  { label: string; color: string; order: number }
> = {
  high: { label: "높음", color: "#EF4444", order: 0 },
  medium: { label: "보통", color: "#F59E0B", order: 1 },
  low: { label: "낮음", color: "#64748B", order: 2 },
};

export const MOOD_EMOJI: Record<number, string> = {
  1: "😞",
  2: "😕",
  3: "😐",
  4: "🙂",
  5: "😄",
};

/** Preset study timer lengths (minutes). */
export const TIMER_PRESETS = [25, 50, 90] as const;

/** Calendar event categories (과외, 개인활동 등). */
export const EVENT_CATEGORIES: { key: string; label: string; color: string }[] =
  [
    { key: "과외", label: "과외", color: "#2563EB" },
    { key: "개인활동", label: "개인활동", color: "#14B8A6" },
    { key: "학원", label: "학원", color: "#8B5CF6" },
    { key: "약속", label: "약속", color: "#F59E0B" },
    { key: "기타", label: "기타", color: "#64748B" },
  ];

export function eventCategoryColor(key: string): string {
  return EVENT_CATEGORIES.find((c) => c.key === key)?.color || "#64748B";
}

/** 시험 종류 (중간/기말/모의/기타). */
export const EXAM_KINDS: { key: ExamKind; label: string; color: string }[] = [
  { key: "midterm", label: "중간고사", color: "#EF4444" },
  { key: "final", label: "기말고사", color: "#DC2626" },
  { key: "mock", label: "모의고사", color: "#8B5CF6" },
  { key: "other", label: "기타", color: "#64748B" },
];

export function examKindLabel(key: string): string {
  return EXAM_KINDS.find((k) => k.key === key)?.label || "시험";
}

export function examKindColor(key: string): string {
  return EXAM_KINDS.find((k) => k.key === key)?.color || "#64748B";
}
