"use client";

import { parseISO } from "date-fns";
import { formatDayTitle, weekdayShort } from "@/lib/date";
import { cn } from "@/lib/utils";

export interface StripDay {
  iso: string;
  dots: { key: string; color: string; done: boolean }[];
}

/** 어제부터 엿새 뒤까지. 점은 그날 할 일이고, 끝내면 채워진다. */
export function WeekStrip({
  days,
  today,
  selected,
  onSelect,
}: {
  days: StripDay[];
  today: string;
  selected: string;
  onSelect: (iso: string) => void;
}) {
  return (
    <div role="group" aria-label="날짜 고르기" className="grid grid-cols-7 gap-0.5">
      {days.map(({ iso, dots }) => {
        const on = iso === selected;
        const sunday = parseISO(iso).getDay() === 0;
        return (
          <button
            key={iso}
            type="button"
            aria-pressed={on}
            aria-label={`${formatDayTitle(iso)}, 할 일 ${dots.length}개`}
            onClick={() => onSelect(iso)}
            className={cn(
              "flex min-h-[66px] flex-col items-center rounded-xl pb-2 pt-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              on ? "bg-foreground text-background" : "hover:bg-muted",
              !on && sunday && "text-alert"
            )}
          >
            <span
              className={cn(
                "text-xs",
                !on && !sunday && "text-muted-foreground",
                iso === today && "font-bold",
                iso === today && !on && "text-ink"
              )}
            >
              {iso === today ? "오늘" : weekdayShort(iso)}
            </span>
            <span className={cn("text-[17px] tabular-nums", iso === today ? "font-extrabold" : "font-semibold")}>
              {Number(iso.slice(8))}
            </span>
            <span className="mt-1 flex h-[7px] gap-[3px]">
              {dots.slice(0, 4).map((d) => (
                <i
                  key={d.key}
                  className="h-[7px] w-[7px] rounded-full border-[1.5px]"
                  style={{ borderColor: d.color, backgroundColor: d.done ? d.color : undefined }}
                />
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
}
