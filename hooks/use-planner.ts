"use client";

import { useMemo } from "react";
import {
  useAcademySchedule,
  useDayOverrides,
  useEvents,
  useExams,
  useGoals,
  useRoutines,
  useSchoolSchedule,
  useSettings,
  useStudyTasks,
  useSubjects,
} from "./use-data";
import { DEFAULT_PRINT_SUBJECTS } from "@/lib/constants";
import { DAY_END, DAY_START, type PlannerData } from "@/lib/planner";

export function splitNames(text: string): string[] {
  return text.split(/[,，]/).map((t) => t.trim()).filter(Boolean);
}

/** 홈 화면이 하루 계획을 만드는 데 필요한 것을 한 번에 모은다. */
export function usePlannerData() {
  const { settings, loading: l1 } = useSettings();
  const { subjects, subjectMap, loading: l2 } = useSubjects();
  const { tasks, loading: l3 } = useStudyTasks();
  const { classes, loading: l4 } = useAcademySchedule();
  const { periods, loading: l5 } = useSchoolSchedule();
  const { events, loading: l6 } = useEvents();
  const { routines, loading: l7 } = useRoutines();
  const { overrides, loading: l8 } = useDayOverrides();
  const { goals, loading: l9 } = useGoals();
  const { exams, loading: l10 } = useExams();

  const data = useMemo<PlannerData>(
    () => ({
      season: settings?.season ?? "vacation",
      subjects,
      tasks,
      classes,
      periods,
      events,
      routines,
      goals,
      exams,
      overrides,
      prepRule: settings?.prepRule ?? true,
      printSubjects: splitNames(settings?.printSubjects ?? DEFAULT_PRINT_SUBJECTS),
      dayStart: settings?.dayStart ?? DAY_START,
      dayEnd: settings?.dayEnd ?? DAY_END,
    }),
    [settings, subjects, tasks, classes, periods, events, routines, goals, exams, overrides]
  );

  const loading = [l1, l2, l3, l4, l5, l6, l7, l8, l9, l10].some(Boolean);
  return { data, subjectMap, loading };
}
