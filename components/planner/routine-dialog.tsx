"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { SubjectDot } from "@/components/cards/subject-dot";
import { QuickAdd } from "./quick-add";
import { DEFAULT_PRINT_SUBJECTS, WEEKDAYS, seasonLabel } from "@/lib/constants";
import { DEFAULT_MINUTES, toClock, type PlannerData } from "@/lib/planner";
import { addRoutine, deleteRoutine, saveSettings, updateRoutine } from "@/lib/repositories";
import { useSettings } from "@/hooks/use-data";
import { cn } from "@/lib/utils";
import type { Place, Routine } from "@/types";

type Row = Routine & { id: string };

const fail = () => toast.error("저장에 실패했어요");

/** 고친 내용은 칸을 벗어날 때 저장한다. */
function useDraft(value: string, save: (v: string) => void) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return {
    value: draft,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setDraft(e.target.value),
    onBlur: () => {
      if (draft.trim() === value) return;
      if (draft.trim()) save(draft.trim());
      else setDraft(value);
    },
  };
}

function RoutineRow({ routine, color }: { routine: Row; color: string }) {
  const patch = (p: Partial<Routine>) => updateRoutine(routine.id, p).catch(fail);
  const title = useDraft(routine.title, (v) => patch({ title: v }));
  const minutes = useDraft(String(routine.minutes), (v) => {
    const n = Math.min(600, Math.max(10, Math.round(Number(v)) || DEFAULT_MINUTES));
    patch({ minutes: n });
  });
  const vacation = routine.season === "vacation";

  return (
    <li className="space-y-2.5 border-t border-border py-3.5">
      <div className="flex items-center gap-2">
        <SubjectDot color={color} className="h-3 w-3" />
        <Input aria-label="할 일 이름" className="text-base font-semibold" maxLength={60} {...title} />
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0 text-muted-foreground"
          aria-label={`${routine.title} 지우기`}
          onClick={() =>
            deleteRoutine(routine.id)
              .then(() => {
                const { id, createdAt, updatedAt, ...fields } = routine;
                toast("목록에서 지웠어요", {
                  action: { label: "되돌리기", onClick: () => addRoutine(fields).catch(fail) },
                });
              })
              .catch(fail)
          }
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      <div role="group" aria-label={`${routine.title} 요일`} className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((w) => {
          const on = routine.days.includes(w.key);
          return (
            <button
              key={w.key}
              type="button"
              aria-pressed={on}
              onClick={() =>
                patch({ days: on ? routine.days.filter((d) => d !== w.key) : [...routine.days, w.key] })
              }
              className={cn(
                "h-10 rounded-lg text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                on ? "bg-primary font-bold text-primary-foreground" : "bg-muted text-muted-foreground"
              )}
            >
              {w.short}
            </button>
          );
        })}
      </div>
      {vacation ? (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Label className="space-y-1 text-[13px] font-normal text-muted-foreground">
              하고 싶은 시간
              <Input
                type="time"
                className="text-foreground"
                value={routine.startTime ?? ""}
                onChange={(e) => patch({ startTime: e.target.value || undefined })}
              />
            </Label>
            <Label className="space-y-1 text-[13px] font-normal text-muted-foreground">
              걸리는 시간(분)
              <Input type="number" inputMode="numeric" min={10} max={600} step={10} className="text-foreground" {...minutes} />
            </Label>
          </div>
          <Label className="flex items-center justify-between gap-3 text-sm font-normal">
            이 시간에 학원 숙제를 먼저 하기
            <Switch
              checked={Boolean(routine.takesHomework)}
              onCheckedChange={(v) => patch({ takesHomework: v })}
            />
          </Label>
        </>
      ) : (
        <div role="group" aria-label="어디서" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
          {(["school", "home"] as Place[]).map((place) => (
            <button
              key={place}
              type="button"
              aria-pressed={routine.place === place}
              onClick={() => patch({ place })}
              className={cn(
                "h-9 rounded-lg text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                routine.place === place ? "bg-card font-semibold shadow-sm" : "text-muted-foreground"
              )}
            >
              {place === "school" ? "학교에서" : "집에서"}
            </button>
          ))}
        </div>
      )}
    </li>
  );
}

function SemesterRules({ data }: { data: PlannerData }) {
  const { settings } = useSettings();
  const words = useDraft(settings?.printSubjects ?? DEFAULT_PRINT_SUBJECTS, (v) =>
    saveSettings({ printSubjects: v }).catch(fail)
  );
  return (
    <div className="space-y-3 rounded-xl bg-muted/60 p-3.5">
      <Label className="flex items-center justify-between gap-3 text-sm font-normal leading-snug">
        학원 가는 날, 그 과목 숙제를 &lsquo;학교에서&rsquo;에 올리기
        <Switch
          checked={data.prepRule}
          onCheckedChange={(v) => saveSettings({ prepRule: v }).catch(fail)}
        />
      </Label>
      <Label className="block space-y-1.5 text-sm font-normal leading-snug">
        전날 프린트를 외울 과목
        <Input className="text-base" {...words} />
        <span className="block text-[13px] text-muted-foreground">
          학교 시간표에 적힌 이름으로, 여러 개면 쉼표로 나눠 적으세요.
        </span>
      </Label>
    </div>
  );
}

/** 요일마다 자동으로 뜨는 공부를 정한다. 방학과 학기중이 따로다. */
export function RoutineDialog({
  open,
  onOpenChange,
  data,
  today,
  colorOf,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  data: PlannerData;
  today: string;
  colorOf: (subjectId: string) => string;
}) {
  const routines = data.routines.filter((r) => r.season === data.season);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-3 p-5" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{seasonLabel(data.season)} 목록</DialogTitle>
          <DialogDescription>요일을 누르면 켜고 끌 수 있어요. 고치면 바로 저장돼요.</DialogDescription>
        </DialogHeader>
        <QuickAdd
          data={data}
          today={today}
          onAdd={(line) =>
            addRoutine({
              season: data.season,
              subjectId: line.subjectId,
              title: line.title,
              days: line.days ?? WEEKDAYS.map((w) => w.key),
              startTime: line.start === null ? undefined : toClock(line.start),
              minutes: line.minutes ?? DEFAULT_MINUTES,
              place: line.place ?? "home",
            }).catch(fail)
          }
        />
        {data.season === "semester" && <SemesterRules data={data} />}
        <ul>
          {routines.map((r) => (
            <RoutineRow key={r.id} routine={r} color={colorOf(r.subjectId)} />
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
