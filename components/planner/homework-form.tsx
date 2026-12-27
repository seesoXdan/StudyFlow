"use client";

import { useMemo, useRef, useState } from "react";
import { readAmount, splitWork, type WorkPart } from "@/lib/amount";
import {
  homeworkDays,
  matchSubject,
  nextClasses,
  type ClassRow,
  type PlannerData,
} from "@/lib/planner";
import { weekdayShort } from "@/lib/date";
import { cn } from "@/lib/utils";

/** 누르면 입력 칸에 먼저 적히는 말. 뒤에 번호나 쪽수만 이어 적으면 된다. */
const STARTERS: Record<string, string[]> = {
  수학: ["어싸", "DNA", "Theme"],
  영어: ["본문 단어", "듣기", "문법"],
  국어: ["매3비", "모의고사", "프린트"],
};

export interface HomeworkResult {
  text: string;
  parts: WorkPart[];
  due: { date: string; cls: ClassRow };
}

export function HomeworkForm({
  data,
  cls,
  classDate,
  today,
  onSave,
  onNone,
  onCancel,
}: {
  data: PlannerData;
  cls: ClassRow;
  classDate: string;
  today: string;
  onSave: (result: HomeworkResult) => void;
  onNone: () => void;
  onCancel?: () => void; // 이미 적은 수업에 더 넣을 때
}) {
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [dueIndex, setDueIndex] = useState(0);
  const [picked, setPicked] = useState<string[] | null>(null); // 분량을 나눌 날
  const [single, setSingle] = useState<string | null>(null); // 나눌 수 없을 때 하는 날

  const next = useMemo(() => nextClasses(data, cls, classDate, 2), [data, cls, classDate]);
  const due = next[Math.min(dueIndex, next.length - 1)];
  const options = useMemo(
    () => (due ? homeworkDays(data, cls, classDate, due.date, today) : { days: [], picked: [] }),
    [data, cls, classDate, due, today]
  );

  const amount = readAmount(text);
  const chosen = amount
    ? options.days.filter((d) => (picked ?? options.picked).includes(d))
    : [single ?? options.picked.find((d) => d > classDate) ?? options.days[0]].filter(Boolean);
  const parts = splitWork(text, chosen);
  const partOf = new Map(parts.map((p) => [p.date, p]));
  const wide = options.days.length > 5 || parts.some((p) => (p.part?.length ?? 0) > 7);

  const subject = matchSubject(cls.subject, data.subjects)?.name ?? "";
  const words = STARTERS[subject] ?? ["프린트", "문제집"];

  function pickDue(i: number) {
    setDueIndex(i);
    setPicked(null);
    setSingle(null);
  }

  function pickDay(day: string) {
    if (!amount) return setSingle(day);
    const now = picked ?? options.picked;
    setPicked(now.includes(day) ? now.filter((d) => d !== day) : [...now, day]);
  }

  function save() {
    if (due && parts.length) onSave({ text: text.trim(), parts, due });
  }

  return (
    <div className="px-3.5 pb-3.5">
      <p className="mb-2.5 text-lg font-extrabold tracking-tight">숙제 뭐 나왔어요?</p>
      <input
        ref={input}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
          e.preventDefault();
          save();
        }}
        aria-label="숙제 적기"
        placeholder={`예) ${words[0]} 1~60번`}
        autoComplete="off"
        enterKeyHint="done"
        maxLength={60}
        className="h-12 w-full rounded-xl border-[1.5px] border-border bg-card px-3.5 text-base placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none"
      />

      {!text.trim() ? (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {words.map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => {
                setText(`${w} `);
                input.current?.focus();
              }}
              className="h-9 rounded-full border border-border bg-card px-3.5 text-sm hover:border-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {w}
            </button>
          ))}
          <button
            type="button"
            onClick={onCancel ?? onNone}
            className="h-9 rounded-full px-3.5 text-sm text-foreground/75 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {onCancel ? "닫기" : "숙제 없음"}
          </button>
        </div>
      ) : !due ? (
        <p className="mt-2.5 text-sm">다음 수업을 찾지 못했어요. 시간표를 확인해 주세요.</p>
      ) : (
        <>
          <div role="group" aria-label="언제까지" className="mt-3 flex flex-wrap gap-1.5">
            {next.map((n, i) => (
              <button
                key={`${n.date}-${n.cls.id}`}
                type="button"
                aria-pressed={i === dueIndex}
                onClick={() => pickDue(i)}
                className={cn(
                  "h-9 rounded-lg border-[1.5px] bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  i === dueIndex ? "border-primary font-bold" : "border-border"
                )}
              >
                {Number(n.date.slice(5, 7))}/{Number(n.date.slice(8))}({weekdayShort(n.date)}) 수업 전까지
              </button>
            ))}
          </div>
          <div
            role="group"
            aria-label="할 날"
            className="mt-2 grid gap-1.5"
            style={{
              gridTemplateColumns: `repeat(${wide ? Math.min(4, options.days.length) : options.days.length}, minmax(0, 1fr))`,
            }}
          >
            {options.days.map((d) => {
              const part = partOf.get(d);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={Boolean(part)}
                  onClick={() => pickDay(d)}
                  className={cn(
                    "min-h-[58px] overflow-hidden whitespace-nowrap rounded-xl border-[1.5px] py-1.5 text-center text-[13px] leading-snug tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    part ? "border-primary bg-card" : "border-border text-foreground/75"
                  )}
                >
                  <b className={cn("block text-sm", !part && "font-medium")}>
                    {d === today ? "오늘" : weekdayShort(d)}
                  </b>
                  {part ? part.part ?? "하는 날" : amount ? "쉬기" : "\u00a0"}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[13px] text-foreground/75">
            {amount ? "날짜를 누르면 그날은 빼고 다시 나눠요." : "할 날을 누르세요. 번호나 쪽수를 적으면 날짜별로 나눠 줘요."}
          </p>
          <button
            type="button"
            disabled={!parts.length}
            onClick={save}
            className="mt-3 h-12 w-full rounded-xl bg-primary text-base font-bold text-primary-foreground disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {parts.length > 1
              ? `${parts.length}일에 나눠 넣기`
              : parts.length === 1
                ? `${parts[0].date === today ? "오늘" : `${weekdayShort(parts[0].date)}요일`}에 넣기`
                : "날짜를 하나는 골라 주세요"}
          </button>
        </>
      )}
    </div>
  );
}
