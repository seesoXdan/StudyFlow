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
import { DayToggles, PlaceToggle, useDraft } from "./fields";
import { paceLabel } from "./goal-list";
import { DEFAULT_MINUTES, type PlannerData } from "@/lib/planner";
import { goalKey, goalPartOn, goalStatus } from "@/lib/pace";
import { deleteGoal, restoreGoal, updateGoal } from "@/lib/repositories";
import type { Goal } from "@/types";

type Row = Goal & { id: string };

const fail = () => toast.error("저장에 실패했어요");
const small = "space-y-1 text-[13px] font-normal text-muted-foreground";

function GoalFields({
  goal,
  data,
  today,
  onMark,
  onClose,
}: {
  goal: Row;
  data: PlannerData;
  today: string;
  onMark: (goal: Row, to: number) => void;
  onClose: () => void;
}) {
  const patch = (p: Partial<Goal>) => updateGoal(goal.id, p).catch(fail);
  const status = goalStatus(goal, data, today);
  const record = data.tasks.find(
    (t) => t.routineKey === goalKey(goal.id) && t.date === today && t.completed
  );
  // 오늘 적을 수 있는 첫 번호와, 처음에 채워 둘 번호
  const first = record?.goal?.from ?? status.done + 1;
  const suggested = record?.goal?.to ?? goalPartOn(goal, data, today, today)?.to ?? first;
  const [reached, setReached] = useState(String(suggested));
  useEffect(() => setReached(String(suggested)), [suggested]);

  const title = useDraft(goal.title, (v) => patch({ title: v }));
  const last = useDraft(String(goal.to), (v) => {
    const n = Math.round(Number(v));
    if (n > goal.from) return patch({ to: n });
    toast.error(`${goal.from}보다 큰 번호를 적어 주세요`);
    return false;
  });
  const minutes = useDraft(String(goal.minutes), (v) =>
    patch({ minutes: Math.min(600, Math.max(10, Math.round(Number(v)) || DEFAULT_MINUTES)) })
  );

  function mark() {
    const n = Math.round(Number(reached));
    if (!(n >= first)) return toast.error(`${first}${goal.unit}부터 적을 수 있어요`);
    onMark(goal, Math.min(n, goal.to));
    toast.success(`${Math.min(n, goal.to)}${goal.unit}까지 적었어요`);
  }

  function remove() {
    onClose();
    deleteGoal(goal.id)
      .then(() =>
        toast("지웠어요. 해낸 기록은 남아 있어요", {
          action: { label: "되돌리기", onClick: () => restoreGoal(goal).catch(fail) },
        })
      )
      .catch(fail);
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{goal.title}</DialogTitle>
        <DialogDescription>{paceLabel(goal, status)}</DialogDescription>
      </DialogHeader>

      {status.left > 0 || record ? (
        <div className="rounded-xl bg-muted p-3.5">
          <Label htmlFor="goal-reached" className="text-[15px] font-bold">
            오늘 어디까지 했어요?
          </Label>
          <div className="mt-2 flex items-center gap-2">
            <Input
              id="goal-reached"
              type="number"
              inputMode="numeric"
              min={first}
              max={goal.to}
              value={reached}
              onChange={(e) => setReached(e.target.value)}
              className="w-24 bg-card text-base tabular-nums"
            />
            <span className="text-sm">{goal.unit}까지</span>
            <Button className="ml-auto" onClick={mark}>
              적기
            </Button>
          </div>
          <p className="mt-2 text-[13px] text-muted-foreground">
            계획보다 더 하거나 덜 했을 때 적으세요. 남은 날로 다시 나눠요.
          </p>
        </div>
      ) : null}

      <Label className={small}>
        이름
        <Input className="text-base font-semibold text-foreground" maxLength={60} {...title} />
      </Label>
      <div className="grid grid-cols-2 gap-2">
        <Label className={small}>
          끝내는 날
          <Input
            type="date"
            className="text-foreground"
            value={goal.dueDate}
            onChange={(e) => e.target.value && patch({ dueDate: e.target.value })}
          />
        </Label>
        <Label className={small}>
          마지막 번호({goal.unit})
          <Input type="number" inputMode="numeric" min={goal.from} className="text-foreground" {...last} />
        </Label>
      </div>
      <div className={small}>
        하는 요일
        <DayToggles
          label={`${goal.title} 요일`}
          days={goal.days}
          onChange={(days) => (days.length ? patch({ days }) : toast.error("요일을 하나는 골라 주세요"))}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Label className={small}>
          하루에 걸리는 시간(분)
          <Input type="number" inputMode="numeric" min={10} max={600} step={10} className="text-foreground" {...minutes} />
        </Label>
        {data.season === "vacation" && (
          <Label className={small}>
            하고 싶은 시간
            <Input
              type="time"
              className="text-foreground"
              value={goal.startTime ?? ""}
              onChange={(e) => patch({ startTime: e.target.value || undefined })}
            />
          </Label>
        )}
      </div>
      {data.season === "semester" && (
        <PlaceToggle
          place={goal.place}
          onChange={(place) => patch({ place: goal.place === place ? undefined : place })}
        />
      )}

      <Button variant="ghost" className="text-muted-foreground" onClick={remove}>
        <Trash2 className="h-4 w-4" />
        지우기
      </Button>
    </>
  );
}

/** 나눠 하는 공부 하나를 고친다. 고치면 바로 저장된다. */
export function GoalDialog({
  goal,
  onClose,
  ...props
}: {
  goal: Row | undefined;
  data: PlannerData;
  today: string;
  onMark: (goal: Row, to: number) => void;
  onClose: () => void;
}) {
  // 닫히는 동안에도 내용이 남아 있도록 마지막 것을 기억한다.
  const [shown, setShown] = useState(goal);
  useEffect(() => {
    if (goal) setShown(goal);
  }, [goal]);

  return (
    <Dialog open={Boolean(goal)} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="gap-3.5 p-5" onOpenAutoFocus={(e) => e.preventDefault()}>
        {shown && <GoalFields key={shown.id} goal={shown} onClose={onClose} {...props} />}
      </DialogContent>
    </Dialog>
  );
}
