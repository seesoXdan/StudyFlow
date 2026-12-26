"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PlanItem } from "@/lib/planner";

interface Props {
  item: PlanItem;
  color: string;
  note?: string; // 제목 아래 첫 줄
  extra?: string; // 옮겨졌다는 안내 등
  minHeight?: number;
  onToggle: () => void;
  onOpen?: () => void;
  action?: { label: string; onClick: () => void };
}

export function TaskRow({ item, color, note, extra, minHeight, onToggle, onOpen, action }: Props) {
  const text = (
    <>
      <span
        className={cn(
          "block text-base font-semibold",
          item.done && "font-medium text-muted-foreground line-through"
        )}
      >
        {item.title}
      </span>
      {note && <span className="block text-[13px] text-muted-foreground">{note}</span>}
      {extra && <span className="block text-[13px] text-muted-foreground">{extra}</span>}
    </>
  );

  return (
    <div
      className="flex min-h-14 items-stretch rounded-xl border border-border bg-card"
      style={{ minHeight }}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={item.done}
        aria-label={`${item.title} 완료`}
        onClick={onToggle}
        className="grid h-14 w-12 shrink-0 place-items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span
          className="grid h-6 w-6 place-items-center rounded-full border-[2.5px] text-white"
          style={{ borderColor: color, backgroundColor: item.done ? color : undefined }}
        >
          {item.done && <Check className="h-3.5 w-3.5" strokeWidth={3.5} />}
        </span>
      </button>
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          className="min-w-0 flex-1 py-2.5 pr-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {text}
        </button>
      ) : (
        <div className="min-w-0 flex-1 py-2.5 pr-2">{text}</div>
      )}
      {action && !item.done && (
        <button
          type="button"
          onClick={action.onClick}
          aria-label={`${item.title} ${action.label}`}
          className="min-h-11 shrink-0 self-center whitespace-nowrap rounded-lg pl-2 pr-3.5 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
