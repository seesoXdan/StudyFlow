"use client";

import { toast } from "sonner";
import { Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { TimeSelect } from "@/components/planner/fields";
import { useSettings } from "@/hooks/use-data";
import { DAY_END, DAY_START, toClock, toMinutes } from "@/lib/planner";
import { saveSettings } from "@/lib/repositories";

/** 시작과 끝 사이에 두어야 하는 최소 시간(분) */
const MIN_SPAN = 120;

/** 방학에 공부를 넣는 시간대. */
export function DayHoursCard() {
  const { settings, loading } = useSettings();
  const start = settings?.dayStart ?? DAY_START;
  const end = settings?.dayEnd ?? DAY_END;

  function save(patch: { dayStart?: string; dayEnd?: string }) {
    saveSettings(patch)
      .then(() => toast.success("저장했어요"))
      .catch(() => toast.error("저장에 실패했어요"));
  }

  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold">방학 하루 시간</p>
            <p className="text-xs text-muted-foreground">이 시간 안의 빈 시간에 공부를 넣어요.</p>
          </div>
        </div>
        {loading ? (
          <Skeleton className="h-16 w-full" />
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Label className="space-y-1 text-[13px] font-normal text-muted-foreground">
              하루 시작
              <TimeSelect
                from="05:00"
                to={toClock(toMinutes(end) - MIN_SPAN)}
                value={start}
                onChange={(dayStart) => dayStart && save({ dayStart })}
              />
            </Label>
            <Label className="space-y-1 text-[13px] font-normal text-muted-foreground">
              하루 끝
              <TimeSelect
                from={toClock(toMinutes(start) + MIN_SPAN)}
                value={end}
                onChange={(dayEnd) => dayEnd && save({ dayEnd })}
              />
            </Label>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
