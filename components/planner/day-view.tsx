"use client";

import { Fragment, type ReactNode } from "react";
import { CalendarDays, Plus } from "lucide-react";
import { ClassBlock, RestingClass } from "./class-block";
import { TaskRow } from "./task-row";
import { eventCategoryColor } from "@/lib/constants";
import {
  homeworkAnswer,
  layoutVacation,
  toClock,
  toMinutes,
  type ClassRow,
  type DayPlan,
  type PlanEvent,
  type PlanItem,
  type PlannerData,
  type Row,
} from "@/lib/planner";
import { cn, formatMinutes } from "@/lib/utils";

export interface DayViewProps {
  data: PlannerData;
  plan: DayPlan;
  today: string;
  minutes: number; // 지금 시각
  colorOf: (subjectId: string) => string;
  classColor: (cls: ClassRow) => string;
  asking: string | null; // 숙제를 묻고 있는 수업 id
  renderAsk: (cls: ClassRow) => ReactNode;
  onAsk: (cls: ClassRow) => void;
  onOff: (cls: ClassRow, off: boolean) => void;
  onToggle: (item: PlanItem) => void;
  onOpen: (item: PlanItem) => void;
  actionFor: (item: PlanItem) => { label: string; onClick: () => void };
  onPickTime: (start: number) => void;
}

function EventBlock({ event, minHeight }: { event: PlanEvent; minHeight?: number }) {
  return (
    <div
      className="flex min-h-14 flex-col justify-center rounded-xl px-3.5 py-2.5"
      style={{
        minHeight,
        backgroundColor: `color-mix(in srgb, ${eventCategoryColor(event.category)} var(--tint), hsl(var(--card)))`,
      }}
    >
      <p className="text-base font-bold">{event.title}</p>
      <p className="text-[13px] tabular-nums text-foreground/75">
        {event.start !== undefined && event.end !== undefined
          ? `${toClock(event.start)}~${toClock(event.end)}`
          : "하루 종일"}
        , {event.category}
      </p>
    </div>
  );
}

function DayClass({
  day,
  cls,
  minHeight,
}: {
  day: DayViewProps;
  cls: ClassRow;
  minHeight?: number;
}) {
  const { data, plan, today, minutes } = day;
  const ended = plan.iso < today || (plan.iso === today && toMinutes(cls.endTime) <= minutes);
  return (
    <ClassBlock
      cls={cls}
      color={day.classColor(cls)}
      ended={ended}
      answer={homeworkAnswer(data, cls.id, plan.iso)}
      minHeight={minHeight}
      onAsk={() => day.onAsk(cls)}
      onOff={() => day.onOff(cls, true)}
    >
      {day.asking === cls.id ? day.renderAsk(cls) : undefined}
    </ClassBlock>
  );
}

