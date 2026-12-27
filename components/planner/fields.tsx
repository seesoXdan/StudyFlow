"use client";

import { useEffect, useState } from "react";
import { WEEKDAYS } from "@/lib/constants";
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
