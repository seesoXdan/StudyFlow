"use client";

import { useMemo } from "react";
import { eachDayOfInterval, parseISO } from "date-fns";
import {
  useStudyTasks,
  useEvents,
  useExams,
  useSubjectMap,
} from "./use-data";
import { statusFromFlags, type DayStatus } from "@/lib/calendar";
import { eventCategoryColor, examKindColor } from "@/lib/constants";
import { toISODate } from "@/lib/date";

export interface EventBar {
  color: string;
  kind: "single" | "start" | "middle" | "end";
  title: string;
}

/**
 * Expand events (including multi-day) and exam papers into per-day bar
 * segments for the calendar grid. Exam papers are always single-day bars
 * labeled with the subject name.
 */
export function useEventBars() {
  const { events } = useEvents();
  const { exams } = useExams();
  const { subjectMap } = useSubjectMap();

  return useMemo(() => {
    const map = new Map<string, EventBar[]>();

    for (const e of events) {
      const start = e.date;
      const end = e.endDate && e.endDate >= e.date ? e.endDate : e.date;
      const color = eventCategoryColor(e.category);
      const days = eachDayOfInterval({
        start: parseISO(start),
        end: parseISO(end),
      }).map((d) => toISODate(d));
      days.forEach((iso, i) => {
        const kind: EventBar["kind"] =
          days.length === 1
            ? "single"
            : i === 0
              ? "start"
              : i === days.length - 1
                ? "end"
                : "middle";
        const arr = map.get(iso) ?? [];
        arr.push({ color, kind, title: e.title });
        map.set(iso, arr);
      });
    }

    for (const exam of exams) {
      const color = examKindColor(exam.kind);
      for (const p of exam.papers) {
        const name =
          (p.subjectId && subjectMap.get(p.subjectId)?.name) ||
          p.subjectName ||
          exam.title;
        const arr = map.get(p.date) ?? [];
        arr.push({ color, kind: "single", title: name });
        map.set(p.date, arr);
      }
    }

    return map;
  }, [events, exams, subjectMap]);
}

interface DayStudy {
  id: string;
  title: string;
  subjectId: string;
  completed: boolean;
}

export interface DayAgg {
  study: DayStudy[];
  status: DayStatus;
}

const EMPTY: DayAgg = { study: [], status: "none" };

/** 날짜별 공부. 체크한 시험 범위도 그날 한 공부로 센다. */
export function useCalendarData() {
  const { tasks, loading } = useStudyTasks();
  const { exams } = useExams();

  const byDate = useMemo(() => {
    const map = new Map<string, DayAgg>();
    const put = (date: string, study: DayStudy) => {
      const agg = map.get(date) ?? { study: [], status: "none" };
      agg.study.push(study);
      map.set(date, agg);
    };
    for (const t of tasks) put(t.date, t);
    for (const paper of exams.flatMap((e) => e.papers)) {
      for (const s of paper.scope) {
        if (!s.done || !s.doneDate) continue;
        put(s.doneDate, {
          id: s.id,
          title: s.text,
          subjectId: paper.subjectId ?? "",
          completed: true,
        });
      }
    }
    map.forEach((agg) => {
      agg.status = statusFromFlags(agg.study.map((s) => s.completed));
    });
    return map;
  }, [tasks, exams]);

  return { byDate, loading };
}

export function getDayAgg(
  byDate: Map<string, DayAgg>,
  iso: string
): DayAgg {
  return byDate.get(iso) ?? EMPTY;
}
