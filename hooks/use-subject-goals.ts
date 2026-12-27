"use client";

import { useMemo } from "react";
import { useGrades, useSubjects } from "./use-data";
import { subjectGoals, type SubjectGoal } from "@/lib/grades";
import { matchSubject } from "@/lib/planner";
import type { Exam } from "@/types";

/** 한 학기의 과목별 "지난 등급 → 목표". 시험을 주면 그 시험을 보는 과목만. */
export function useSubjectGoals(term: string, exam?: Exam): SubjectGoal[] {
  const { subjects, subjectMap } = useSubjects();
  const { grades } = useGrades();

  return useMemo(() => {
    const taking = exam?.papers.map(
      (p) =>
        (p.subjectId && subjectMap.get(p.subjectId)?.name) ||
        matchSubject(p.subjectName ?? "", subjects)?.name
    );
    const names = subjects
      .map((s) => s.name)
      .filter((name) => !taking?.length || taking.includes(name));
    return subjectGoals(names, grades, term);
  }, [subjects, subjectMap, grades, term, exam]);
}
