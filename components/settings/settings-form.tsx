"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Download, Upload, Moon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { DayHoursCard } from "./day-hours-card";
import { PushCard } from "./push-card";
import { SubjectManager } from "./subject-manager";
import { exportAll, downloadBackup, importAll } from "@/lib/backup";

export function SettingsForm() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => setMounted(true), []);

  async function doExport() {
    setBackupBusy(true);
    try {
      const backup = await exportAll();
      downloadBackup(backup);
      toast.success("백업 파일을 내려받았어요");
    } catch {
      toast.error("백업에 실패했어요");
    } finally {
      setBackupBusy(false);
    }
  }

  async function onImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupBusy(true);
    try {
      const text = await file.text();
      const count = await importAll(JSON.parse(text));
      toast.success(`${count}개 항목을 복원했어요`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "복원에 실패했어요"
      );
    } finally {
      setBackupBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="space-y-4">
      <PushCard />
      <DayHoursCard />
      <SubjectManager />

      <Card>
        <CardContent className="flex items-center justify-between p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted">
              <Moon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">다크 모드</p>
              <p className="text-xs text-muted-foreground">어두운 테마로 전환</p>
            </div>
          </div>
          <Switch
            checked={mounted ? resolvedTheme === "dark" : false}
            onCheckedChange={(v) => setTheme(v ? "dark" : "light")}
            aria-label="다크 모드"
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3 p-5">
          <div>
            <p className="text-sm font-bold tracking-tight">백업 &amp; 복원</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              모든 데이터를 파일로 저장하거나 되돌릴 수 있어요. 없앤 메뉴의 옛 기록도 함께 담겨요.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={doExport}
              disabled={backupBusy}
            >
              <Download className="h-4 w-4" />
              백업 내보내기
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => fileRef.current?.click()}
              disabled={backupBusy}
            >
              <Upload className="h-4 w-4" />
              복원하기
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={onImportFile}
            />
          </div>
        </CardContent>
      </Card>

      <p className="px-1 text-center text-xs text-muted-foreground">
        서진 대학가자 · 가족 공용 · 로그인 없이 사용
      </p>
    </div>
  );
}
