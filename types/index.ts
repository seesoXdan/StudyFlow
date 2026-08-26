/**
 * StudyFlow data models.
 *
 * All records live under a single shared family workspace in Firestore:
 *   workspaces/{workspaceId}/{collection}/{docId}
 *
 * Dates are stored as ISO strings ("2026-07-19") or ISO datetimes so the data
 * is portable and easy to query/sort on the client.
 */

export type ID = string;

/** ISO date string, e.g. "2026-07-19". */
export type ISODate = string;

export type Priority = "low" | "medium" | "high";

export type CompletionState = "completed" | "partial" | "incomplete";

/** Fixed default subjects + user-addable science electives. */
export interface Subject {
  id: ID;
  name: string; // 국어, 영어, 수학, 통합과학...
  color: string; // hsl or hex used on cards/charts
  order: number;
  isDefault: boolean;
  progress?: number; // 진도율 0-100
  progressNote?: string; // 현재 진도 메모 (예: 미적분 3단원, 교재 p.120)
  createdAt: string;
}

/** Shared shape for date-range items (준비물 / 수행평가). */
export interface RangeItem {
  id: ID;
  subjectId?: ID;
  title: string;
  startDate: ISODate;
  endDate: ISODate;
  memo?: string;
  done: boolean;
  // Optional attached school notice (compressed image data URL).
  fileData?: string;
  fileName?: string;
  fileType?: string;
  createdAt: string;
  updatedAt: string;
}

export type SchoolSupply = RangeItem;
export type Assessment = RangeItem;

/** A general calendar schedule entry (과외, 개인활동 등). */
export interface CalendarEvent {
  id: ID;
  date: ISODate; // 시작일
  endDate?: ISODate; // 종료일 (여러 날 일정이면 사용, 없으면 하루)
  startTime?: string; // "16:00" (optional; empty = 종일)
  endTime?: string;
  title: string;
  category: string; // 과외 / 개인활동 / 기타 ...
  memo?: string;
  createdAt: string;
  updatedAt: string;
}

/** A time-blocked entry in the daily study plan. */
export interface PlanBlock {
  id: ID;
  date: ISODate;
  startTime: string; // "19:00"
  endTime: string; // "20:00"
  subjectId?: ID;
  title: string;
  done: boolean;
  createdAt: string;
  updatedAt: string;
}

/** A planned/finished study session. */
export interface StudyTask {
  id: ID;
  subjectId: ID;
  title: string;
  date: ISODate;
  startTime?: string; // "19:00" (선택)
  endTime?: string; // "20:00" (선택)
  goalMinutes?: number; // study goal
  studyMinutes: number; // actual time spent
  memo?: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Raw timer/study-time entries used to total up daily study time. */
export interface StudyLog {
  id: ID;
  subjectId?: ID;
  taskId?: ID;
  date: ISODate;
  minutes: number;
  startedAt?: string;
  endedAt?: string;
  createdAt: string;
}

export interface Homework {
  id: ID;
  subjectId: ID;
  name: string;
  dueDate: ISODate;
  priority: Priority;
  memo?: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WrongNote {
  id: ID;
  subjectId: ID;
  chapter: string;
  memo?: string;
  reviewed: boolean; // review check
  completed: boolean;
  date: ISODate;
  createdAt: string;
  updatedAt: string;
}

/** 시험 범위 한 줄. 이 단위로 체크한다 (직접 입력 또는 사진 OCR로 생성). */
export interface ScopeItem {
  id: ID;
  text: string; // "교과서 p.80~110", "삼각비 p.111~135"
  done: boolean;
  source?: "manual" | "ocr";
}

/** 지필고사 한 과목의 시험 정보. */
export interface ExamPaper {
  id: ID;
  subjectId?: ID; // 등록된 과목
  subjectName?: string; // 과목 미등록 시 직접 입력
  date: ISODate; // 시험일
  period?: number; // 교시 (1~8)
  scope: ScopeItem[]; // 시험 범위 — 항목 단위로 체크
  memo?: string;
  ready: boolean; // scope가 비었을 때만 쓰는 수동 완료 체크
}

export type ExamKind = "midterm" | "final" | "mock" | "other";

/** 시험 (중간고사/기말고사/모의고사). 과목별 시험(papers)을 한 덩어리로 묶는다. */
export interface Exam {
  id: ID;
  title: string; // "2학기 중간고사"
  kind: ExamKind;
  startDate: ISODate;
  endDate: ISODate;
  papers: ExamPaper[];
  goal?: string; // "전 과목 평균 90점", "수학 1등급" 같은 목표 한 줄
  memo?: string;
  createdAt: string;
  updatedAt: string;
}

export type Weekday =
  | "mon"
  | "tue"
  | "wed"
  | "thu"
  | "fri"
  | "sat"
  | "sun";

export interface SchoolPeriod {
  id: ID;
  day: Weekday;
  period: number; // 1교시, 2교시...
  subject: string;
  teacher?: string;
  memo?: string;
}

export interface AcademyClass {
  id: ID;
  day: Weekday;
  academy: string;
  subject: string;
  startTime: string; // "18:30"
  endTime: string; // "20:30"
  memo?: string;
}

export interface DailyReflection {
  id: ID; // typically the date itself
  date: ISODate;
  studied?: string; // 오늘 무엇을 공부했나요?
  difficult?: string; // 무엇이 어려웠나요?
  tomorrow?: string; // 내일은 무엇을 공부할까요?
  mood?: 1 | 2 | 3 | 4 | 5; // 오늘 기분
  createdAt: string;
  updatedAt: string;
}

export interface Settings {
  id: "settings";
  studentName?: string;
  school?: string;
  grade?: string;
  targetUniversity?: string;
  theme: "light" | "dark" | "system";
  dailyGoalMinutes?: number;
  updatedAt: string;
}

/** Collection name constants to avoid typos across the app. */
export const COLLECTIONS = {
  subjects: "subjects",
  studyTasks: "study_tasks",
  studyLogs: "study_logs",
  homework: "homework",
  wrongNotes: "wrong_notes",
  schoolSchedule: "school_schedule",
  academySchedule: "academy_schedule",
  reflections: "daily_reflection",
  dailyPlan: "daily_plan",
  events: "events",
  supplies: "school_supplies",
  assessments: "assessments",
  exams: "exams",
  settings: "settings",
} as const;

export type CollectionName =
  (typeof COLLECTIONS)[keyof typeof COLLECTIONS];
