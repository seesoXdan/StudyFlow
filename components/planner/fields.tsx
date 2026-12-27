"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { WEEKDAYS } from "@/lib/constants";
import { toClock, toMinutes } from "@/lib/planner";
import { cn } from "@/lib/utils";
import type { Place, Weekday } from "@/types";

/**
 * 고친 내용은 칸을 벗어날 때 저장한다. 비워 두거나 save가 false를 돌려주면
 * 원래 값으로 돌아간다.
 */
export function useDraft(value: string, save: (v: string) => unknown) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return {
    value: draft,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setDraft(e.target.value),
    onBlur: () => {
      if (draft.trim() === value) return;
      if (!draft.trim() || save(draft.trim()) === false) setDraft(value);
    },
  };
}

/**
 * 날짜 칸. 글쇠 하나마다 저장된 값으로 되돌리면 "12월"이나 "28일"을 칠 수
 * 없으므로, 치는 동안에는 친 값을 그대로 두고 쓸 수 있는 날짜가 되면 저장한다.
 */
export function useDateDraft(value: string, min: string, save: (v: string) => unknown) {
  const [draft, setDraft] = useState(value);
  const typing = useRef(false);
  const max = `${Number(min.slice(0, 4)) + 2}-12-31`;
  useEffect(() => {
    if (!typing.current) setDraft(value);
  }, [value]);
  return {
    value: draft,
    min,
    max,
    onFocus: () => {
      typing.current = true;
    },
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const next = e.target.value;
      setDraft(next);
      if (next !== value && next >= min && next <= max) save(next);
    },
    onBlur: () => {
      typing.current = false;
      setDraft(value);
    },
  };
}

function clockLabel(clock: string): string {
  const [h, m] = clock.split(":").map(Number);
  return `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${String(m).padStart(2, "0")}`;
}

/**
 * 시각은 30분 간격 목록에서 고른다. 시간 칸(type="time")은 Mac Safari에서 고르는
 * 창이 뜨지 않고, 고칠 때마다 저장하는 화면에서는 두 자리 숫자를 칠 수 없다.
 */
export function TimeSelect({
  value,
  onChange,
  from = "06:00",
  to = "23:30",
  empty,
}: {
  value?: string;
  onChange: (value: string | undefined) => void;
  from?: string;
  to?: string;
  /** 비워 둘 수 있을 때 보여 줄 말 */
  empty?: string;
}) {
  const clocks: string[] = [];
  for (let m = Math.ceil(toMinutes(from) / 30) * 30; m <= toMinutes(to); m += 30) {
    clocks.push(toClock(m));
  }
  // 한 줄로 적은 "10시 20분"처럼 목록에 없는 시각도 그대로 보여 준다
  if (value && !clocks.includes(value)) clocks.push(value);
  clocks.sort();
  return (
    <span className="relative block">
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || undefined)}
        className="h-11 w-full appearance-none rounded-xl border border-input bg-card pl-3.5 pr-9 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        {empty && <option value="">{empty}</option>}
        {clocks.map((c) => (
          <option key={c} value={c}>
            {clockLabel(c)}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
    </span>
  );
}

export function DayToggles({
  label,
  days,
  onChange,
}: {
  label: string;
  days: Weekday[];
  onChange: (days: Weekday[]) => void;
}) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-7 gap-1">
      {WEEKDAYS.map((w) => {
        const on = days.includes(w.key);
        return (
          <button
            key={w.key}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? days.filter((d) => d !== w.key) : [...days, w.key])}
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
  );
}

export function PlaceToggle({
  place,
  onChange,
}: {
  place?: Place;
  onChange: (place: Place) => void;
}) {
  return (
    <div role="group" aria-label="어디서" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
      {(["school", "home"] as Place[]).map((p) => (
        <button
          key={p}
          type="button"
          aria-pressed={place === p}
          onClick={() => onChange(p)}
          className={cn(
            "h-9 rounded-lg text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            place === p ? "bg-card font-semibold shadow-sm" : "text-muted-foreground"
          )}
        >
          {p === "school" ? "학교에서" : "집에서"}
        </button>
      ))}
    </div>
  );
}
