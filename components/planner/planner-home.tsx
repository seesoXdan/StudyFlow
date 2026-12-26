"use client";

import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ExamDday } from "@/components/home/exam-dday";
import { SetupNotice } from "@/components/home/setup-notice";
import { StudyFormDialog } from "@/components/forms/study-form-dialog";
import { ClassBlock } from "./class-block";
import { SemesterDay, VacationDay } from "./day-view";
import { HomeworkForm, type HomeworkResult } from "./homework-form";
import { QuickAdd, daysLabel, type QuickAddHandle, type QuickAddResult } from "./quick-add";
import { RoutineDialog } from "./routine-dialog";
import { SeasonToggle } from "./season-toggle";
import { StaleTasks } from "./stale-tasks";
import { WeekStrip } from "./week-strip";
import { useNow } from "@/hooks/use-now";
import { usePlannerData } from "@/hooks/use-planner";
import { STARTER_ROUTINES, seasonLabel } from "@/lib/constants";
import { addDaysISO, dateRange, formatDayTitle, weekdayShort } from "@/lib/date";
import {
  DEFAULT_MINUTES,
  className as nameOf,
  classesOn,
  homeworkAnswer,
  isStale,
  matchSubject,
  planDay,
  plannedDateOf,
  toClock,
  toMinutes,
  type ClassRow,
  type PlanItem,
  type Task,
} from "@/lib/planner";
import {
  addRoutine,
  addStudyTask,
  deleteStudyTask,
  recordRoutine,
  saveSettings,
  setDayFlag,
  updateStudyTask,
} from "@/lib/repositories";
import type { StudyTaskInput } from "@/lib/schemas";

const GRAY = "#64748B";

/**
 * 저장은 기다리지 않는다. 화면은 기기에 먼저 반영되고, 인터넷이 끊겨 있어도
 * 다시 연결되면 저장된다.
 */
function run(work: Promise<unknown>, message?: string, undo?: () => Promise<unknown>) {
  work.catch(() => toast.error("저장에 실패했어요"));
  if (!message) return;
  toast.success(
    message,
    undo && { action: { label: "되돌리기", onClick: () => run(undo()) } }
  );
}

