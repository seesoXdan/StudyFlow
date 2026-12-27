"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { usePushServer } from "@/hooks/use-data";
import { askTestPush } from "@/lib/repositories";
import { currentDevice, pushSupport, turnOffPush, turnOnPush } from "@/lib/push";

type Status = "checking" | "install" | "none" | "blocked" | "off" | "on";

const NOTE: Record<Status, string> = {
  checking: "확인하는 중이에요.",
  install: "아이폰은 공유 버튼에서 '홈 화면에 추가'를 누르고, 그 아이콘으로 열어야 켤 수 있어요.",
  none: "이 브라우저는 알림을 받을 수 없어요. 휴대폰에서 열어 보세요.",
  blocked: "이 앱의 알림이 막혀 있어요. 휴대폰 설정에서 알림을 허용해 주세요.",
  off: "학원이 끝나는 시각에 숙제를 물어봐요. 이 기기에만 켜져요.",
  on: "학원이 끝나는 시각에 숙제를 물어봐요. 휴강이면 보내지 않아요.",
};

/**
 * 학원 끝나는 시각 알림. 기기마다 따로 켠다. 보내는 쪽(push/)을 연결하기
 * 전에는 켤 수 없으므로 아예 보이지 않는다.
 */
export function PushCard() {
  const { server } = usePushServer();
  const publicKey = server?.publicKey;
  const [status, setStatus] = useState<Status>("checking");
  const [device, setDevice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!publicKey) return;
    const support = pushSupport();
    if (support !== "ok") return setStatus(support);
    if (Notification.permission === "denied") return setStatus("blocked");
    currentDevice(publicKey)
      .then((id) => {
        setDevice(id);
        setStatus(id ? "on" : "off");
      })
      .catch(() => setStatus("off"));
  }, [publicKey]);

  async function change(on: boolean) {
    if (!publicKey) return;
    setBusy(true);
    try {
      if (on) {
        const id = await turnOnPush(publicKey);
        setDevice(id);
        setStatus(id ? "on" : Notification.permission === "denied" ? "blocked" : "off");
      } else if (device) {
        await turnOffPush(device);
        setDevice(null);
        setStatus("off");
      }
    } catch {
      toast.error(on ? "알림을 켜지 못했어요. 잠시 뒤 다시 해 주세요." : "알림을 끄지 못했어요");
    } finally {
      setBusy(false);
    }
  }

  if (!publicKey) return null;

  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted">
            <Bell className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">학원 끝나는 시각 알림</p>
            <p className="text-xs text-muted-foreground">{NOTE[status]}</p>
          </div>
          <Switch
            checked={status === "on"}
            disabled={busy || (status !== "on" && status !== "off")}
            onCheckedChange={change}
            aria-label="학원 끝나는 시각 알림"
          />
        </div>
        {status === "on" && device && (
          <Button
            variant="outline"
            className="w-full"
            onClick={() =>
              askTestPush(device)
                .then(() => toast.success("5분 안에 시험 알림이 와요"))
                .catch(() => toast.error("부탁하지 못했어요"))
            }
          >
            시험 알림 받아 보기
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
