"use client";

import Link from "next/link";
import { FileText, Target } from "lucide-react";
import { differenceInCalendarDays, parseISO } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { RaiseChips } from "@/components/exams/raise-chips";
import { useUpcomingExam } from "@/hooks/use-exam";
import { useSubjectMap } from "@/hooks/use-data";
import { useSubjectGoals } from "@/hooks/use-subject-goals";
import { paperProgress, type Progress as ScopeProgress } from "@/lib/exam";
import { ddayLabel, todayISO } from "@/lib/date";
import { goalTerm, termLabel, termOf } from "@/lib/grades";
import { examKindLabel, examKindColor } from "@/lib/constants";
import type { Exam } from "@/types";

/** 홈 화면 맨 위. 다가오는 시험이 있으면 D-day 카드, 없으면 다음 학기 과목별 목표. */
export function ExamDday() {
  const { exam, progress, isOngoing, loading } = useUpcomingExam();
  if (loading) return <Skeleton className="h-40 w-full rounded-2xl" />;
  if (!exam || !progress) return <TermGoals />;
  return <ExamCard exam={exam} progress={progress} isOngoing={isOngoing} />;
}

function TermGoals() {
  const term = goalTerm(todayISO());
  const goals = useSubjectGoals(term);
  if (goals.every((g) => g.target === undefined)) return null;

  return (
    <Link
      href="/exams/?tab=grades"
      className="block rounded-xl bg-muted px-3.5 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
        <Target className="h-4 w-4 text-ink" />
        {termLabel(term)} 목표
      </span>
      <RaiseChips goals={goals} chip="bg-primary text-primary-foreground" />
    </Link>
  );
}

/**
 * 시험 전: D-day + "오늘까지 체크한 범위" 퍼센트(오늘부터 채워짐, 시험날 갑자기 100%가 아님).
 * 시험 기간 중: "N일차 / 총 일수" + 오늘 볼 과목의 범위만 보여준다.
 */
function ExamCard({
  exam,
  progress,
  isOngoing,
}: {
  exam: Exam;
  progress: ScopeProgress;
  isOngoing: boolean;
}) {
  const { subjectMap } = useSubjectMap();
  const goals = useSubjectGoals(termOf(exam.startDate), exam);

  const color = examKindColor(exam.kind);
  const today = todayISO();

  const dayLabel = isOngoing
    ? (() => {
        const totalDays =
          differenceInCalendarDays(parseISO(exam.endDate), parseISO(exam.startDate)) + 1;
        const dayN =
          differenceInCalendarDays(parseISO(today), parseISO(exam.startDate)) + 1;
        return `시험 ${dayN}일차 / ${totalDays}일`;
      })()
    : ddayLabel(exam.startDate);

  const papersToShow = exam.papers.filter(
    (p) => p.scope.length > 0 && (!isOngoing || p.date === today)
  );
  // 지난 과목은 빼고, 아직 체크하지 않은 범위를 남은 날로 나눈다.
  const left = exam.papers
    .filter((p) => p.date >= today)
    .reduce((n, p) => n + p.scope.filter((s) => !s.done).length, 0);
  const daysLeft = Math.max(1, differenceInCalendarDays(parseISO(exam.startDate), parseISO(today)));
  const hasScope = exam.papers.some((p) => p.scope.length > 0);

  const subjectRows = papersToShow.map((p) => {
    const name =
      (p.subjectId && subjectMap.get(p.subjectId)?.name) || p.subjectName || "과목";
    return { id: p.id, name, ...paperProgress(p) };
  });

  return (
    <Link href="/exams">
      <Card className="border-0 text-white shadow-card" style={{ backgroundColor: color }}>
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 opacity-90" />
              <span className="text-xs font-semibold opacity-90">
                {examKindLabel(exam.kind)}
              </span>
            </div>
            <span className="text-xs font-medium opacity-90">{dayLabel}</span>
          </div>

          <h3 className="mt-2 text-lg font-bold tracking-tight">{exam.title}</h3>

          {exam.goal && (
            <div
              className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-bold shadow-sm"
              style={{ color }}
            >
              <Target className="h-4 w-4 shrink-0" />
              {exam.goal}
            </div>
          )}

          <RaiseChips goals={goals} chip="bg-black/20" className="mt-2.5" />

          {!hasScope && (
            <p className="mt-3 rounded-xl bg-black/20 px-3 py-2.5 text-sm font-semibold">
              아직 시험 범위가 없어요. 눌러서 사진으로 넣어 보세요.
            </p>
          )}

          {hasScope && !isOngoing && left > 0 && (
            <p className="mt-3 text-sm font-semibold">
              남은 범위 {left}개, 하루에 {Math.ceil(left / daysLeft)}개씩 하면 돼요
            </p>
          )}

          <div className={hasScope ? "mt-3" : "hidden"}>
            <div className="flex items-center justify-between text-xs opacity-90">
              <span>{isOngoing ? "오늘 볼 과목 범위" : "오늘까지 체크한 범위"}</span>
              <span className="font-semibold">{progress.percent}%</span>
            </div>
            <Progress
              value={progress.percent}
              className="mt-1.5 h-2 bg-white/25"
              indicatorClassName="bg-white"
            />
          </div>

          {hasScope && subjectRows.length > 0 && (
            <div className="mt-3 space-y-1.5">
              {subjectRows.map((row) => (
                <div key={row.id} className="flex items-center gap-2 text-xs">
                  <span className="w-14 shrink-0 truncate opacity-90">{row.name}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/25">
                    <div
                      className="h-full rounded-full bg-white transition-all"
                      style={{ width: `${row.percent}%` }}
                    />
                  </div>
                  <span className="w-8 shrink-0 text-right font-medium opacity-90">
                    {row.percent}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
