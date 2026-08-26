"use client";

import { useMemo } from "react";
import { useExams } from "./use-data";
import { todayISO } from "@/lib/date";
import { examProgress } from "@/lib/exam";
import type { Exam } from "@/types";

type WithId<T> = T & { id: string };

/**
 * 홈 화면 D-day 카드용 — "지금 가장 임박한 시험"을 고른다.
 * 오늘이 시험 기간(startDate~endDate) 안이면 그 시험을 최우선으로,
 * 아니면 시작일이 가장 가까운(미래) 시험을 고른다. 지난 시험은 제외.
 */
export function useUpcomingExam() {
  const { exams, loading } = useExams();

  const exam = useMemo(() => {
    const today = todayISO();
    const upcoming = exams.filter((e) => e.endDate >= today) as WithId<Exam>[];
    if (upcoming.length === 0) return undefined;

    const ongoing = upcoming.find((e) => e.startDate <= today && e.endDate >= today);
    if (ongoing) return ongoing;

    return [...upcoming].sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
  }, [exams]);

  const progress = useMemo(() => (exam ? examProgress(exam) : undefined), [exam]);
  const isOngoing = !!exam && exam.startDate <= todayISO() && exam.endDate >= todayISO();

  return { exam, progress, isOngoing, loading };
}
