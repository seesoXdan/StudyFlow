"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Plus,
  FileText,
  MoreHorizontal,
  Pencil,
  Trash2,
  Camera,
  ChevronDown,
  Edit3,
  Target,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { SubjectDot } from "@/components/cards/subject-dot";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ExamFormDialog } from "@/components/forms/exam-form-dialog";
import { ScopeOcrDialog } from "@/components/forms/scope-ocr-dialog";
import { ScopeFormDialog } from "@/components/forms/scope-form-dialog";
import { useExams, useGrades, useSubjectMap } from "@/hooks/use-data";
import {
  addExam,
  updateExam,
  deleteExam,
  toggleScopeItem,
  setPaperScope,
} from "@/lib/repositories";
import { examProgress, paperProgress } from "@/lib/exam";
import { subjectGoals, termOf } from "@/lib/grades";
import { matchSubject } from "@/lib/planner";
import { formatRange, formatShortDate, ddayLabel } from "@/lib/date";
import { examKindLabel, examKindColor } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Exam, ExamPaper } from "@/types";
import type { ExamInput } from "@/lib/schemas";

type Row = Exam & { id: string };

export function ExamsList() {
  const { exams, loading } = useExams();
  const { subjectMap, subjects } = useSubjectMap();
  const { grades } = useGrades();
  const [addOpen, setAddOpen] = useState(false);
  const [editRow, setEditRow] = useState<Row | null>(null);
  const [deleteRow, setDeleteRow] = useState<Row | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [ocrTarget, setOcrTarget] = useState<{ exam: Row; paper: ExamPaper } | null>(null);
  const [manualTarget, setManualTarget] = useState<{ exam: Row; paper: ExamPaper } | null>(null);

  const items = useMemo(
    () => [...exams].sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [exams]
  );

  const isEmpty = !loading && exams.length === 0;

  function subjectOf(p: ExamPaper) {
    const subject = p.subjectId ? subjectMap.get(p.subjectId) : undefined;
    return { name: subject?.name || p.subjectName || "과목", color: subject?.color };
  }

  /** "목표 2 → 1등급". 성적과 목표를 적은 과목에만. */
  function goalOf(exam: Row, p: ExamPaper) {
    const name = subjectOf(p).name;
    const known = matchSubject(name, subjects)?.name ?? name;
    const [goal] = subjectGoals([known], grades, termOf(exam.startDate));
    if (goal.target === undefined) return null;
    const from = goal.last !== undefined && goal.last !== goal.target ? `${goal.last} → ` : "";
    return `목표 ${from}${goal.target}등급`;
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-base font-bold tracking-tight">시험</h3>
        <Button size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" />
          시험 등록
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-40 w-full" />
        </div>
      ) : isEmpty ? (
        <EmptyState
          icon={FileText}
          title="등록된 시험이 없어요"
          description="시험 이름과 기간, 과목별 시험일을 등록하면 D-day와 범위 체크를 관리할 수 있어요."
          action={
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" />
              시험 등록
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {items.map((exam) => {
            const progress = examProgress(exam);
            const color = examKindColor(exam.kind);
            const papers = [...exam.papers].sort((a, b) => a.date.localeCompare(b.date));
            return (
              <Card key={exam.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" style={{ color, borderColor: color }}>
                          {examKindLabel(exam.kind)}
                        </Badge>
                        <span className="text-xs font-medium text-muted-foreground">
                          {ddayLabel(exam.startDate)}
                        </span>
                      </div>
                      <p className="mt-1.5 truncate text-sm font-semibold">{exam.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatRange(exam.startDate, exam.endDate)}
                      </p>
                      {exam.goal && (
                        <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground">
                          <Target className="h-3.5 w-3.5 shrink-0" />
                          {exam.goal}
                        </div>
                      )}
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setEditRow(exam)}>
                          <Pencil className="h-4 w-4 text-muted-foreground" />
                          수정
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setDeleteRow(exam)}
                          className="text-danger focus:text-danger"
                        >
                          <Trash2 className="h-4 w-4" />
                          삭제
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>전체 범위 체크</span>
                      <span className="font-semibold text-foreground">{progress.percent}%</span>
                    </div>
                    <Progress value={progress.percent} className="mt-1.5" />
                  </div>

                  <div className="mt-3 space-y-2">
                    {papers.map((p) => {
                      const subject = subjectOf(p);
                      const pp = paperProgress(p);
                      const isOpen = expanded === p.id;
                      const goal = goalOf(exam, p);
                      return (
                        <div key={p.id} className="rounded-xl border border-border">
                          <div className="flex items-center gap-1.5 p-2.5">
                            <button
                              type="button"
                              className="flex flex-1 items-center gap-2 text-left"
                              onClick={() => setExpanded(isOpen ? null : p.id)}
                            >
                              <SubjectDot color={subject.color} />
                              <span className="min-w-0">
                                <span className="text-sm font-medium">{subject.name}</span>
                                <span className="ml-2 text-xs text-muted-foreground">
                                  {p.period ? `${p.period}교시 · ` : ""}
                                  {formatShortDate(p.date)}
                                </span>
                                {goal && (
                                  <span className="block text-xs font-semibold tabular-nums text-ink">{goal}</span>
                                )}
                              </span>
                            </button>
                            <span
                              className={cn(
                                "text-xs font-semibold",
                                pp.percent >= 100 ? "text-success" : "text-muted-foreground"
                              )}
                            >
                              {pp.total > 0 ? `${pp.percent}%` : "미입력"}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 shrink-0"
                              onClick={() => setOcrTarget({ exam, paper: p })}
                              aria-label="사진으로 범위 추가"
                            >
                              <Camera className="h-4 w-4" />
                            </Button>
                            <button
                              type="button"
                              className="flex h-8 w-8 shrink-0 items-center justify-center"
                              onClick={() => setExpanded(isOpen ? null : p.id)}
                              aria-label="범위 펼치기"
                            >
                              <ChevronDown
                                className={cn(
                                  "h-4 w-4 text-muted-foreground transition-transform",
                                  isOpen && "rotate-180"
                                )}
                              />
                            </button>
                          </div>

                          {isOpen && (
                            <div className="space-y-2 border-t border-border p-3 pt-2.5">
                              {p.scope.length === 0 ? (
                                <p className="text-xs text-muted-foreground">
                                  아직 범위가 없어요. 카메라로 찍거나 직접 입력해 보세요.
                                </p>
                              ) : (
                                p.scope.map((s) => (
                                  <label key={s.id} className="flex items-center gap-2.5">
                                    <Checkbox
                                      checked={s.done}
                                      onCheckedChange={(v) =>
                                        toggleScopeItem(exam, p.id, s.id, Boolean(v)).catch(() =>
                                          toast.error("변경에 실패했어요")
                                        )
                                      }
                                    />
                                    <span
                                      className={cn(
                                        "text-sm",
                                        s.done && "text-muted-foreground line-through"
                                      )}
                                    >
                                      {s.text}
                                    </span>
                                  </label>
                                ))
                              )}
                              <button
                                type="button"
                                className="flex items-center gap-1 text-xs font-medium text-primary"
                                onClick={() => setManualTarget({ exam, paper: p })}
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                범위 직접 수정
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ExamFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        subjects={subjects}
        title="시험 등록"
        onSubmit={async (values: ExamInput) => {
          await addExam(values);
          toast.success("등록됐어요");
        }}
      />

      <ExamFormDialog
        open={Boolean(editRow)}
        onOpenChange={(v) => !v && setEditRow(null)}
        subjects={subjects}
        title="시험 정보 수정"
        defaultValues={editRow ?? undefined}
        onSubmit={async (values: ExamInput) => {
          if (editRow) {
            await updateExam(editRow.id, values);
            toast.success("수정됐어요");
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteRow)}
        onOpenChange={(v) => !v && setDeleteRow(null)}
        title="시험을 삭제할까요?"
        description={deleteRow?.title}
        onConfirm={async () => {
          if (deleteRow) {
            await deleteExam(deleteRow.id);
            toast.success("삭제됐어요");
          }
        }}
      />

      {ocrTarget && (
        <ScopeOcrDialog
          open={Boolean(ocrTarget)}
          onOpenChange={(v) => !v && setOcrTarget(null)}
          subjectName={subjectOf(ocrTarget.paper).name}
          subjectColor={subjectOf(ocrTarget.paper).color}
          date={ocrTarget.paper.date}
          period={ocrTarget.paper.period}
          scope={ocrTarget.paper.scope}
          onManualEntry={() => {
            setManualTarget(ocrTarget);
            setOcrTarget(null);
          }}
          onSave={async (scope) => {
            await setPaperScope(ocrTarget.exam, ocrTarget.paper.id, scope);
            toast.success("범위를 저장했어요");
          }}
        />
      )}

      {manualTarget && (
        <ScopeFormDialog
          open={Boolean(manualTarget)}
          onOpenChange={(v) => !v && setManualTarget(null)}
          subjectName={subjectOf(manualTarget.paper).name}
          subjectColor={subjectOf(manualTarget.paper).color}
          date={manualTarget.paper.date}
          period={manualTarget.paper.period}
          scope={manualTarget.paper.scope}
          onSave={async (scope) => {
            await setPaperScope(manualTarget.exam, manualTarget.paper.id, scope);
            toast.success("범위를 저장했어요");
          }}
        />
      )}
    </section>
  );
}
