"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SubjectDot } from "@/components/cards/subject-dot";
import { RaiseChips } from "./raise-chips";
import { useNow } from "@/hooks/use-now";
import { useGrades, useSubjects } from "@/hooks/use-data";
import { GRADES, goalTerm, shiftTerm, subjectGoals, termLabel } from "@/lib/grades";
import { setGrades } from "@/lib/repositories";
import { cn } from "@/lib/utils";

type Field = "results" | "targets";

/**
 * 과목마다 지난 학기 등급과 다음 목표를 한 줄에 적는다. 위에서 무엇을 적을지
 * 고르고 숫자를 누르면 된다.
 */
export function GradesBoard() {
  const now = useNow();
  const { subjects, loading: l1 } = useSubjects();
  const { grades, loading: l2 } = useGrades();
  const [picked, setPicked] = useState<Field | null>(null);
  const [shift, setShift] = useState(0); // 지난 학기를 볼 때

  if (!now || l1 || l2) return <Skeleton className="h-96 w-full" />;

  const term = shiftTerm(goalTerm(now.today), shift);
  const lastTerm = shiftTerm(term, -1);
  const names = subjects.map((s) => s.name);
  const goals = subjectGoals(names, grades, term);
  const results = grades.get(lastTerm)?.results ?? {};
  const targets = grades.get(term)?.targets ?? {};
  // 지난 성적을 아직 안 적었으면 그것부터.
  const field: Field = picked ?? (Object.keys(results).length ? "targets" : "results");

  function save(values: Record<string, number | null>) {
    setPicked(field); // 하나를 적었다고 목표 쪽으로 넘어가지 않게
    setGrades(field === "results" ? lastTerm : term, field, values).catch(() =>
      toast.error("저장에 실패했어요")
    );
  }

  const tabs: { key: Field; label: string; note: string }[] = [
    { key: "results", label: "지난 성적", note: termLabel(lastTerm) },
    { key: "targets", label: "목표", note: termLabel(term) },
  ];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-base font-bold tracking-tight">과목별 성적과 목표</h3>
        <div className="flex">
          <Button variant="ghost" size="icon" aria-label="이전 학기" onClick={() => setShift(shift - 1)}>
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="다음 학기"
            disabled={shift === 0}
            onClick={() => setShift(shift + 1)}
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <div role="group" aria-label="적을 것" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            aria-pressed={field === t.key}
            onClick={() => setPicked(t.key)}
            className={cn(
              "rounded-lg py-1.5 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              field === t.key ? "bg-card shadow-sm" : "text-muted-foreground"
            )}
          >
            <span className="block text-[15px] font-bold">{t.label}</span>
            <span className="block text-[13px]">{t.note}</span>
          </button>
        ))}
      </div>

      <ul className="space-y-1">
        {subjects.map((s) => (
          <li key={s.id} className="flex items-center gap-2">
            <span className="flex min-w-0 flex-1 items-center gap-2 text-[15px] font-semibold">
              <SubjectDot color={s.color} className="h-2.5 w-2.5" />
              <span className="min-w-0">{s.name}</span>
            </span>
            <span role="group" aria-label={`${s.name} 등급`} className="grid grid-cols-5 gap-1">
              {GRADES.map((g) => {
                const last = results[s.name] === g;
                const target = targets[s.name] === g;
                const on = field === "results" ? last : target;
                return (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={on}
                    aria-label={`${s.name} ${g}등급${last ? ", 지난 성적" : ""}${target ? ", 목표" : ""}`}
                    onClick={() => save({ [s.name]: on ? null : g })}
                    className={cn(
                      "grid h-11 w-11 place-items-center rounded-full border-2 text-[15px] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      target ? "border-primary" : "border-transparent",
                      last
                        ? "bg-foreground font-bold text-background"
                        : target
                          ? "bg-primary font-bold text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                    )}
                  >
                    {g}
                  </button>
                );
              })}
            </span>
          </li>
        ))}
      </ul>

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <i className="h-3 w-3 rounded-full bg-foreground" /> 지난 성적
        </span>
        <span className="flex items-center gap-1.5">
          <i className="h-3 w-3 rounded-full bg-primary" /> 목표
        </span>
        <span>한 번 더 누르면 지워져요.</span>
      </p>

      {field === "targets" && (
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => save(Object.fromEntries(names.map((name) => [name, 1])))}
        >
          목표를 모두 1등급으로
        </Button>
      )}

      {goals.some((g) => g.target !== undefined) && (
        <div className="rounded-xl bg-muted p-4">
          <p className="mb-2 text-sm font-semibold">{termLabel(term)} 목표</p>
          <RaiseChips goals={goals} chip="bg-card" />
        </div>
      )}

      <p className="text-[13px] text-muted-foreground">
        내신 5등급제 기준이에요. 과목은 설정에서 더하거나 뺄 수 있어요.
      </p>
    </section>
  );
}
