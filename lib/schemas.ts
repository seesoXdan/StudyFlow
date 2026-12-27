import { z } from "zod";

/** Shared, friendly validation messages (Korean). */
const required = (label: string) => `${label}을(를) 입력해 주세요`;

export const subjectSchema = z.object({
  name: z.string().trim().min(1, required("과목명")).max(20, "20자 이하로 입력해 주세요"),
  color: z.string().regex(/^#([0-9a-fA-F]{6})$/, "색상을 선택해 주세요"),
});
export type SubjectInput = z.infer<typeof subjectSchema>;

export const assessmentSchema = z
  .object({
    subjectId: z.string().optional(),
    title: z.string().trim().min(1, required("수행평가 내용")).max(80),
    startDate: z.string().min(1, "시작일을 선택해 주세요"),
    endDate: z.string().min(1, "종료일을 선택해 주세요"),
    memo: z.string().max(500).optional(),
    done: z.boolean().default(false),
  })
  .refine((v) => v.endDate >= v.startDate, {
    message: "종료일은 시작일보다 빠를 수 없어요",
    path: ["endDate"],
  });
export type AssessmentInput = z.infer<typeof assessmentSchema>;

export const eventSchema = z
  .object({
    date: z.string().min(1, "날짜를 선택해 주세요"),
    endDate: z.string().optional().or(z.literal("")),
    startTime: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")),
    endTime: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")),
    title: z.string().trim().min(1, required("일정 내용")).max(60),
    category: z.string().min(1).default("개인활동"),
    memo: z.string().max(300).optional(),
  })
  .refine((v) => !v.endDate || v.endDate >= v.date, {
    message: "종료일은 시작일보다 빠를 수 없어요",
    path: ["endDate"],
  })
  .refine(
    (v) => !v.startTime || !v.endTime || v.endTime >= v.startTime,
    { message: "종료 시간은 시작 시간보다 늦어야 해요", path: ["endTime"] }
  );
export type EventInput = z.infer<typeof eventSchema>;

export const studyTaskSchema = z
  .object({
    subjectId: z.string().min(1, "과목을 선택해 주세요"),
    title: z.string().trim().min(1, required("공부 제목")).max(60),
    date: z.string().min(1, "날짜를 선택해 주세요"),
    startTime: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")),
    endTime: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")),
    memo: z.string().max(500).optional(),
    completed: z.boolean().default(false),
    place: z.enum(["school", "home"]).optional(),
  })
  .refine(
    (v) => !v.startTime || !v.endTime || v.endTime >= v.startTime,
    { message: "종료 시간은 시작 시간보다 늦어야 해요", path: ["endTime"] }
  );
export type StudyTaskInput = z.infer<typeof studyTaskSchema>;

/* ------------------------------- Exams -------------------------------- */

export const scopeItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().trim().min(1).max(120),
  done: z.boolean().default(false),
  doneDate: z.string().optional(),
  source: z.enum(["manual", "ocr"]).optional(),
});
export type ScopeItemInput = z.infer<typeof scopeItemSchema>;

export const examPaperSchema = z.object({
  id: z.string().min(1),
  subjectId: z.string().optional(),
  subjectName: z.string().max(20).optional(),
  date: z.string().min(1, "시험일을 선택해 주세요"),
  // 교시 칸을 비우면 ""가 들어온다. 0으로 바뀌어 저장이 막히지 않게 먼저 비운다.
  period: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z.coerce.number().int().min(1, "교시는 1~8로 적어 주세요").max(8, "교시는 1~8로 적어 주세요").optional()
  ),
  scope: z.array(scopeItemSchema).max(50).default([]),
  memo: z.string().max(300).optional(),
  ready: z.boolean().default(false),
});
export type ExamPaperInput = z.infer<typeof examPaperSchema>;

export const examSchema = z
  .object({
    title: z.string().trim().min(1, required("시험 이름")).max(40),
    kind: z.enum(["midterm", "final", "mock", "other"]).default("midterm"),
    startDate: z.string().min(1, "시작일을 선택해 주세요"),
    endDate: z.string().min(1, "종료일을 선택해 주세요"),
    papers: z.array(examPaperSchema).default([]),
    goal: z.string().max(80).optional(),
    memo: z.string().max(500).optional(),
  })
  .refine((v) => v.endDate >= v.startDate, {
    message: "종료일은 시작일보다 빠를 수 없어요",
    path: ["endDate"],
  })
  .refine(
    (v) => v.papers.every((p) => p.date >= v.startDate && p.date <= v.endDate),
    { message: "과목 시험일은 시험 기간 안에 있어야 해요", path: ["papers"] }
  );
export type ExamInput = z.infer<typeof examSchema>;

export const schoolPeriodSchema = z.object({
  day: z.enum(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]),
  period: z.coerce.number().int().min(1).max(12),
  subject: z.string().trim().min(1, required("과목")).max(20),
  teacher: z.string().max(20).optional(),
  memo: z.string().max(200).optional(),
});
export type SchoolPeriodInput = z.infer<typeof schoolPeriodSchema>;

export const academyClassSchema = z
  .object({
    day: z.enum(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]),
    academy: z.string().trim().min(1, required("학원 이름")).max(30),
    subject: z.string().trim().min(1, required("과목")).max(20),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "시작 시간을 입력해 주세요"),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, "종료 시간을 입력해 주세요"),
    season: z.enum(["vacation", "semester"]).optional(),
    memo: z.string().max(200).optional(),
  })
  .refine((v) => v.endTime > v.startTime, {
    message: "종료 시간은 시작 시간보다 늦어야 해요",
    path: ["endTime"],
  });
export type AcademyClassInput = z.infer<typeof academyClassSchema>;
