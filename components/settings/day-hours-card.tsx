"use client";

import { toast } from "sonner";
import { Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSettings } from "@/hooks/use-data";
import { DAY_END, DAY_START, toMinutes } from "@/lib/planner";
import { saveSettings } from "@/lib/repositories";

/** 방학에 공부를 넣는 시간대. */
export function DayHoursCard() {
  const { settings } = useSettings();
  const start = settings?.dayStart ?? DAY_START;
  const end = settings?.dayEnd ?? DAY_END;

  function save(patch: { dayStart?: string; dayEnd?: string }) {
    const next = { dayStart: start, dayEnd: end, ...patch };
    if (toMinutes(next.dayEnd) - toMinutes(next.dayStart) < 120) {
      toast.error("시작과 끝 사이를 두 시간 넘게 잡아 주세요");
      return;
    }
    saveSettings(patch).catch(() => toast.error("저장에 실패했어요"));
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
        <div className="grid grid-cols-2 gap-2">
          <Label className="space-y-1 text-[13px] font-normal text-muted-foreground">
            하루 시작
            <Input
              type="time"
              className="text-foreground"
              value={start}
              onChange={(e) => e.target.value && save({ dayStart: e.target.value })}
            />
          </Label>
          <Label className="space-y-1 text-[13px] font-normal text-muted-foreground">
            하루 끝
            <Input
              type="time"
              className="text-foreground"
              value={end}
              onChange={(e) => e.target.value && save({ dayEnd: e.target.value })}
            />
          </Label>
        </div>
      </CardContent>
    </Card>
  );
}
