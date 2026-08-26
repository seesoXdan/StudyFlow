"use client";

import { getDocs } from "firebase/firestore";
import { colRef } from "./paths";
import {
  createDoc,
  patchDoc,
  removeDoc,
  upsertDoc,
  readCollection,
  createDoc as add,
} from "./db";
import { COLLECTIONS } from "@/types";
import type { StudyTask, Homework, Exam } from "@/types";
import { DEFAULT_SUBJECTS } from "./constants";
import { todayISO } from "./date";
import type {
  StudyTaskInput,
  HomeworkInput,
  WrongNoteInput,
  SchoolPeriodInput,
  AcademyClassInput,
  ReflectionInput,
  SettingsInput,
  SubjectInput,
  PlanBlockInput,
  SupplyInput,
  AssessmentInput,
  EventInput,
} from "./schemas";

/* ----------------------------- Subjects ------------------------------ */

/** Seed the 6 default subjects the first time the workspace is opened. */
export async function ensureDefaultSubjects(): Promise<void> {
  const snap = await getDocs(colRef(COLLECTIONS.subjects));
  if (!snap.empty) return;
  await Promise.all(
    DEFAULT_SUBJECTS.map((s, i) =>
      add(COLLECTIONS.subjects, {
        name: s.name,
        color: s.color,
        order: i,
        isDefault: true,
      })
    )
  );
}

export function addSubject(input: SubjectInput & { order: number }) {
  return createDoc(COLLECTIONS.subjects, { ...input, isDefault: false });
}
export function updateSubject(id: string, patch: Partial<SubjectInput>) {
  return patchDoc(COLLECTIONS.subjects, id, patch);
}
export function deleteSubject(id: string) {
  return removeDoc(COLLECTIONS.subjects, id);
}

/* ---------------------------- Study tasks ---------------------------- */

export function addStudyTask(input: StudyTaskInput) {
  return createDoc(COLLECTIONS.studyTasks, input);
}
export function updateStudyTask(id: string, patch: Partial<StudyTaskInput>) {
  return patchDoc(COLLECTIONS.studyTasks, id, patch);
}
export function deleteStudyTask(id: string) {
  return removeDoc(COLLECTIONS.studyTasks, id);
}

/* ------------------------------ Homework ----------------------------- */

export function addHomework(input: HomeworkInput) {
  return createDoc(COLLECTIONS.homework, input);
}
export function updateHomework(id: string, patch: Partial<HomeworkInput>) {
  return patchDoc(COLLECTIONS.homework, id, patch);
}
export function deleteHomework(id: string) {
  return removeDoc(COLLECTIONS.homework, id);
}

/* ---------------------------- Wrong notes ---------------------------- */

export function addWrongNote(input: WrongNoteInput) {
  return createDoc(COLLECTIONS.wrongNotes, input);
}
export function updateWrongNote(id: string, patch: Partial<WrongNoteInput>) {
  return patchDoc(COLLECTIONS.wrongNotes, id, patch);
}
export function deleteWrongNote(id: string) {
  return removeDoc(COLLECTIONS.wrongNotes, id);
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

/* ---------------------------- Reflections ---------------------------- */

/** Reflections are keyed by date (one per day). */
export function saveReflection(date: string, input: ReflectionInput) {
  return upsertDoc(COLLECTIONS.reflections, date, { ...input, date });
}
export function deleteReflection(date: string) {
  return removeDoc(COLLECTIONS.reflections, date);
}

/* ------------------------------ Settings ----------------------------- */

export function saveSettings(input: SettingsInput) {
  return upsertDoc(COLLECTIONS.settings, "settings", { ...input, id: "settings" });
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

/* ---------------------- Carry over incomplete ------------------------ */

/**
 * Roll incomplete study tasks and homework from past dates forward to today,
 * so unfinished work is never silently lost. Idempotent — safe to run on load.
 */
export async function rolloverIncomplete(): Promise<number> {
  const today = todayISO();
  let moved = 0;

  const tasks = await readCollection<StudyTask>(COLLECTIONS.studyTasks);
  await Promise.all(
    tasks
      .filter((t) => !t.completed && t.date < today)
      .map((t) => {
        moved += 1;
        return patchDoc(COLLECTIONS.studyTasks, t.id, { date: today });
      })
  );

  const homework = await readCollection<Homework>(COLLECTIONS.homework);
  await Promise.all(
    homework
      .filter((h) => !h.completed && h.dueDate < today)
      .map((h) => {
        moved += 1;
        return patchDoc(COLLECTIONS.homework, h.id, { dueDate: today });
      })
  );

  return moved;
}

/* --------------------------- Daily plan ------------------------------ */

export function addPlanBlock(input: PlanBlockInput) {
  return createDoc(COLLECTIONS.dailyPlan, input);
}
export function updatePlanBlock(id: string, patch: Partial<PlanBlockInput>) {
  return patchDoc(COLLECTIONS.dailyPlan, id, patch);
}
export function deletePlanBlock(id: string) {
  return removeDoc(COLLECTIONS.dailyPlan, id);
}

/* ---------------------- School supplies (준비물) --------------------- */

export function addSupply(input: SupplyInput) {
  return createDoc(COLLECTIONS.supplies, input);
}
export function updateSupply(id: string, patch: Partial<SupplyInput>) {
  return patchDoc(COLLECTIONS.supplies, id, patch);
}
export function deleteSupply(id: string) {
  return removeDoc(COLLECTIONS.supplies, id);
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

/* ---------------------------- Study logs ----------------------------- */

export function addStudyLog(entry: {
  minutes: number;
  date: string;
  subjectId?: string;
  taskId?: string;
  startedAt?: string;
  endedAt?: string;
}) {
  return createDoc(COLLECTIONS.studyLogs, entry);
}

/* -------------------------------- Exams -------------------------------- */

export function addExam(input: Omit<Exam, "id" | "createdAt" | "updatedAt">) {
  const now = new Date().toISOString();
  return createDoc(COLLECTIONS.exams, { ...input, createdAt: now, updatedAt: now });
}
export function updateExam(id: string, patch: Partial<Omit<Exam, "id" | "createdAt">>) {
  return patchDoc(COLLECTIONS.exams, id, { ...patch, updatedAt: new Date().toISOString() });
}
export function deleteExam(id: string) {
  return removeDoc(COLLECTIONS.exams, id);
}

/**
 * 범위 항목 하나를 체크/해제.
 * Firestore는 배열 원소 하나만 patch할 수 없어 papers 배열 전체를 다시 써준다.
 */
export function toggleScopeItem(
  exam: Exam & { id: string },
  paperId: string,
  itemId: string,
  done: boolean
) {
  const papers = exam.papers.map((p) =>
    p.id !== paperId
      ? p
      : { ...p, scope: p.scope.map((s) => (s.id === itemId ? { ...s, done } : s)) }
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
