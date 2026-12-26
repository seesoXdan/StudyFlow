/**
 * 하루 계획을 만드는 순수 함수 모음.
 *
 * 방학에는 시간표형(학원 수업 사이 빈 시간에 할 일을 배치), 학기중에는
 * "학교에서 / 집에 와서" 두 묶음으로 만든다. 저장소나 화면을 모르기 때문에
 * 같은 입력이면 항상 같은 결과가 나온다.
 */
import { addDaysISO, dateRange, dayDiff, toISODate, weekdayOf, weekdayShort } from "./date";
import type {
  AcademyClass,
  CalendarEvent,
  DayOverride,
  Place,
  Routine,
  SchoolPeriod,
  Season,
  StudyTask,
  Subject,
  Weekday,
} from "@/types";

type WithId<T> = T & { id: string };
export type Task = WithId<StudyTask>;
export type ClassRow = WithId<AcademyClass>;

/** 방학 하루의 기본 범위. 더 이른 일정이 있으면 그만큼 앞당겨진다. */
const DAY_START = 10 * 60;
const DAY_END = 23 * 60 + 30;
/** 수업 직전까지 꽉 채우지 않도록 비워 두는 시간(분). */
const BEFORE_CLASS = 10;
/** 걸리는 시간을 모르는 공부는 이만큼으로 본다. */
export const DEFAULT_MINUTES = 50;
/** 처음 하기로 한 날에서 이만큼 지나면 오늘 할 일에서 빼고 따로 모은다. */
export const STALE_DAYS = 3;
/** 이 시각 이후에 끝나는 수업이 있으면 그날 밤에는 공부를 잡지 않는다. */
const LATE_CLASS_END = 21 * 60 + 30;
/** 이 시각 이후에 끝난 수업의 숙제는 다음 날부터 나눈다. */
const HOMEWORK_SAME_DAY_UNTIL = 20 * 60;

const MEALS = [
  { name: "점심", start: 12 * 60, end: 13 * 60 },
  { name: "저녁", start: 18 * 60, end: 19 * 60 },
];

export interface PlannerData {
  season: Season;
  subjects: WithId<Subject>[];
  tasks: Task[];
  classes: ClassRow[];
  periods: WithId<SchoolPeriod>[];
  events: WithId<CalendarEvent>[];
  routines: WithId<Routine>[];
  overrides: Map<string, DayOverride>;
  prepRule: boolean;
  printSubjects: string[];
}

/** 화면에 한 줄로 뜨는 할 일. 저장된 공부일 수도, 자동으로 뜬 항목일 수도 있다. */
export interface PlanItem {
  key: string;
  title: string;
  subjectId: string;
  why: string; // 왜 떴는지
  minutes: number;
  pref?: number; // 하고 싶은 시각(분)
  done: boolean;
  task?: Task;
  routineKey?: string;
}

export interface PlanEvent {
  id: string;
  title: string;
  category: string;
  start?: number;
  end?: number;
}

export interface DayPlan {
  iso: string;
  classes: ClassRow[];
  resting: ClassRow[]; // 이날만 쉬는 수업
  events: PlanEvent[];
  lessons: string[]; // 학교 수업
  school: PlanItem[];
  home: PlanItem[];
}

/* ------------------------------ 시각 ------------------------------ */

export function toMinutes(clock: string): number {
  const [h, m] = clock.split(":").map(Number);
  return h * 60 + m;
}

