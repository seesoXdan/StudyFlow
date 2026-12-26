import type { ExamKind, Place, Season, Weekday } from "@/types";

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

export const SEASONS: { key: Season; label: string }[] = [
  { key: "vacation", label: "방학" },
  { key: "semester", label: "학기중" },
];

export function seasonLabel(key: Season): string {
  return key === "vacation" ? "방학" : "학기중";
}

/** 전날 프린트를 외울 과목의 기본값 (학교 시간표에 적힌 이름의 일부). */
export const DEFAULT_PRINT_SUBJECTS = "국사";

export interface StarterRoutine {
  subject: string;
  title: string;
  days: Weekday[];
  startTime?: string;
  minutes: number;
  place: Place;
  takesHomework?: boolean;
}

const EVERY_DAY: Weekday[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

/** 목록이 비어 있을 때 권하는 시작 목록. 2026년 여름방학에 가장 자주 한 공부에서 가져왔다. */
export const STARTER_ROUTINES: Record<Season, StarterRoutine[]> = {
  vacation: [
    { subject: "수학", title: "수학 복습 강의 + 문제 풀기", days: ["mon", "tue", "thu", "fri"], startTime: "13:00", minutes: 150, place: "home", takesHomework: true },
    { subject: "영어", title: "영어 숙제 + 듣기", days: ["wed", "fri"], startTime: "10:00", minutes: 120, place: "home", takesHomework: true },
    { subject: "영어", title: "영단어 암기", days: ["tue", "thu"], startTime: "16:30", minutes: 60, place: "home" },
    { subject: "국어", title: "매3비 풀고 오답", days: EVERY_DAY, startTime: "22:00", minutes: 60, place: "home" },
  ],
  semester: [
    { subject: "국어", title: "매3비 풀고 오답", days: ["mon", "fri", "sun"], minutes: 60, place: "home" },
  ],
};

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
