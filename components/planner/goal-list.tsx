"use client";

import { ChevronRight } from "lucide-react";
import { SubjectDot } from "@/components/cards/subject-dot";
import { countLabel, rangeLabel } from "@/lib/amount";
import { formatMonthDay } from "@/lib/date";
import { goalStatus, type GoalStatus, type PaceData } from "@/lib/pace";
import { cn } from "@/lib/utils";
import { daysLabel } from "./quick-add";
import type { Goal } from "@/types";

type Row = Goal & { id: string };

/** "2월 28일까지 매일 10문제" */
export function paceLabel(goal: Row, status: GoalStatus): string {
  if (status.left === 0) return "다 했어요";
  if (status.days === 0) return "할 날이 남지 않았어요. 눌러서 끝내는 날을 늘려 주세요.";
  const days = goal.days.length === 7 ? "매일" : daysLabel(goal.days);
  return `${formatMonthDay(goal.dueDate)}까지 ${days} ${countLabel(status.perDay, goal.unit, goal.title)}`;
}

/** 끝나는 날까지 나눠 하는 공부의 진도. */
export function GoalList({
  goals,
  data,
  today,
  colorOf,
  onOpen,
}: {
  goals: Row[];
  data: PaceData;
  today: string;
  colorOf: (subjectId: string) => string;
  onOpen: (id: string) => void;
}) {
  return (
    <section>
      <h3 className="mb-2.5 text-lg font-extrabold tracking-tight">나눠 하는 공부</h3>
      <ul className="space-y-2">
        {goals.map((goal) => {
          const status = goalStatus(goal, data, today);
          const stuck = status.left > 0 && status.days === 0;
          return (
            <li key={goal.id}>
              <button
                type="button"
                onClick={() => onOpen(goal.id)}
                className="w-full rounded-xl border border-border bg-card px-3.5 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex items-center gap-2">
                  <SubjectDot color={colorOf(goal.subjectId)} className="h-2.5 w-2.5" />
                  <span className="min-w-0 flex-1 text-base font-semibold">{goal.title}</span>
                  <span className="text-sm font-semibold tabular-nums">{status.percent}%</span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </span>
                <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <span
                    className="block h-full rounded-full bg-primary transition-all"
                    style={{ width: `${status.percent}%` }}
                  />
                </span>
                <span className="mt-1.5 block text-[13px] tabular-nums text-muted-foreground">
                  {rangeLabel(goal.from, goal.to, goal.unit)}
                  {status.done < goal.from
                    ? ", 아직 시작 전이에요"
                    : ` 중 ${status.done}${goal.unit}까지 했어요`}
                </span>
                <span className={cn("block text-[13px]", stuck ? "text-alert" : "text-muted-foreground")}>
                  {paceLabel(goal, status)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
