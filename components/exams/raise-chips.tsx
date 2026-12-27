import { toRaise, type SubjectGoal } from "@/lib/grades";
import { cn } from "@/lib/utils";

/** 올릴 과목을 "수학 2 → 1등급"으로 보여 준다. 올릴 과목이 없으면 목표만 짧게 적는다. */
export function RaiseChips({
  goals,
  chip,
  className,
}: {
  goals: SubjectGoal[];
  chip: string; // 칩의 색
  className?: string;
}) {
  const raise = toRaise(goals);
  const aimed = goals.filter((g) => g.target !== undefined);
  if (aimed.length === 0) return null;

  const labels = raise.length
    ? raise.map((g) => `${g.name} ${g.last} → ${g.target}등급`)
    : aimed.every((g) => g.target === aimed[0].target)
      ? [`모두 ${aimed[0].target}등급`]
      : aimed.map((g) => `${g.name} ${g.target}등급`);

  return (
    <span className={cn("flex flex-wrap gap-1.5", className)}>
      {labels.map((label) => (
        <span key={label} className={cn("rounded-lg px-2.5 py-1 text-sm font-bold tabular-nums", chip)}>
          {label}
        </span>
      ))}
    </span>
  );
}
