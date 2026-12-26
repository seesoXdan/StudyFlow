"use client";

import { useImperativeHandle, useRef, useState, forwardRef } from "react";
import { Plus, X } from "lucide-react";
import { DEFAULT_MINUTES, matchSubject, readLine, toClock, type PlannerData, type QuickLine } from "@/lib/planner";
import { WEEKDAYS } from "@/lib/constants";
import { formatShortDate } from "@/lib/date";
import { cn, formatMinutes } from "@/lib/utils";
import type { Weekday } from "@/types";

export interface QuickAddResult extends QuickLine {
  subjectId: string;
}

export interface QuickAddHandle {
  focusAt: (start: number) => void;
}

export function daysLabel(days: Weekday[]): string {
  if (days.length === 7) return "매일";
  return WEEKDAYS.filter((w) => days.includes(w.key)).map((w) => w.short).join("·");
}

/** 한 줄로 적으면 과목, 요일, 시간을 알아서 읽는다. 읽은 결과를 바로 보여 준다. */
export const QuickAdd = forwardRef<
  QuickAddHandle,
  {
    data: PlannerData;
    today: string;
    selected?: string; // 요일을 안 적으면 넣을 날. 없으면 매일 반복으로 본다
    onAdd: (line: QuickAddResult) => void;
    className?: string;
  }
>(function QuickAdd({ data, today, selected, onAdd, className }, ref) {
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [at, setAt] = useState<number | null>(null); // 빈 시간을 눌러서 고른 시각

  useImperativeHandle(ref, () => ({
    focusAt(start) {
      setAt(start);
      input.current?.focus();
    },
  }));

  const vacation = data.season === "vacation";
  const read = readLine(text, today);
  const line: QuickLine = {
    ...read,
    start: read.start ?? at,
    days: read.days ?? (selected || read.date ? null : WEEKDAYS.map((w) => w.key)),
    date: read.date ?? selected ?? null,
  };
  const subject = matchSubject(line.title, data.subjects);
  const ready = Boolean(line.title);

  const tags = ready
    ? [
        subject?.name ?? "과목 없음",
        line.days
          ? `${daysLabel(line.days)}${line.days.length < 7 ? "요일마다" : ""}`
          : `${formatShortDate(line.date!)} 한 번`,
        ...(vacation
          ? [
              ...(line.start !== null ? [toClock(line.start)] : []),
              formatMinutes(line.minutes ?? DEFAULT_MINUTES),
            ]
          : line.place
            ? [line.place === "school" ? "학교에서" : "집에서"]
            : []),
      ]
    : [];

  function submit() {
    if (!ready) return;
    onAdd({ ...line, subjectId: subject?.id ?? "" });
    setText("");
    setAt(null);
  }

  return (
    <div className={className}>
      {(tags.length > 0 || at !== null) && (
        <div aria-live="polite" className="flex flex-wrap gap-1.5 pb-2 text-sm font-semibold tabular-nums">
          {tags.length > 0 ? (
            tags.map((t) => (
              <span key={t} className="rounded-lg bg-accent px-2.5 py-1 text-ink">
                {t}
              </span>
            ))
          ) : (
            <button
              type="button"
              onClick={() => setAt(null)}
              className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1 text-ink"
            >
              {toClock(at!)}에 넣기 <X className="h-3.5 w-3.5" aria-label="시각 지우기" />
            </button>
          )}
        </div>
      )}
      <div className="flex items-center rounded-xl border-[1.5px] border-border bg-card focus-within:border-primary">
        <input
          ref={input}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            e.preventDefault();
            submit();
          }}
          aria-label="한 줄로 추가"
          placeholder={vacation ? "예) 물리 인강 월수금 1시간" : "예) 영어 듣기 화목 학교에서"}
          autoComplete="off"
          enterKeyHint="done"
          maxLength={60}
          className="h-12 min-w-0 flex-1 bg-transparent px-3.5 text-base outline-none placeholder:text-muted-foreground"
        />
        <button
          type="button"
          onClick={submit}
          disabled={!ready}
          aria-label="넣기"
          className={cn(
            "mr-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            ready ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
          )}
        >
          <Plus className="h-[22px] w-[22px]" />
        </button>
      </div>
    </div>
  );
});
