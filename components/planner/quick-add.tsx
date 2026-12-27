"use client";

import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { countLabel, evenSizes, readSpan, type Span } from "@/lib/amount";
import { DEFAULT_MINUTES, matchSubject, toClock, type PlannerData } from "@/lib/planner";
import { ALL_DAYS, readLine, type QuickLine } from "@/lib/quick-line";
import { WEEKDAYS } from "@/lib/constants";
import { addDaysISO, dateRange, formatMonthDay, formatShortDate, weekdayOf } from "@/lib/date";
import { cn, formatMinutes } from "@/lib/utils";
import type { Weekday } from "@/types";

/** 끝나는 날까지 나눠 할 것. "수학 문제집 1~640번 2월 28일까지" */
interface GoalLine extends Span {
  dueDate: string;
  days: Weekday[];
}

export interface QuickAddResult extends QuickLine {
  subjectId: string;
  goal: GoalLine | null;
}

export interface QuickAddHandle {
  focusAt: (start: number) => void;
}

export function daysLabel(days: Weekday[]): string {
  if (days.length === 7) return "매일";
  return WEEKDAYS.filter((w) => days.includes(w.key)).map((w) => w.short).join("·");
}

/** "매일 10문제". 할 날이 하루도 없으면 null. */
function dailyLabel(goal: GoalLine, today: string): string | null {
  const days = dateRange(today, goal.dueDate).filter((d) => goal.days.includes(weekdayOf(d)));
  if (days.length === 0) return null;
  const sizes = evenSizes(goal.to - goal.from + 1, days.length);
  const [most, least] = [sizes[0], sizes[sizes.length - 1]];
  const amount = countLabel(most, goal.unit, goal.title);
  return `${daysLabel(goal.days)} ${least > 0 && least < most ? `${least}~${amount}` : amount}`;
}

/** 두 달쯤 뒤의 월말. 입력 예시에 쓴다. */
function exampleDue(today: string): string {
  const [y, m] = addDaysISO(today, 45).split("-").map(Number);
  return `${m}월 ${new Date(y, m, 0).getDate()}일`;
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
  const [focused, setFocused] = useState(false);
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
    days: read.days ?? (selected || read.date ? null : ALL_DAYS),
    date: read.date ?? selected ?? null,
  };
  const span = read.until ? readSpan(read.title) : null;
  const goal: GoalLine | null =
    read.until && span?.title ? { ...span, dueDate: read.until, days: read.days ?? ALL_DAYS } : null;
  const daily = goal && dailyLabel(goal, today);
  const subject = matchSubject(goal?.title ?? line.title, data.subjects);
  const ready = read.until ? Boolean(daily) : Boolean(line.title);

  const when = goal
    ? [daily!, `${formatMonthDay(goal.dueDate)}까지`]
    : [
        line.days
          ? `${daysLabel(line.days)}${line.days.length < 7 ? "요일마다" : ""}`
          : `${formatShortDate(line.date!)} 한 번`,
      ];
  const how = vacation
    ? [
        ...(line.start !== null ? [toClock(line.start)] : []),
        formatMinutes(line.minutes ?? DEFAULT_MINUTES),
      ]
    : line.place
      ? [line.place === "school" ? "학교에서" : "집에서"]
      : [];
  const tags = ready ? [subject?.name ?? "과목 없음", ...when, ...how] : [];
  const hint =
    read.until && !ready
      ? goal
        ? "그날까지 할 수 있는 요일이 없어요."
        : `얼마나 할지도 적어 주세요. 예) 수학 문제집 1~640번 ${formatMonthDay(read.until)}까지`
      : null;
  const examples = [
    vacation ? "물리 인강 월수금 1시간" : "영어 듣기 화목 학교에서",
    `수학 문제집 1~640번 ${exampleDue(today)}까지`,
  ];

  function submit() {
    if (!ready) return;
    onAdd({ ...line, subjectId: subject?.id ?? "", goal });
    setText("");
    setAt(null);
  }

  return (
    <div className={className}>
      {hint && <p className="pb-2 text-sm text-muted-foreground">{hint}</p>}
      {focused && !text && at === null && (
        <div className="flex flex-wrap gap-1.5 pb-2">
          {examples.map((example) => (
            <button
              key={example}
              type="button"
              // 입력 칸이 초점을 잃으면 이 줄이 사라져 누를 수 없게 된다
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => setText(example)}
              className="min-h-9 rounded-full border border-border bg-card px-3 text-left text-[13px] text-muted-foreground hover:text-foreground"
            >
              {example}
            </button>
          ))}
        </div>
      )}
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
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            e.preventDefault();
            submit();
          }}
          aria-label="한 줄로 추가"
          placeholder={`예) ${examples[0]}`}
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
