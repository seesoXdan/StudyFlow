"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { STALE_DAYS, plannedDateOf, type Task } from "@/lib/planner";

const SHOWN = 3;

/** 며칠째 넘어가기만 한 공부. 오늘 목록에 쌓이지 않게 따로 모아 정리한다. */
export function StaleTasks({
  tasks,
  onMove,
  onDrop,
  onDropAll,
}: {
  tasks: Task[];
  onMove: (task: Task, to: "today" | "tomorrow") => void;
  onDrop: (task: Task) => void;
  onDropAll: () => void;
}) {
  const [all, setAll] = useState(false);
  const [asking, setAsking] = useState(false);
  const sorted = [...tasks].sort((a, b) => plannedDateOf(b).localeCompare(plannedDateOf(a)));
  const hidden = tasks.length - SHOWN;

  return (
    <section>
      <h3 className="text-lg font-extrabold tracking-tight">예전에 못 끝낸 것 {tasks.length}개</h3>
      <p className="mb-2.5 text-sm text-muted-foreground">
        {STALE_DAYS}일 넘게 밀리면 오늘 할 일에서 빼고 여기로 모아요.
      </p>
      <ul className="divide-y divide-border border-y border-border">
        {(all ? sorted : sorted.slice(0, SHOWN)).map((t) => {
          const [, m, d] = plannedDateOf(t).split("-").map(Number);
          return (
            <li key={t.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2.5">
              <span className="min-w-0 flex-[1_1_190px] text-[15px]">
                {t.title}
                <span className="block text-[13px] text-muted-foreground">
                  {m}월 {d}일에 적은 것
                </span>
              </span>
              <span className="flex gap-1">
                <Button variant="secondary" size="sm" className="h-10" onClick={() => onMove(t, "today")}>
                  오늘
                </Button>
                <Button variant="secondary" size="sm" className="h-10" onClick={() => onMove(t, "tomorrow")}>
                  내일
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-10 font-medium text-muted-foreground"
                  onClick={() => onDrop(t)}
                >
                  버리기
                </Button>
              </span>
            </li>
          );
        })}
      </ul>
      {hidden > 0 && (
        <div className="mt-2 flex justify-between">
          <Button variant="ghost" size="sm" className="h-10" onClick={() => setAll(!all)}>
            {all ? "접기" : `${hidden}개 더 보기`}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-10 font-medium text-muted-foreground"
            onClick={() => setAsking(true)}
          >
            모두 버리기
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title={`밀린 공부 ${tasks.length}개를 모두 버릴까요?`}
        description="기록에서 지워지고 되돌릴 수 없어요."
        confirmLabel="모두 버리기"
        onConfirm={onDropAll}
      />
    </section>
  );
}
