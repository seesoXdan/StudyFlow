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

export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

/** 방학 / 학기중. 홈 화면의 모양과 자동으로 뜨는 항목이 이 값에 따라 바뀐다. */
export type Season = "vacation" | "semester";

/** 학기중에 어디서 할 공부인지. */
export type Place = "school" | "home";

/** Fixed default subjects + user-addable electives. */
export interface Subject {
  id: ID;
  name: string; // 국어, 영어, 수학, 통합과학...
  color: string; // hex used on cards/charts
  order: number;
  isDefault: boolean;
  createdAt: string;
}

/** 수행평가. 하루가 아니라 기간으로 잡힌다. */
export interface Assessment {
  id: ID;
  subjectId?: ID;
  title: string;
  startDate: ISODate;
  endDate: ISODate;
  memo?: string;
  done: boolean;
  createdAt: string;
  updatedAt: string;
}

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

/** 학원 숙제에서 나눠 넣은 공부에 붙는 정보. */
export interface HomeworkInfo {
  classId: ID; // 숙제가 나온 수업
  classDate: ISODate; // 숙제가 나온 날
  text: string; // 적은 그대로 ("어싸 1~60번")
  dueDate: ISODate; // 마감 = 같은 과목의 다음 수업 날
  dueName: string; // "수학 클리닉"
}

/** 공부 한 건. */
export interface StudyTask {
  id: ID;
  subjectId: ID; // 과목을 모르면 ""
  title: string;
  date: ISODate;
  startTime?: string; // "19:00" (선택)
  endTime?: string; // "20:00" (선택)
  goalMinutes?: number; // 걸리는 시간(분). 방학 화면에서 빈 시간에 넣을 때 쓴다
  memo?: string;
  completed: boolean;
  place?: Place;
  plannedDate?: ISODate; // 처음 하기로 한 날. 다음 날로 넘어가도 그대로 둔다
  routineKey?: string; // 목록이나 규칙에서 자동으로 뜬 것을 체크한 기록
  homework?: HomeworkInfo;
  goal?: GoalPart; // 나눠 하는 공부에서 이날 해낸 만큼
  createdAt: string;
  updatedAt: string;
}

/** 끝나는 날까지 하루치로 나눠 하는 공부 (문제집, 인강). 진도는 체크한 기록에서 센다. */
export interface Goal {
  id: ID;
  subjectId: ID; // 과목을 모르면 ""
  title: string; // "수학 문제집"
  from: number; // 1
  to: number; // 640
  unit: string; // "번"
  dueDate: ISODate; // 끝내는 날
  days: Weekday[]; // 하는 요일
  startTime?: string; // 방학: 하고 싶은 시간
  minutes: number; // 하루에 걸리는 시간
  place?: Place; // 학기중: 비어 있으면 알아서
  createdAt: string;
  updatedAt: string;
}

export interface GoalPart {
  id: ID;
  from: number;
  to: number;
}

/** 요일마다 자동으로 뜨는 공부 (방학 목록 / 학기중 목록). */
export interface Routine {
  id: ID;
  season: Season;
  subjectId: ID; // 과목을 모르면 ""
  title: string;
  days: Weekday[];
  startTime?: string; // 방학: 하고 싶은 시간. 겹치면 가까운 빈 시간으로 옮긴다
  minutes: number;
  place: Place; // 학기중: 학교에서 / 집에서
  takesHomework?: boolean; // 방학: 이 시간에 같은 과목 학원 숙제를 먼저 한다
  createdAt: string;
  updatedAt: string;
}

/** 하루짜리 예외. 문서 id가 날짜다. */
export interface DayOverride {
  id: ID;
  date: ISODate;
  off?: ID[]; // 이날만 쉬는 학원 수업
  skip?: string[]; // 이날만 뺀 자동 항목
  noHomework?: ID[]; // 숙제가 없다고 적은 수업
}

/** 시험 범위 한 줄. 이 단위로 체크한다 (직접 입력 또는 사진 OCR로 생성). */
export interface ScopeItem {
  id: ID;
  text: string; // "교과서 p.80~110", "삼각비 p.111~135"
  done: boolean;
  doneDate?: ISODate; // 체크한 날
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
  season?: Season; // 비어 있으면 방학·학기중 모두
  memo?: string;
}

export interface Settings {
  id: "settings";
  season?: Season;
  prepRule?: boolean; // 학원 가는 날, 그 과목 숙제를 "학교에서"에 올리기
  printSubjects?: string; // 전날 프린트를 외울 과목 (학교 시간표 이름, 쉼표로 구분)
  dayStart?: string; // 방학에 공부를 넣는 시간대의 시작 "10:00"
  dayEnd?: string;
  updatedAt: string;
}

/** 한 학기의 과목별 성적과 목표 (5등급제). 문서 id는 "2026-2"(2026년 2학기). */
export interface TermGrades {
  id: ID;
  results?: Record<string, number>; // 과목 이름 → 등급
  targets?: Record<string, number>;
  updatedAt: string;
}

/** 학원 끝나는 시각에 알림을 받는 기기. 보내는 쪽(push/)이 읽는다. */
export interface PushDevice {
  id: ID;
  endpoint: string;
  p256dh: string;
  auth: string;
  name: string; // "아이폰"
  testAt?: string; // 시험 알림을 부탁한 시각
  updatedAt: string;
}

/** 보내는 쪽이 적어 두는 정보. settings/push 문서. */
export interface PushServer {
  id: "push";
  publicKey?: string;
  lastRun?: string;
}

/** Collection name constants to avoid typos across the app. */
export const COLLECTIONS = {
  subjects: "subjects",
  studyTasks: "study_tasks",
  routines: "routines",
  goals: "goals",
  dayOverrides: "day_overrides",
  schoolSchedule: "school_schedule",
  academySchedule: "academy_schedule",
  events: "events",
  assessments: "assessments",
  exams: "exams",
  grades: "grades",
  settings: "settings",
  pushDevices: "push_devices",
} as const;

/**
 * 화면에서는 없앴지만 기록은 남아 있는 컬렉션. 백업/복원에만 포함한다.
 */
export const ARCHIVED_COLLECTIONS = {
  homework: "homework",
  wrongNotes: "wrong_notes",
  reflections: "daily_reflection",
  dailyPlan: "daily_plan",
  supplies: "school_supplies",
} as const;

export type CollectionName =
  | (typeof COLLECTIONS)[keyof typeof COLLECTIONS]
  | (typeof ARCHIVED_COLLECTIONS)[keyof typeof ARCHIVED_COLLECTIONS];