export function PlannerHome() {
  const { data, subjectMap, loading } = usePlannerData();
  const now = useNow();
  const quick = useRef<QuickAddHandle>(null);
  const [picked, setPicked] = useState<string | null>(null); // null이면 오늘
  const [askOpen, setAskOpen] = useState<string | null>(null); // "수업id@날짜"
  const [listOpen, setListOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);

  const today = now?.today ?? "";
  const selected = picked ?? today;
  const plan = useMemo(
    () => (today ? planDay(data, selected, today) : null),
    [data, selected, today]
  );
  const strip = useMemo(
    () => (today ? dateRange(addDaysISO(today, -1), addDaysISO(today, 5)) : []),
    [today]
  );

  if (loading || !now || !plan) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const colorOf = (id: string) => subjectMap.get(id)?.color ?? GRAY;
  const classColor = (c: ClassRow) => matchSubject(c.subject, data.subjects)?.color ?? GRAY;
  const isToday = selected === today;

  /* ---- 숙제 묻기: 오늘 끝난 수업 중 마지막 것, 없으면 어제 것 ---- */
  const unanswered = (iso: string) =>
    classesOn(data, iso).filter(
      (c) =>
        homeworkAnswer(data, c.id, iso) === undefined &&
        (iso < today || toMinutes(c.endTime) <= now.minutes)
    );
  const autoAsk = unanswered(today).at(-1);
  const yesterday = addDaysISO(today, -1);
  const lateAsk = isToday ? unanswered(yesterday).at(-1) : undefined;
  const opened = askOpen?.endsWith(`@${selected}`) ? askOpen.split("@")[0] : null;
  const asking = opened ?? (isToday ? autoAsk?.id ?? null : null);

  function saveHomework(cls: ClassRow, classDate: string, { text, parts, due }: HomeworkResult) {
    const dueName = nameOf(due.cls);
    const subjectId = matchSubject(cls.subject, data.subjects)?.id ?? "";
    run(
      Promise.all(
        parts.map((p) =>
          addStudyTask({
            subjectId,
            title: p.title,
            date: p.date,
            completed: false,
            homework: { classId: cls.id, classDate, text, dueDate: due.date, dueName },
          })
        )
      ),
      parts.length > 1
        ? `${parts.map((p) => weekdayShort(p.date)).join("·")}에 나눠 넣었어요`
        : `${weekdayShort(parts[0].date)}요일에 넣었어요`
    );
    if (homeworkAnswer(data, cls.id, classDate) === "") {
      run(setDayFlag(classDate, "noHomework", cls.id, false));
    }
    setAskOpen(null);
  }

  const askForm = (cls: ClassRow, classDate: string) => (
    <HomeworkForm
      key={`${cls.id}@${classDate}`}
      data={data}
      cls={cls}
      classDate={classDate}
      today={today}
      onSave={(result) => saveHomework(cls, classDate, result)}
      onNone={() =>
        run(setDayFlag(classDate, "noHomework", cls.id, true), "숙제 없는 날로 적었어요", () =>
          setDayFlag(classDate, "noHomework", cls.id, false)
        )
      }
      onCancel={
        homeworkAnswer(data, cls.id, classDate) !== undefined ? () => setAskOpen(null) : undefined
      }
    />
  );

  /* ---- 할 일 한 줄 ---- */
  function toggle(item: PlanItem) {
    if (item.task?.routineKey) return run(deleteStudyTask(item.task.id));
    if (item.task) return run(updateStudyTask(item.task.id, { completed: !item.done }));
    if (!item.routineKey) return;
    run(
      recordRoutine({
        routineKey: item.routineKey,
        title: item.title,
        subjectId: item.subjectId,
        date: selected,
        goalMinutes: item.minutes,
      })
    );
  }

  function moveTask(task: Task, to: string) {
    run(
      updateStudyTask(task.id, { date: to, plannedDate: plannedDateOf(task) }),
      `${to === today ? "오늘" : `${weekdayShort(to)}요일`}로 보냈어요`,
      () => updateStudyTask(task.id, { date: task.date, plannedDate: plannedDateOf(task) })
    );
  }

  function actionFor(item: PlanItem) {
    const task = item.task;
    if (task && !task.routineKey) {
      if (selected < today) return { label: "오늘로", onClick: () => moveTask(task, today) };
      return {
        label: isToday ? "내일로" : "다음 날로",
        onClick: () => moveTask(task, addDaysISO(selected, 1)),
      };
    }
    const key = item.routineKey ?? item.key;
    return {
      label: "빼기",
      onClick: () =>
        run(setDayFlag(selected, "skip", key, true), "이날만 뺐어요. 목록에는 그대로 있어요", () =>
          setDayFlag(selected, "skip", key, false)
        ),
    };
  }

  /* ---- 한 줄 추가 ---- */
  function add(line: QuickAddResult) {
    if (line.days) {
      run(
        addRoutine({
          season: data.season,
          subjectId: line.subjectId,
          title: line.title,
          days: line.days,
          startTime: line.start === null ? undefined : toClock(line.start),
          minutes: line.minutes ?? DEFAULT_MINUTES,
          place: line.place ?? "home",
        }),
        `${daysLabel(line.days)}${line.days.length < 7 ? "요일마다" : ""} 들어가요`
      );
      return;
    }
    const date = line.date ?? selected;
    run(
      addStudyTask({
        subjectId: line.subjectId,
        title: line.title,
        date,
        startTime: line.start === null ? undefined : toClock(line.start),
        goalMinutes: line.minutes ?? undefined,
        completed: false,
        place: line.place ?? undefined,
      }),
      `${date === today ? "오늘" : `${weekdayShort(date)}요일`}에 넣었어요`
    );
  }

  function dropTask(task: Task) {
    const { id, createdAt, updatedAt, ...fields } = task;
    run(deleteStudyTask(id), "버렸어요", () =>
      addStudyTask({ ...fields, plannedDate: plannedDateOf(task) })
    );
  }

  function startWithSuggested() {
    run(
      Promise.all(
        STARTER_ROUTINES[data.season].map(({ subject, ...r }) =>
          addRoutine({
            ...r,
            season: data.season,
            subjectId: matchSubject(subject, data.subjects)?.id ?? "",
          })
        )
      ),
      `${seasonLabel(data.season)} 목록을 만들었어요`
    );
  }

  const stale = data.tasks.filter((t) => isStale(t, today));
  const listCount = data.routines.filter((r) => r.season === data.season).length;
  const Day = data.season === "vacation" ? VacationDay : SemesterDay;

  return (
    <div className="space-y-4 pb-20">
      <SetupNotice />
      <ExamDday />

      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[21px] font-extrabold tracking-tight">{formatDayTitle(selected)}</h2>
        <SeasonToggle
          value={data.season}
          onChange={(season) => run(saveSettings({ season }), `${seasonLabel(season)}용으로 바꿨어요`)}
        />
      </div>

      <WeekStrip
        today={today}
        selected={selected}
        onSelect={(iso) => setPicked(iso === today ? null : iso)}
        days={strip.map((iso) => {
          const p = iso === selected ? plan : planDay(data, iso, today);
          return {
            iso,
            dots: [...p.school, ...p.home].map((i) => ({
              key: i.key,
              color: colorOf(i.subjectId),
              done: i.done,
            })),
          };
        })}
      />

      {lateAsk && (
        <ClassBlock cls={lateAsk} color={classColor(lateAsk)} when="어제" ended>
          {askForm(lateAsk, yesterday)}
        </ClassBlock>
      )}

      <Day
        key={`${data.season}-${selected}`}
        data={data}
        plan={plan}
        today={today}
        minutes={now.minutes}
        colorOf={colorOf}
        classColor={classColor}
        asking={asking}
        renderAsk={(cls) => askForm(cls, selected)}
        onAsk={(cls) => setAskOpen(`${cls.id}@${selected}`)}
        onOff={(cls, off) =>
          run(
            setDayFlag(selected, "off", cls.id, off),
            off ? "이번만 휴강으로 바꿨어요" : undefined,
            () => setDayFlag(selected, "off", cls.id, !off)
          )
        }
        onToggle={toggle}
        onOpen={(item) =>
          item.task && !item.task.routineKey ? setEditing(item.task) : setListOpen(true)
        }
        actionFor={actionFor}
        onPickTime={(start) => quick.current?.focusAt(start)}
      />

      {isToday && stale.length > 0 && (
        <StaleTasks
          tasks={stale}
          onMove={(task, to) => {
            const date = to === "today" ? today : addDaysISO(today, 1);
            run(
              updateStudyTask(task.id, { date, plannedDate: date }),
              to === "today" ? "오늘 할 일에 넣었어요" : "내일 할 일에 넣었어요"
            );
          }}
          onDrop={dropTask}
          onDropAll={() =>
            run(Promise.all(stale.map((task) => deleteStudyTask(task.id))), "모두 버렸어요")
          }
        />
      )}

      {listCount === 0 && (
        <section className="rounded-xl bg-muted p-4">
          <h3 className="text-base font-bold">{seasonLabel(data.season)} 목록이 비어 있어요</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            요일마다 할 공부를 정해 두면 자동으로 들어가요. 지난 기록에서 자주 한 것으로 시작할 수 있어요.
          </p>
          <ul className="mt-2.5 space-y-1 text-sm">
            {STARTER_ROUTINES[data.season].map((r) => (
              <li key={r.title}>
                {r.title} <span className="text-muted-foreground">({daysLabel(r.days)})</span>
              </li>
            ))}
          </ul>
          <Button className="mt-3 w-full" onClick={startWithSuggested}>
            이 목록으로 시작하기
          </Button>
        </section>
      )}

      <button
        type="button"
        onClick={() => setListOpen(true)}
        className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl bg-muted px-3.5 text-[15px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {seasonLabel(data.season)} 목록 고치기
        <span className="flex items-center gap-1 text-sm font-normal text-muted-foreground">
          {listCount}개 <ChevronRight className="h-4 w-4" />
        </span>
      </button>

      <div className="fixed inset-x-0 bottom-[calc(61px+env(safe-area-inset-bottom))] z-30 border-t border-border bg-background lg:bottom-0 lg:left-64">
        <QuickAdd
          ref={quick}
          data={data}
          today={today}
          selected={selected}
          onAdd={add}
          className="mx-auto max-w-3xl px-4 py-2.5 lg:px-8"
        />
      </div>

      <RoutineDialog
        open={listOpen}
        onOpenChange={setListOpen}
        data={data}
        today={today}
        colorOf={colorOf}
      />

      <StudyFormDialog
        open={Boolean(editing)}
        onOpenChange={(v) => !v && setEditing(null)}
        subjects={data.subjects}
        title="공부 고치기"
        showPlace={data.season === "semester"}
        defaultValues={
          editing
            ? {
                subjectId: editing.subjectId,
                title: editing.title,
                date: editing.date,
                startTime: editing.startTime ?? "",
                endTime: editing.endTime ?? "",
                memo: editing.memo ?? "",
                completed: editing.completed,
                place: editing.place,
              }
            : undefined
        }
        onSubmit={async (values: StudyTaskInput) => {
          if (!editing) return;
          const { date, ...rest } = values;
          run(
            updateStudyTask(editing.id, date === editing.date ? rest : values),
            "고쳤어요"
          );
        }}
        onDelete={() => editing && dropTask(editing)}
      />
    </div>
  );
}
