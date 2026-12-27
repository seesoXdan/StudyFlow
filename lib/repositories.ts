"use client";

import { arrayRemove, arrayUnion, deleteField, getDocs } from "firebase/firestore";
import { colRef } from "./paths";
import { createDoc, nowISO, patchDoc, readCollection, removeDoc, upsertDoc } from "./db";
import { COLLECTIONS } from "@/types";
import type { DayOverride, Exam, Goal, PushDevice, Routine, Settings, StudyTask } from "@/types";
import { DEFAULT_SUBJECTS } from "./constants";
import { todayISO } from "./date";
import { isStale, plannedDateOf } from "./planner";
import type {
  AcademyClassInput,
  AssessmentInput,
  EventInput,
  SchoolPeriodInput,
  SubjectInput,
} from "./schemas";

/* ----------------------------- Subjects ------------------------------ */

/**
 * 처음 열었을 때 기본 과목 6개를 넣는다. 두 기기가 동시에 처음 열어도 겹쳐
 * 만들지 않도록 문서 id를 고정한다.
 */
export async function ensureDefaultSubjects(): Promise<void> {
  const snap = await getDocs(colRef(COLLECTIONS.subjects));
  if (!snap.empty) return;
  await Promise.all(
    DEFAULT_SUBJECTS.map((s, i) =>
      upsertDoc(COLLECTIONS.subjects, `default-${i}`, {
        name: s.name,
        color: s.color,
        order: i,
        isDefault: true,
        createdAt: nowISO(),
      })
    )
  );
}

export function addSubject(input: SubjectInput & { order: number }) {
  return createDoc(COLLECTIONS.subjects, { ...input, isDefault: false });
}
export function updateSubjects(ids: string[], patch: Partial<SubjectInput>) {
  return Promise.all(ids.map((id) => patchDoc(COLLECTIONS.subjects, id, patch)));
}
export function deleteSubjects(ids: string[]) {
  return Promise.all(ids.map((id) => removeDoc(COLLECTIONS.subjects, id)));
}

/* ---------------------------- Study tasks ---------------------------- */

type TaskFields = Omit<StudyTask, "id" | "createdAt" | "updatedAt">;

export function addStudyTask(input: TaskFields) {
  return createDoc(COLLECTIONS.studyTasks, {
    ...input,
    plannedDate: input.plannedDate ?? input.date,
  });
}

/** 날짜를 직접 옮기면 그날이 새로 하기로 한 날이 된다. */
export function updateStudyTask(id: string, patch: Partial<TaskFields>) {
  const moved = patch.date && patch.plannedDate === undefined ? { plannedDate: patch.date } : {};
  return patchDoc(COLLECTIONS.studyTasks, id, { ...patch, ...moved });
}
export function deleteStudyTask(id: string) {
  return removeDoc(COLLECTIONS.studyTasks, id);
}

/** 자동으로 뜬 항목을 체크하면 그날의 기록으로 남긴다. 두 번 눌러도 하나만 남는다. */
export function recordRoutine(
  input: Pick<TaskFields, "title" | "subjectId" | "date" | "goalMinutes" | "goal"> & {
    routineKey: string;
  }
) {
  const id = `routine_${input.date}_${input.routineKey.replace(/\//g, "_")}`;
  return upsertDoc(COLLECTIONS.studyTasks, id, {
    ...input,
    plannedDate: input.date,
    completed: true,
    createdAt: nowISO(),
  });
}

/**
 * 못 끝낸 공부를 오늘로 넘긴다. 처음 하기로 한 날에서 3일이 지난 것은 넘기지
 * 않는다 (홈의 "예전에 못 끝낸 것"에 모인다). 여러 번 불러도 결과가 같다.
 */
export async function rolloverIncomplete(): Promise<void> {
  const today = todayISO();
  const tasks = await readCollection<StudyTask>(COLLECTIONS.studyTasks);
  await Promise.all(
    tasks
      .filter((t) => !t.completed && !t.routineKey && t.date < today && !isStale(t, today))
      .map((t) =>
        patchDoc(COLLECTIONS.studyTasks, t.id, { date: today, plannedDate: plannedDateOf(t) })
      )
  );
}

/* ------------------------------ Routines ----------------------------- */

type RoutineFields = Omit<Routine, "id" | "createdAt" | "updatedAt">;

export function addRoutine(input: RoutineFields) {
  return createDoc(COLLECTIONS.routines, input);
}
export function updateRoutine(id: string, patch: Partial<RoutineFields>) {
  return patchDoc(COLLECTIONS.routines, id, patch);
}
export function deleteRoutine(id: string) {
  return removeDoc(COLLECTIONS.routines, id);
}

/* -------------------------- 나눠 하는 공부 --------------------------- */

type GoalFields = Omit<Goal, "id" | "createdAt" | "updatedAt">;

export function addGoal(input: GoalFields) {
  return createDoc(COLLECTIONS.goals, input);
}
export function updateGoal(id: string, patch: Partial<GoalFields>) {
  return patchDoc(COLLECTIONS.goals, id, patch);
}
export function deleteGoal(id: string) {
  return removeDoc(COLLECTIONS.goals, id);
}
/** 지운 것을 되돌린다. 체크한 기록이 이어지도록 같은 id로 되살린다. */
export function restoreGoal({ id, ...fields }: Goal) {
  return upsertDoc(COLLECTIONS.goals, id, fields, { merge: false });
}