export function toClock(minutes: number): string {
  const h = Math.floor(minutes / 60);
  return `${String(h).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/* ------------------------------ 과목 ------------------------------ */

const SUBJECT_WORDS: [RegExp, string][] = [
  [/국어|매3비|비문학|문학|중세|모의고사|한국시|언매|화작/, "국어"],
  [/영어|단어|보카|voca|듣기|공영/i, "영어"],
  [/한국사|국사/, "한국사"],
  [/수학|어싸|dna|theme|미적|확통|기하/i, "수학"],
  [/물리/, "물리"],
  [/화학/, "화학"],
  [/생명|생물/, "생명과학"],
  [/지구/, "지구과학"],
  [/과학|통과|과탐/, "통합과학"],
  [/사회|통사/, "통합사회"],
];

/** 글에서 과목을 찾는다. 등록된 과목 이름이 그대로 들어 있으면 그것이 우선. */
export function matchSubject(
  text: string,
  subjects: WithId<Subject>[]
): WithId<Subject> | undefined {
  const named = [...subjects]
    .sort((a, b) => b.name.length - a.name.length)
    .find((s) => text.includes(s.name));
  if (named) return named;
  for (const [word, name] of SUBJECT_WORDS) {
    if (!word.test(text)) continue;
    const found = subjects.find((s) => s.name === name || s.name.includes(name));
    if (found) return found;
  }
  return undefined;
}

/* ------------------------------ 학원 ------------------------------ */

export function className(c: Pick<AcademyClass, "subject">): string {
  return /클리닉|특강|수업|과외|학원/.test(c.subject) ? c.subject : `${c.subject} 학원`;
}

function classGroup(c: ClassRow, subjects: WithId<Subject>[]): string {
  return matchSubject(c.subject, subjects)?.id ?? c.subject.trim();
}

function allClassesOn(data: PlannerData, iso: string): ClassRow[] {
  const day = weekdayOf(iso);
  return data.classes
    .filter((c) => c.day === day && (!c.season || c.season === data.season))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}

function isOff(data: PlannerData, iso: string, classId: string): boolean {
  return data.overrides.get(iso)?.off?.includes(classId) ?? false;
}

/** 쉬는 수업을 뺀, 그날 실제로 가는 수업. */
export function classesOn(data: PlannerData, iso: string): ClassRow[] {
  return allClassesOn(data, iso).filter((c) => !isOff(data, iso, c.id));
}

export interface ClassDate {
  date: string;
  cls: ClassRow;
}

/** 같은 과목의 다음 수업들 (쉬는 날은 건너뛴다). */
export function nextClasses(
  data: PlannerData,
  cls: ClassRow,
  from: string,
  count: number
): ClassDate[] {
  const group = classGroup(cls, data.subjects);
  const out: ClassDate[] = [];
  for (let i = 1; i <= 28 && out.length < count; i++) {
    const date = addDaysISO(from, i);
    for (const c of classesOn(data, date)) {
      if (out.length < count && classGroup(c, data.subjects) === group) {
        out.push({ date, cls: c });
      }
    }
  }
  return out;
}

/** 이 수업의 숙제를 이미 적었으면 적은 내용, 없다고 했으면 "", 아직이면 undefined. */
export function homeworkAnswer(
  data: PlannerData,
  classId: string,
  date: string
): string | undefined {
  const texts = data.tasks
    .filter((t) => t.homework?.classId === classId && t.homework.classDate === date)
    .map((t) => t.homework!.text);
  if (texts.length) return Array.from(new Set(texts)).join(", ");
  return data.overrides.get(date)?.noHomework?.includes(classId) ? "" : undefined;
}

/* --------------------------- 숙제 나누기 --------------------------- */

const UNIT = "번|쪽|페이지|p|강|과|단원|문제|장|개|지문|회";
const RANGE_RE = new RegExp(
  `(\\d+)\\s*(${UNIT})?\\s*[~∼～\\-–]\\s*(?:p\\.?\\s*)?(\\d+)\\s*(${UNIT})?`,
  "i"
);
const COUNT_RE = /(\d+)\s*(문제|쪽|페이지|장|강|개|지문|회)/;

type Amount =
  | { type: "range"; from: number; to: number; unit: string; raw: string }
  | { type: "count"; total: number; unit: string; raw: string };

/** "1~60번", "p.110~125", "6지문"처럼 나눌 수 있는 분량을 읽는다. */
export function readAmount(text: string): Amount | null {
  const range = text.match(RANGE_RE);
  if (range && Number(range[3]) > Number(range[1])) {
    return {
      type: "range",
      from: Number(range[1]),
      to: Number(range[3]),
      unit: range[4] ?? range[2] ?? "",
      raw: range[0],
    };
  }
  const count = text.match(COUNT_RE);
  if (count && Number(count[1]) > 1) {
    return { type: "count", total: Number(count[1]), unit: count[2], raw: count[0] };
  }
  return null;
}

export interface WorkPart {
  date: string;
  title: string;
  part?: string; // "16~30번"
}

/** 분량을 날짜별로 고르게 나눈다. 분량이 없으면 첫 날짜에 통째로 넣는다. */
export function splitWork(text: string, dates: string[]): WorkPart[] {
  const title = text.trim();
  if (!title || dates.length === 0) return [];
  const amount = readAmount(title);
  if (!amount) return [{ date: dates[0], title }];

  const total = amount.type === "range" ? amount.to - amount.from + 1 : amount.total;
  const days = dates.slice(0, Math.min(dates.length, total));
  const base = Math.floor(total / days.length);
  const extra = total % days.length;
  let next = amount.type === "range" ? amount.from : 0;
  return days.map((date, i) => {
    const size = base + (i < extra ? 1 : 0);
    let part = `${size}${amount.unit}`;
    if (amount.type === "range") {
      const end = next + size - 1;
      part = size === 1 ? `${next}${amount.unit}` : `${next}~${end}${amount.unit}`;
      next = end + 1;
    }
    return { date, title: title.replace(amount.raw, part).trim(), part };
  });
}

/** 숙제를 할 수 있는 날과 처음에 골라 둘 날. */
export function homeworkDays(
  data: PlannerData,
  cls: ClassRow,
  classDate: string,
  dueDate: string,
  today: string
): { days: string[]; picked: string[] } {
  const sameDay = toMinutes(cls.endTime) <= HOMEWORK_SAME_DAY_UNTIL;
  const first = sameDay ? classDate : addDaysISO(classDate, 1);
  const days = dateRange(first > today ? first : today, dueDate);
  // 학기중에는 수업 날 낮에 학교에서 할 수 있어 마감 날도 넣는다.
  const picked = days.filter((d) => d !== dueDate || data.season === "semester");
  return { days, picked: picked.length ? picked : days };
}

/* --------------------------- 한 줄 입력 --------------------------- */

const DAY_KEYS: Record<string, Weekday> = {
  월: "mon", 화: "tue", 수: "wed", 목: "thu", 금: "fri", 토: "sat", 일: "sun",
};
export const ALL_DAYS: Weekday[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export interface QuickLine {
  title: string;
  days: Weekday[] | null; // 요일마다 반복
  date: string | null; // 한 번만, 이 날
  minutes: number | null;
  start: number | null;
  place: Place | null;
}

/** "물리 인강 월수금 1시간" → 제목, 반복 요일, 걸리는 시간. */
export function readLine(text: string, today: string): QuickLine {
  let rest = ` ${text.trim()} `;
  const out: QuickLine = {
    title: "", days: null, date: null, minutes: null, start: null, place: null,
  };
  const take = (re: RegExp, use: (m: RegExpMatchArray) => void) => {
    const m = rest.match(re);
    if (!m) return;
    use(m);
    rest = rest.replace(m[0], " ");
  };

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
  if (!out.days) {
    take(/\s([월화수목금토일])요일(?:에)?(?=\s)/, (m) => {
      const day = DAY_KEYS[m[1]];
      out.date = dateRange(today, addDaysISO(today, 6)).find((d) => weekdayOf(d) === day)!;
    });
  }
  if (!out.days && !out.date) {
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

/* --------------------------- 밀린 공부 --------------------------- */

/** 처음 하기로 한 날. 예전 기록에는 없으므로 만든 날로 짐작한다. */
export function plannedDateOf(t: Task): string {
  if (t.plannedDate) return t.plannedDate;
  const created = t.createdAt ? toISODate(new Date(t.createdAt)) : t.date;
  return dayDiff(created, t.date) > STALE_DAYS ? created : t.date;
}

export function isStale(t: Task, today: string): boolean {
  return (
    !t.completed &&
    !t.routineKey &&
    t.date <= today &&
    dayDiff(plannedDateOf(t), today) > STALE_DAYS
  );
}

/* ---------------------------- 하루 계획 ---------------------------- */

function taskMinutes(t: Task): number {
  if (t.startTime && t.endTime) {
    const span = toMinutes(t.endTime) - toMinutes(t.startTime);
    // "22:00~23:59"처럼 적은 것은 2시간으로 본다.
    if (span > 0) return Math.ceil(span / 10) * 10;
  }
  return t.goalMinutes || DEFAULT_MINUTES;
}

function taskWhy(t: Task): string {
  if (t.homework && t.homework.dueDate < t.date) return "마감이 지난 숙제";
  if (t.homework) {
    return `${weekdayShort(t.homework.dueDate)}요일 ${t.homework.dueName} 전까지`;
  }
  if (t.routineKey) return "목록에서 한 것";
  const planned = plannedDateOf(t);
  if (planned < t.date) {
    const [, m, d] = planned.split("-").map(Number);
    return `${m}월 ${d}일에 하기로 한 것`;
  }
  return t.memo || "직접 추가";
}

function fromTask(t: Task): PlanItem {
  return {
    key: t.id,
    title: t.title,
    subjectId: t.subjectId,
    why: taskWhy(t),
    minutes: taskMinutes(t),
    pref: t.startTime ? toMinutes(t.startTime) : undefined,
    done: t.completed,
    task: t,
    routineKey: t.routineKey,
  };
}

function fromRoutine(r: WithId<Routine>, record: Task | undefined): PlanItem {
  return {
    key: r.id,
    title: r.title,
    subjectId: r.subjectId,
    why: r.season === "vacation" ? "방학 목록" : "학기중 목록",
    minutes: r.minutes || DEFAULT_MINUTES,
    pref: r.startTime ? toMinutes(r.startTime) : undefined,
    done: record?.completed ?? false,
    task: record,
    routineKey: r.id,
  };
}

function eventsOn(data: PlannerData, iso: string): PlanEvent[] {
  return data.events
    .filter((e) => e.date <= iso && iso <= (e.endDate && e.endDate >= e.date ? e.endDate : e.date))
    .map((e) => {
      const start = e.startTime ? toMinutes(e.startTime) : undefined;
      const end = e.endTime ? toMinutes(e.endTime) : start === undefined ? undefined : start + 60;
      return { id: e.id, title: e.title, category: e.category, start, end };
    })
    .sort((a, b) => (a.start ?? -1) - (b.start ?? -1));
}

export function planDay(data: PlannerData, iso: string, today: string): DayPlan {
  const day = weekdayOf(iso);
  const skip = new Set(data.overrides.get(iso)?.skip ?? []);
  const classes = classesOn(data, iso);
  const lessons =
    data.season === "semester"
      ? data.periods.filter((p) => p.day === day).sort((a, b) => a.period - b.period)
      : [];
  const plan: DayPlan = {
    iso,
    classes,
    resting: allClassesOn(data, iso).filter((c) => isOff(data, iso, c.id)),
    events: eventsOn(data, iso),
    lessons: lessons.map((p) => p.subject),
    school: [],
    home: [],
  };

  const tasks = data.tasks
    .filter((t) => t.date === iso && !(iso === today && isStale(t, today)))
    .sort(
      (a, b) =>
        plannedDateOf(a).localeCompare(plannedDateOf(b)) ||
        (a.createdAt ?? "").localeCompare(b.createdAt ?? "")
    );
  const records = new Map(tasks.filter((t) => t.routineKey).map((t) => [t.routineKey!, t]));
  const own = tasks.filter((t) => !t.routineKey);
  const takeRecord = (key: string) => {
    const record = records.get(key);
    records.delete(key);
    return record;
  };
  const routines = data.routines.filter(
    (r) => r.season === data.season && r.days.includes(day)
  );

  if (data.season === "vacation") {
    const open = new Map<string, WithId<Routine>>(); // 아직 숙제로 채우지 않은 칸
    for (const r of routines) {
      const record = takeRecord(r.id);
      if (skip.has(r.id) && !record) continue;
      plan.home.push(fromRoutine(r, record));
      if (r.takesHomework && !record && r.subjectId) open.set(r.id, r);
    }
    for (const t of own) {
      const slot = t.homework
        ? Array.from(open.values()).find((r) => r.subjectId === t.subjectId)
        : undefined;
      if (!slot) {
        plan.home.push(fromTask(t));
        continue;
      }
      open.delete(slot.id);
      const i = plan.home.findIndex((item) => item.key === slot.id);
      plan.home[i] = { ...fromTask(t), minutes: plan.home[i].minutes, pref: plan.home[i].pref };
    }
  } else {
    const schoolDay = lessons.length > 0;
    const suggest = (item: Omit<PlanItem, "done" | "task" | "minutes"> & { routineKey: string }) => {
      const record = takeRecord(item.routineKey);
      if (skip.has(item.routineKey) && !record) return;
      (schoolDay ? plan.school : plan.home).push({
        ...item,
        minutes: DEFAULT_MINUTES,
        done: record?.completed ?? false,
        task: record,
      });
    };

    if (schoolDay && data.prepRule) {
      for (const c of classes) {
        const subject = matchSubject(c.subject, data.subjects);
        const hasPiece = own.some(
          (t) => t.homework?.dueDate === iso && t.subjectId === subject?.id
        );
        if (hasPiece) continue;
        const key = `prep-${c.id}`;
        suggest({
          key,
          routineKey: key,
          title: subject?.name === "영어" ? "영단어 암기" : `${subject?.name ?? c.subject} 숙제 마무리`,
          subjectId: subject?.id ?? "",
          why: `오늘 ${c.startTime} ${className(c)}`,
        });
      }
    }

    const tomorrow = weekdayOf(addDaysISO(iso, 1));
    const seen = new Set<string>();
    for (const p of data.periods
      .filter((x) => x.day === tomorrow)
      .sort((a, b) => a.period - b.period)) {
      const word = data.printSubjects.find((w) => p.subject.includes(w));
      if (!word || seen.has(word)) continue;
      seen.add(word);
      const subject = matchSubject(p.subject, data.subjects);
      const name = subject?.name ?? p.subject;
      const key = `print-${word}`;
      suggest({
        key,
        routineKey: key,
        title: `${name} 프린트 암기`,
        subjectId: subject?.id ?? "",
        why: `내일 ${p.period}교시 ${name}`,
      });
    }

    const busyNight = classes.some((c) => toMinutes(c.endTime) >= LATE_CLASS_END);
    for (const t of own) {
      const auto = schoolDay && (busyNight || plan.school.length === 0) ? "school" : "home";
      const place = schoolDay ? t.place ?? auto : "home";
      plan[place].push(fromTask(t));
    }
    for (const r of routines) {
      const record = takeRecord(r.id);
      if (skip.has(r.id) && !record) continue;
      plan[schoolDay ? r.place : "home"].push(fromRoutine(r, record));
    }
  }

  // 목록에서 지웠거나 모드가 바뀌었어도, 그날 해낸 기록은 보여 준다.
  records.forEach((t) => plan.home.push(fromTask(t)));
  return plan;
}

/* ----------------------- 방학: 빈 시간에 배치 ----------------------- */

export type Row = { start: number; end: number; past?: boolean } & (
  | { kind: "class"; cls: ClassRow }
  | { kind: "rest"; cls: ClassRow }
  | { kind: "event"; event: PlanEvent }
  | { kind: "task"; item: PlanItem; moved: boolean }
  | { kind: "meal"; name: string }
  | { kind: "gap" }
);

interface Span {
  start: number;
  end: number;
}

/** 식사 시간이 일정과 겹치면 그 일정이 끝난 뒤로 민다. */
function mealsAround(blocks: Span[]): (Span & { name: string })[] {
  const out: (Span & { name: string })[] = [];
  for (const meal of MEALS) {
    const hit = blocks.find((b) => meal.start < b.end && b.start < meal.end);
    if (!hit) {
      out.push(meal);
      continue;
    }
    const next = blocks.find((b) => b.start >= hit.end);
    const end = Math.min(hit.end + 60, next ? next.start : DAY_END);
    if (end - hit.end >= 20) out.push({ name: meal.name, start: hit.end, end });
  }
  return out;
}

function freeSpans(busy: Span[], from: number, to: number): Span[] {
  const out: Span[] = [];
  let cursor = from;
  for (const b of [...busy].sort((x, y) => x.start - y.start)) {
    if (b.start > cursor) out.push({ start: cursor, end: Math.min(b.start, to) });
    cursor = Math.max(cursor, b.end);
    if (cursor >= to) break;
  }
  if (cursor < to) out.push({ start: cursor, end: to });
  return out.filter((s) => s.end > s.start);
}

/**
 * 자리를 먼저 잡는 순서. 제시간이 아직 오지 않은 것이 먼저고, 남는 자리에
 * 마감이 있는 숙제, 놓친 목록, 나머지를 차례로 넣는다.
 */
function urgency(item: PlanItem, from: number): number {
  const day = 24 * 60;
  if (item.pref !== undefined && item.pref >= from) return item.pref;
  if (item.task?.homework) return day + (item.pref ?? day);
  if (item.pref !== undefined) return 3 * day + item.pref;
  return 5 * day;
}

export interface VacationLayout {
  from: number;
  rows: Row[];
  late: PlanItem[]; // 빈 시간이 없어 못 넣은 것
  room: number; // 쓸 수 있는 시간(분)
  need: number; // 남은 할 일(분)
}

/**
 * 방학 하루를 시간 순서로 펼친다. now를 주면(오늘) 지금 이후의 빈 시간에만
 * 넣고, 이미 한 일은 위쪽 지난 시간에 남긴다.
 */
export function layoutVacation(plan: DayPlan, now?: number): VacationLayout {
  const blocks = [
    ...plan.classes.map((cls) => ({
      kind: "class" as const,
      cls,
      start: toMinutes(cls.startTime),
      end: toMinutes(cls.endTime),
    })),
    ...plan.events
      .filter((e) => e.start !== undefined && e.end !== undefined && e.end > e.start)
      .map((event) => ({ kind: "event" as const, event, start: event.start!, end: event.end! })),
  ].sort((a, b) => a.start - b.start);

  const items = plan.home;
  const past = now === undefined ? [] : items.filter((i) => i.done);
  const open = now === undefined ? items : items.filter((i) => !i.done);

  const prefs = open.flatMap((i) => (i.pref === undefined ? [] : [i.pref]));
  const opening = Math.min(DAY_START, ...prefs, ...blocks.map((b) => b.start));
  const from = now === undefined ? opening : Math.max(opening, Math.ceil(now / 10) * 10);
  const closing = Math.min(
    24 * 60,
    Math.max(DAY_END, ...open.map((i) => (i.pref === undefined ? 0 : i.pref + i.minutes)))
  );

  const meals = mealsAround(blocks);
  const busy: Span[] = [
    ...blocks.map((b) => ({ start: b.start - BEFORE_CLASS, end: b.end })),
    ...meals,
  ];
  const placed: Extract<Row, { kind: "task" }>[] = [];
  const late: PlanItem[] = [];
  for (const item of [...open].sort((a, b) => urgency(a, from) - urgency(b, from))) {
    let best: { start: number; cost: number } | null = null;
    for (const span of freeSpans(busy, from, closing)) {
      if (span.end - span.start < item.minutes) continue;
      const want = item.pref ?? span.start;
      const start = Math.min(Math.max(want, span.start), span.end - item.minutes);
      const cost = item.pref === undefined ? span.start - from : Math.abs(start - want);
      if (!best || cost < best.cost) best = { start, cost };
    }
    if (!best) {
      late.push(item);
      continue;
    }
    const end = best.start + item.minutes;
    busy.push({ start: best.start, end });
    placed.push({
      kind: "task",
      item,
      start: best.start,
      end,
      moved: item.pref !== undefined && best.start !== item.pref,
    });
  }

  const upcoming: Row[] = [...blocks.filter((b) => b.end > from), ...placed];
  const last = Math.max(0, ...upcoming.map((r) => r.end));
  for (const m of meals) {
    if (m.end > from && m.start < last) {
      upcoming.push({ kind: "meal", name: m.name, start: Math.max(m.start, from), end: m.end });
    }
  }
  upcoming.sort((a, b) => a.start - b.start);

  const rows: Row[] = [];
  let cursor = from;
  for (const r of upcoming) {
    if (r.start - cursor >= 30) rows.push({ kind: "gap", start: cursor, end: r.start });
    rows.push(r);
    cursor = Math.max(cursor, r.end);
  }
  const rest: Row[] = plan.resting.map((cls) => ({
    kind: "rest",
    cls,
    start: toMinutes(cls.startTime),
    end: toMinutes(cls.endTime),
  }));
  const before: Row[] = [
    ...blocks.filter((b) => b.end <= from).map((b) => ({ ...b, past: true })),
    ...past.map((item) => ({
      kind: "task" as const,
      item,
      moved: false,
      past: true,
      start: item.pref ?? from,
      end: (item.pref ?? from) + item.minutes,
    })),
    ...rest.filter((r) => r.end <= from).map((r) => ({ ...r, past: true })),
  ].sort((a, b) => a.start - b.start);
  const after = [...rows, ...rest.filter((r) => r.end > from)].sort((a, b) => a.start - b.start);

  let room = Math.max(0, DAY_END - from);
  for (const b of [...blocks, ...meals]) {
    room -= Math.max(0, Math.min(b.end, DAY_END) - Math.max(b.start, from));
  }

  return {
    from,
    rows: [...before, ...after],
    late,
    room: Math.max(0, room),
    need: items.filter((i) => !i.done).reduce((sum, i) => sum + i.minutes, 0),
  };
}
