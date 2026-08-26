"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SubjectDot } from "@/components/cards/subject-dot";
import { parseScope } from "@/lib/exam";
import { formatShortDate } from "@/lib/date";
import type { ScopeItem } from "@/types";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  subjectName: string;
  subjectColor?: string;
  date: string;
  period?: number;
  scope: ScopeItem[];
  onSave: (scope: ScopeItem[]) => Promise<void>;
}

/** 사진 없이 시험 범위를 직접 입력 (한 줄 = 항목 하나). */
export function ScopeFormDialog({
  open,
  onOpenChange,
  subjectName,
  subjectColor,
  date,
  period,
  scope,
  onSave,
}: Props) {
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setText(scope.map((s) => s.text).join("\n"));
  }, [open, scope]);

  async function submit() {
    setSaving(true);
    try {
      await onSave(parseScope(text, scope));
      onOpenChange(false);
    } catch {
      toast.error("저장에 실패했어요");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>직접 입력</DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-2">
          <SubjectDot color={subjectColor} />
          <span className="text-sm font-semibold">{subjectName}</span>
          <span className="text-xs text-muted-foreground">
            {period ? `${period}교시 · ` : ""}
            {formatShortDate(date)}
          </span>
        </div>

        <div>
          <p className="mb-2 text-xs text-muted-foreground">
            한 줄에 하나씩 적으면 각각 체크할 수 있어요
          </p>
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={"이차함수 그래프\n교과서 p.80~110\n삼각비 p.111~135"}
            className="min-h-[150px]"
          />
          <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {text.split("\n").map((l) => l.trim()).filter(Boolean).length}개 항목
            </span>
            <span>이미 체크한 항목은 그대로 유지돼요</span>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            취소
          </Button>
          <Button type="button" onClick={submit} disabled={saving}>
            저장
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
