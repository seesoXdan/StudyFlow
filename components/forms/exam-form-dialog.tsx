"use client";

import { useEffect } from "react";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus, X, CalendarCog } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FieldError } from "./field-error";
import { SubjectDot } from "@/components/cards/subject-dot";
import { examSchema, type ExamInput } from "@/lib/schemas";
import { newId, buildPapersFromSchedule } from "@/lib/exam";
import { todayISO } from "@/lib/date";
import { EXAM_KINDS } from "@/lib/constants";
import { useSchoolSchedule } from "@/hooks/use-data";
import type { Subject } from "@/types";

const CUSTOM = "custom";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  subjects: (Subject & { id: string })[];
  defaultValues?: Partial<ExamInput>;
  title?: string;
  onSubmit: (values: ExamInput) => Promise<void>;
}

function blankPaper(date: string) {
  return { id: newId(), subjectId: undefined, subjectName: "", date, period: undefined, scope: [], ready: false };
}

export function ExamFormDialog({
  open,
  onOpenChange,
  subjects,
  defaultValues,
  title = "시험 등록",
  onSubmit,
}: Props) {
  const { periods } = useSchoolSchedule();

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ExamInput>({
    resolver: zodResolver(examSchema),
    defaultValues: {
      title: "",
      kind: "midterm",
      startDate: todayISO(),
      endDate: todayISO(),
      papers: [],
      goal: "",
      memo: "",
      ...defaultValues,
    },
  });

  const { fields, append, remove, replace } = useFieldArray({ control, name: "papers" });

  useEffect(() => {
    if (open) {
      reset({
        title: "",
        kind: "midterm",
        startDate: todayISO(),
        endDate: todayISO(),
        papers: [],
        goal: "",
        memo: "",
        ...defaultValues,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const startDate = watch("startDate");
  const endDate = watch("endDate");

  function loadFromSchedule() {
    if (!startDate || !endDate) return;
    if (periods.length === 0) {
      toast.error("학교 시간표가 등록되어 있지 않아요");
      return;
    }
    const built = buildPapersFromSchedule(periods, subjects, startDate, endDate);
    if (built.length === 0) {
      toast.error("이 기간에 해당하는 시간표 수업이 없어요");
      return;
    }
    replace(built);
  }

  async function submit(values: ExamInput) {
    try {
      await onSubmit(values);
      onOpenChange(false);
    } catch {
      toast.error("저장에 실패했어요");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(submit)} className="space-y-4">
          <div>
            <Label htmlFor="exam-title">시험 이름</Label>
            <Input
              id="exam-title"
              className="mt-1.5"
              placeholder="예: 2학기 중간고사"
              {...register("title")}
            />
            <FieldError message={errors.title?.message} />
          </div>

          <div>
            <Label>종류</Label>
            <Controller
              control={control}
              name="kind"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="mt-1.5">
                    <SelectValue placeholder="종류" />
                  </SelectTrigger>
                  <SelectContent>
                    {EXAM_KINDS.map((k) => (
                      <SelectItem key={k.key} value={k.key}>
                        {k.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="exam-start">시작일</Label>
              <Input id="exam-start" type="date" className="mt-1.5" {...register("startDate")} />
              <FieldError message={errors.startDate?.message} />
            </div>
            <div>
              <Label htmlFor="exam-end">종료일</Label>
              <Input id="exam-end" type="date" className="mt-1.5" {...register("endDate")} />
              <FieldError message={errors.endDate?.message} />
            </div>
          </div>

          <div>
            <Label htmlFor="exam-goal">목표 (선택)</Label>
            <Input
              id="exam-goal"
              className="mt-1.5"
              placeholder="예: 전 과목 평균 90점, 수학 1등급"
              {...register("goal")}
            />
            <FieldError message={errors.goal?.message} />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <Label>과목별 시험일</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={loadFromSchedule}
              >
                <CalendarCog className="h-4 w-4" />
                학교 시간표에서 불러오기
              </Button>
            </div>

            <div className="mt-2 space-y-2.5">
              {fields.map((f, i) => {
                const subjectId = watch(`papers.${i}.subjectId`);
                const isCustom = !subjectId;
                return (
                  <div key={f.id} className="rounded-xl border border-border p-3">
                    <div className="flex items-start gap-2">
                      <div className="grid flex-1 grid-cols-2 gap-2">
                        <Controller
                          control={control}
                          name={`papers.${i}.subjectId`}
                          render={({ field }) => (
                            <Select
                              value={field.value || CUSTOM}
                              onValueChange={(v) => field.onChange(v === CUSTOM ? undefined : v)}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="과목" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value={CUSTOM}>직접 입력</SelectItem>
                                {subjects.map((s) => (
                                  <SelectItem key={s.id} value={s.id}>
                                    <span className="flex items-center gap-2">
                                      <SubjectDot color={s.color} />
                                      {s.name}
                                    </span>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                        {isCustom ? (
                          <Input placeholder="과목명" {...register(`papers.${i}.subjectName`)} />
                        ) : (
                          <Input type="date" {...register(`papers.${i}.date`)} />
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 shrink-0"
                        onClick={() => remove(i)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    {isCustom && (
                      <div className="mt-2">
                        <Input type="date" {...register(`papers.${i}.date`)} />
                      </div>
                    )}
                    <div className="mt-2 w-24">
                      <Input
                        type="number"
                        min={1}
                        max={8}
                        placeholder="교시"
                        {...register(`papers.${i}.period`)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <FieldError message={errors.papers?.message as string | undefined} />

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-2 w-full"
              onClick={() => append(blankPaper(startDate || todayISO()))}
            >
              <Plus className="h-4 w-4" />
              과목 추가
            </Button>
          </div>

          <div>
            <Label htmlFor="exam-memo">메모 (선택)</Label>
            <Textarea id="exam-memo" className="mt-1.5" placeholder="유의사항 등" {...register("memo")} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              취소
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              저장
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