/** 방학: 시간 순서대로. 학원 사이 빈 시간에 할 일이 들어간다. */
export function VacationDay(props: DayViewProps) {
  const { plan, today, minutes, colorOf, asking, onOff, onToggle, onOpen, actionFor, onPickTime } = props;
  const isToday = plan.iso === today;
  const { from, rows, late, room, need } = layoutVacation(plan, isToday ? minutes : undefined);
  const allDay = plan.events.filter((e) => e.start === undefined);
  const over = need > room;
  const firstUpcoming = rows.findIndex((r) => !r.past);

  const height = (r: Row) => Math.round(56 + Math.max(0, (r.end - r.start - 60) / 60) * 16);

  function cell(r: Row) {
    switch (r.kind) {
      case "class":
        return <DayClass day={props} cls={r.cls} minHeight={height(r)} />;
      case "rest":
        return <RestingClass cls={r.cls} onResume={() => onOff(r.cls, false)} />;
      case "event":
        return <EventBlock event={r.event} minHeight={height(r)} />;
      case "meal":
        return <p className="flex min-h-9 items-center px-3.5 text-sm text-muted-foreground">{r.name}</p>;
      case "gap":
        return (
          <button
            type="button"
            onClick={() => onPickTime(r.start)}
            className="flex min-h-11 w-full items-center justify-between rounded-xl border-[1.5px] border-dashed border-border px-3.5 text-sm text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {formatMinutes(r.end - r.start)} 비어 있음
            <Plus className="h-[18px] w-[18px]" aria-label="이 시간에 추가" />
          </button>
        );
      case "task":
        return (
          <TaskRow
            item={r.item}
            color={colorOf(r.item.subjectId)}
            note={`${formatMinutes(r.item.minutes)}, ${r.item.why}`}
            extra={
              r.moved && r.item.pref !== undefined
                ? `${toClock(r.item.pref)} 대신 ${toClock(r.start)}에 넣었어요`
                : undefined
            }
            minHeight={height(r)}
            onToggle={() => onToggle(r.item)}
            onOpen={() => onOpen(r.item)}
            action={actionFor(r.item)}
          />
        );
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <p className={cn("text-[15px]", over && "font-semibold text-alert")}>
          {over ? (
            `쓸 수 있는 시간보다 할 일이 ${formatMinutes(need - room)} 많아요. 하나를 다른 날로 보내세요.`
          ) : plan.home.length > 0 && need === 0 ? (
            "할 일을 다 했어요."
          ) : (
            <>
              {isToday && "지금부터 "}쓸 수 있는 시간 <b>{formatMinutes(room)}</b>, 할 일{" "}
              <b>{need ? formatMinutes(need) : "없음"}</b>
            </>
          )}
        </p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div
            className={cn("h-full rounded-full transition-all", over ? "bg-alert" : "bg-primary")}
            style={{ width: `${room ? Math.min(100, (need / room) * 100) : need ? 100 : 0}%` }}
          />
        </div>
      </div>

      {allDay.map((e) => (
        <p key={e.id} className="flex items-center gap-2 text-[15px]">
          <CalendarDays className="h-4 w-4 shrink-0" style={{ color: eventCategoryColor(e.category) }} />
          {e.title}
        </p>
      ))}

      <div className="grid grid-cols-[46px_minmax(0,1fr)] gap-x-2.5 gap-y-2">
        {rows.map((r, i) => {
          const wide = r.kind === "class" && asking === r.cls.id;
          const key = r.kind === "task" ? r.item.key : `${r.kind}-${r.start}`;
          return (
            <Fragment key={key}>
              {isToday && i === firstUpcoming && <NowLine minutes={from} />}
              {!wide && (
                <span
                  className={cn(
                    "text-[13px] tabular-nums text-muted-foreground",
                    r.kind === "meal" ? "pt-2" : "pt-4"
                  )}
                >
                  {toClock(r.start)}
                </span>
              )}
              <div className={cn("min-w-0", wide && "col-span-2")}>{cell(r)}</div>
            </Fragment>
          );
        })}
        {isToday && firstUpcoming === -1 && <NowLine minutes={from} />}
      </div>

      {late.length > 0 && (
        <section>
          <h3 className="text-lg font-extrabold tracking-tight">빈 시간이 없어 못 넣은 것</h3>
          <p className="mb-2.5 text-sm text-muted-foreground">다른 날로 보내거나 빼세요.</p>
          <div className="space-y-2">
            {late.map((item) => (
              <TaskRow
                key={item.key}
                item={item}
                color={colorOf(item.subjectId)}
                note={`${formatMinutes(item.minutes)}, ${item.why}`}
                onToggle={() => onToggle(item)}
                onOpen={() => onOpen(item)}
                action={actionFor(item)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function NowLine({ minutes }: { minutes: number }) {
  return (
    <div className="col-span-2 my-1 flex items-center gap-2.5 text-[13px] font-bold tabular-nums text-ink">
      지금 {toClock(minutes)}
      <span className="h-0.5 flex-1 rounded-full bg-primary" />
    </div>
  );
}

/** 학기중: 시간은 묻지 않고, 학교에서 할 것과 집에 와서 할 것만. */
export function SemesterDay(props: DayViewProps) {
  const { plan, colorOf, onOff, onToggle, onOpen, actionFor } = props;
  const schoolDay = plan.lessons.length > 0;

  const row = (item: PlanItem) => (
    <TaskRow
      key={item.key}
      item={item}
      color={colorOf(item.subjectId)}
      note={item.why}
      onToggle={() => onToggle(item)}
      onOpen={() => onOpen(item)}
      action={actionFor(item)}
    />
  );
  const nothing =
    !plan.classes.length && !plan.resting.length && !plan.events.length && !plan.home.length;

  return (
    <div className="space-y-5">
      {schoolDay && (
        <section>
          <h3 className="text-lg font-extrabold tracking-tight">학교에서</h3>
          <p className="mb-2.5 text-sm text-muted-foreground">오늘 수업: {plan.lessons.join(", ")}</p>
          <div className="space-y-2">
            {plan.school.length ? (
              plan.school.map(row)
            ) : (
              <p className="rounded-xl border-[1.5px] border-dashed border-border p-3.5 text-sm text-muted-foreground">
                학교에서 할 건 없어요.
              </p>
            )}
          </div>
        </section>
      )}
      <section>
        <h3 className="text-lg font-extrabold tracking-tight">{schoolDay ? "집에 와서" : "할 일"}</h3>
        <p className="mb-2.5 text-sm text-muted-foreground">
          {plan.classes.length ? "학원 수업은 시간표에서 가져왔어요." : "학원이 없는 날이에요."}
        </p>
        <div className="space-y-2">
          {plan.resting.map((c) => (
            <RestingClass key={c.id} cls={c} onResume={() => onOff(c, false)} />
          ))}
          {plan.classes.map((c) => (
            <DayClass key={c.id} day={props} cls={c} />
          ))}
          {plan.events.map((e) => (
            <EventBlock key={e.id} event={e} />
          ))}
          {plan.home.map(row)}
          {nothing && (
            <p className="rounded-xl border-[1.5px] border-dashed border-border p-3.5 text-sm text-muted-foreground">
              할 일이 없어요. 쉬는 날이에요.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