/* ---------------------------- Day overrides -------------------------- */

/** 하루짜리 예외(휴강, 이날만 빼기, 숙제 없음)를 켜고 끈다. */
export function setDayFlag(
  date: string,
  field: keyof Pick<DayOverride, "off" | "skip" | "noHomework">,
  value: string,
  on: boolean
) {
  return upsertDoc(COLLECTIONS.dayOverrides, date, {
    date,
    [field]: on ? arrayUnion(value) : arrayRemove(value),
  });
}

/* -------------------------- School schedule -------------------------- */

export function addSchoolPeriod(input: SchoolPeriodInput) {
  return createDoc(COLLECTIONS.schoolSchedule, input);
}
export function updateSchoolPeriod(id: string, patch: Partial<SchoolPeriodInput>) {
  return patchDoc(COLLECTIONS.schoolSchedule, id, patch);
}
export function deleteSchoolPeriod(id: string) {
  return removeDoc(COLLECTIONS.schoolSchedule, id);
}

/* -------------------------- Academy schedule ------------------------- */

export function addAcademyClass(input: AcademyClassInput) {
  return createDoc(COLLECTIONS.academySchedule, input);
}
export function updateAcademyClass(id: string, patch: Partial<AcademyClassInput>) {
  return patchDoc(COLLECTIONS.academySchedule, id, patch);
}
export function deleteAcademyClass(id: string) {
  return removeDoc(COLLECTIONS.academySchedule, id);
}

/* ------------------------------ Settings ----------------------------- */

export function saveSettings(patch: Partial<Omit<Settings, "id" | "updatedAt">>) {
  return upsertDoc(COLLECTIONS.settings, "settings", { ...patch, id: "settings" });
}

/* -------------------------- Calendar events -------------------------- */

export function addEvent(input: EventInput) {
  return createDoc(COLLECTIONS.events, input);
}
export function updateEvent(id: string, patch: Partial<EventInput>) {
  return patchDoc(COLLECTIONS.events, id, patch);
}
export function deleteEvent(id: string) {
  return removeDoc(COLLECTIONS.events, id);
}

/* --------------------- Assessments (수행평가) ------------------------ */

export function addAssessment(input: AssessmentInput) {
  return createDoc(COLLECTIONS.assessments, input);
}
export function updateAssessment(id: string, patch: Partial<AssessmentInput>) {
  return patchDoc(COLLECTIONS.assessments, id, patch);
}
export function deleteAssessment(id: string) {
  return removeDoc(COLLECTIONS.assessments, id);
}

/* -------------------------------- Exams -------------------------------- */

export function addExam(input: Omit<Exam, "id" | "createdAt" | "updatedAt">) {
  return createDoc(COLLECTIONS.exams, input);
}
export function updateExam(id: string, patch: Partial<Omit<Exam, "id" | "createdAt">>) {
  return patchDoc(COLLECTIONS.exams, id, patch);
}
export function deleteExam(id: string) {
  return removeDoc(COLLECTIONS.exams, id);
}

/**
 * 범위 항목 하나를 체크/해제. 홈에서 오늘 몫을 셀 수 있게 체크한 날도 적는다.
 * Firestore는 배열 원소 하나만 patch할 수 없어 papers 배열 전체를 다시 써준다.
 */
export function toggleScopeItem(
  exam: Exam & { id: string },
  paperId: string,
  itemId: string,
  done: boolean
) {
  const doneDate = done ? todayISO() : undefined;
  const papers = exam.papers.map((p) =>
    p.id !== paperId
      ? p
      : { ...p, scope: p.scope.map((s) => (s.id === itemId ? { ...s, done, doneDate } : s)) }
  );
  return updateExam(exam.id, { papers });
}

/** 한 과목의 시험 범위 전체를 교체 (직접 입력/사진 인식 저장 시 사용). */
export function setPaperScope(
  exam: Exam & { id: string },
  paperId: string,
  scope: Exam["papers"][number]["scope"]
) {
  const papers = exam.papers.map((p) => (p.id !== paperId ? p : { ...p, scope }));
  return updateExam(exam.id, { papers });
}

/* ----------------------------- 성적과 목표 ----------------------------- */

/** 한 과목의 등급을 적는다. null이면 지운다. */
export function setGrades(
  term: string,
  field: "results" | "targets",
  grades: Record<string, number | null>
) {
  const values = Object.fromEntries(
    Object.entries(grades).map(([name, grade]) => [name, grade ?? deleteField()])
  );
  return upsertDoc(COLLECTIONS.grades, term, { id: term, [field]: values });
}

/* ------------------------------- 알림 -------------------------------- */

export function savePushDevice({ id, ...fields }: Omit<PushDevice, "updatedAt" | "testAt">) {
  return upsertDoc(COLLECTIONS.pushDevices, id, fields);
}
export function askTestPush(id: string) {
  return patchDoc(COLLECTIONS.pushDevices, id, { testAt: nowISO() });
}
export function removePushDevice(id: string) {
  return removeDoc(COLLECTIONS.pushDevices, id);
}
