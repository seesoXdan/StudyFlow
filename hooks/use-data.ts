"use client";

import { useMemo } from "react";
import { orderBy } from "firebase/firestore";
import { useCollection, useDocData } from "./use-firestore";
import { useAuth } from "./use-auth";
import { COLLECTIONS } from "@/types";
import { DEFAULT_SUBJECTS, ELECTIVE_SUBJECTS } from "@/lib/constants";
import type {
  Subject,
  StudyTask,
  Settings,
  SchoolPeriod,
  AcademyClass,
  Assessment,
  CalendarEvent,
  Exam,
  Goal,
  Routine,
  DayOverride,
  PushServer,
  TermGrades,
} from "@/types";

type WithId<T> = T & { id: string };

/** Selectable subjects to show before Firebase is connected (preview mode). */
const FALLBACK_SUBJECTS: WithId<Subject>[] = [
  ...DEFAULT_SUBJECTS,
  ...ELECTIVE_SUBJECTS,
].map((s, i) => ({
  id: `preview-${s.name}`,
  name: s.name,
  color: s.color,
  order: i,
  isDefault: true,
  createdAt: "",
}));

/**
 * 과목 목록. 예전에 기본 과목이 두 번씩 등록된 적이 있어서 이름이 같은 것은
 * 하나로 합쳐 보여 준다. 기록은 어느 쪽 id를 갖고 있든 subjectMap으로 찾는다.
 */
export function useSubjects() {
  const { configured } = useAuth();
  const { data, loading } = useCollection<Subject>(COLLECTIONS.subjects, [
    orderBy("order", "asc"),
  ]);
  const { subjects, subjectMap, idsByName } = useMemo(() => {
    const byName = new Map<string, WithId<Subject>>();
    const map = new Map<string, WithId<Subject>>();
    const ids = new Map<string, string[]>();
    for (const s of configured ? data : FALLBACK_SUBJECTS) {
      const shown = byName.get(s.name) ?? s;
      byName.set(s.name, shown);
      map.set(s.id, shown);
      ids.set(s.name, [...(ids.get(s.name) ?? []), s.id]);
    }
    return { subjects: Array.from(byName.values()), subjectMap: map, idsByName: ids };
  }, [configured, data]);
  return { subjects, subjectMap, idsByName, loading: configured && loading };
}

/** id → Subject lookup for rendering subject names/colors. */
export function useSubjectMap() {
  const { subjects, subjectMap, loading } = useSubjects();
  return { subjectMap, subjects, loading };
}

/** 과목 id는 합쳐진 과목의 id로 맞춰서 돌려준다. */
export function useStudyTasks() {
  const { data, loading } = useCollection<StudyTask>(COLLECTIONS.studyTasks);
  const { subjectMap } = useSubjects();
  const tasks = useMemo(
    () =>
      data.map((t) => {
        const shown = subjectMap.get(t.subjectId);
        return shown && shown.id !== t.subjectId ? { ...t, subjectId: shown.id } : t;
      }),
    [data, subjectMap]
  );
  return { tasks, loading };
}

export function useSchoolSchedule() {
  const { data, loading } = useCollection<SchoolPeriod>(
    COLLECTIONS.schoolSchedule
  );
  return { periods: data, loading };
}

export function useAcademySchedule() {
  const { data, loading } = useCollection<AcademyClass>(
    COLLECTIONS.academySchedule
  );
  return { classes: data, loading };
}

export function useRoutines() {
  const { data, loading } = useCollection<Routine>(COLLECTIONS.routines);
  const routines = useMemo(
    () =>
      [...data].sort(
        (a, b) =>
          (a.startTime || "99").localeCompare(b.startTime || "99") ||
          (a.createdAt ?? "").localeCompare(b.createdAt ?? "")
      ),
    [data]
  );
  return { routines, loading };
}

/** 끝나는 날까지 나눠 하는 공부. 먼저 끝내야 하는 것부터. */
export function useGoals() {
  const { data, loading } = useCollection<Goal>(COLLECTIONS.goals);
  const goals = useMemo(
    () => [...data].sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.title.localeCompare(b.title)),
    [data]
  );
  return { goals, loading };
}

/** 날짜 → 그날의 예외(휴강, 빼기, 숙제 없음). */
export function useDayOverrides() {
  const { data, loading } = useCollection<DayOverride>(COLLECTIONS.dayOverrides);
  const overrides = useMemo(() => new Map(data.map((d) => [d.id, d])), [data]);
  return { overrides, loading };
}

export function useAssessments() {
  const { data, loading } = useCollection<Assessment>(COLLECTIONS.assessments);
  return { assessments: data, loading };
}

export function useEvents() {
  const { data, loading } = useCollection<CalendarEvent>(COLLECTIONS.events);
  return { events: data, loading };
}

export function useSettings() {
  const { data, loading } = useDocData<Settings>(
    COLLECTIONS.settings,
    "settings"
  );
  return { settings: data, loading };
}

export function useExams() {
  const { data, loading } = useCollection<Exam>(COLLECTIONS.exams);
  return { exams: data, loading };
}

/** 학기("2026-2") → 과목별 성적과 목표. */
export function useGrades() {
  const { data, loading } = useCollection<TermGrades>(COLLECTIONS.grades);
  const grades = useMemo(() => new Map(data.map((d) => [d.id, d])), [data]);
  return { grades, loading };
}

/** 알림을 보내는 쪽이 적어 둔 정보. 아직 연결하지 않았으면 null. */
export function usePushServer() {
  const { data } = useDocData<PushServer>(COLLECTIONS.settings, "push");
  return { server: data };
}
