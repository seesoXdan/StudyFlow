"use client";

import { SEASONS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Season } from "@/types";

export function SeasonToggle({
  value,
  onChange,
}: {
  value: Season;
  onChange: (season: Season) => void;
}) {
  return (
    <div
      role="group"
      aria-label="방학용과 학기중용 전환"
      className="grid shrink-0 grid-cols-2 rounded-xl bg-muted p-1"
    >
      {SEASONS.map((s) => (
        <button
          key={s.key}
          type="button"
          aria-pressed={value === s.key}
          onClick={() => value !== s.key && onChange(s.key)}
          className={cn(
            "h-10 whitespace-nowrap rounded-lg px-3.5 text-[15px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            value === s.key ? "bg-primary text-primary-foreground" : "text-muted-foreground"
          )}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}
