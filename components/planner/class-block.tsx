"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { className as nameOf, type ClassRow } from "@/lib/planner";

const actionStyle =
  "min-h-10 shrink-0 whitespace-nowrap rounded-lg px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * 학원 수업 한 칸. 아직 안 한 수업에는 "휴강", 끝난 수업에는 "숙제 넣기"가
 * 붙는다. children이 있으면 그 자리에서 숙제를 묻는다.
 */
export function ClassBlock({
  cls,
  color,
  when,
  ended,
  answer,
  minHeight,
  onAsk,
  onOff,
  children,
}: {
  cls: ClassRow;
  color: string;
  when?: string; // "어제" 같은 말
  ended: boolean;
  answer?: string; // 적은 숙제, 없다고 했으면 ""
  minHeight?: number;
  onAsk?: () => void;
  onOff?: () => void;
  children?: ReactNode;
}) {
  return (
    <section
      id={`class-${cls.id}`}
      aria-label={nameOf(cls)}
      className="scroll-mt-20 rounded-xl"
      style={{ backgroundColor: `color-mix(in srgb, ${color} var(--tint), hsl(var(--card)))` }}
    >
      <div
        className={cn("flex items-center gap-2 py-2.5 pl-3.5 pr-1.5", !children && "min-h-14")}
        style={{ minHeight: children ? undefined : minHeight }}
      >
        <div className="min-w-0 flex-1">
          <p className="text-base font-bold">{nameOf(cls)}</p>
          <p className="text-[13px] tabular-nums text-foreground/75">
            {when ? `${when} ` : ""}
            {cls.startTime}~{cls.endTime}
            {ended ? ", 끝났어요" : ""}
          </p>
          {answer !== undefined && (
            <p className="text-[13px] text-foreground/75">숙제: {answer || "없음"}</p>
          )}
        </div>
        {!children && ended && onAsk && (
          <button type="button" onClick={onAsk} className={cn(actionStyle, "font-semibold")}>
            {answer === undefined ? "숙제 넣기" : "숙제 더 넣기"}
          </button>
        )}
        {!children && !ended && onOff && (
          <button type="button" onClick={onOff} className={cn(actionStyle, "text-foreground/75")}>
            휴강
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

export function RestingClass({ cls, onResume }: { cls: ClassRow; onResume: () => void }) {
  return (
    <div className="flex min-h-12 items-center justify-between rounded-xl border-[1.5px] border-dashed border-border pl-3.5 pr-1.5 text-[15px] text-muted-foreground">
      <span className="line-through">{nameOf(cls)} 휴강</span>
      <button type="button" onClick={onResume} className={cn(actionStyle, "font-semibold text-ink")}>
        되돌리기
      </button>
    </div>
  );
}
