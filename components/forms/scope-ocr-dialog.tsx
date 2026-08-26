"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Camera, Images, Trash2, Plus, RotateCcw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { SubjectDot } from "@/components/cards/subject-dot";
import { recognizeScope } from "@/lib/ocr";
import { scopeFromLines } from "@/lib/exam";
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
  onManualEntry: () => void;
}

type Step = "capture" | "processing" | "review";

/**
 * 시험 범위를 사진으로 찍어 Tesseract.js(kor+eng)로 자동 인식.
 * public/vocabulary.html의 OCR 파이프라인과 같은 방식(기기에서 바로 인식, 서버 없음).
 */
export function ScopeOcrDialog({
  open,
  onOpenChange,
  subjectName,
  subjectColor,
  date,
  period,
  scope,
  onSave,
  onManualEntry,
}: Props) {
  const [step, setStep] = useState<Step>("capture");
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [lines, setLines] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  function reset() {
    setStep("capture");
    setProgress(0);
    setMessage("");
    setLines([]);
  }

  function handleOpenChange(v: boolean) {
    if (!v) reset();
    onOpenChange(v);
  }

  async function handleFile(file?: File | null) {
    if (!file) return;
    setStep("processing");
    setProgress(0);
    setMessage("사진 정리하는 중…");
    const result = await recognizeScope(file, (pct, msg) => {
      setProgress(pct);
      setMessage(msg);
    });
    setPreviewUrl(result.previewUrl);
    if (result.lines.length === 0) {
      toast.error("범위를 읽지 못했어요. 다시 찍거나 직접 입력해 주세요");
      setStep("capture");
      return;
    }
    setLines(result.lines);
    setStep("review");
  }

  function updateLine(i: number, text: string) {
    setLines((prev) => prev.map((l, idx) => (idx === i ? text : l)));
  }
  function removeLine(i: number) {
    setLines((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function submit() {
    setSaving(true);
    try {
      await onSave(scopeFromLines(lines, scope, "ocr"));
      handleOpenChange(false);
    } catch {
      toast.error("저장에 실패했어요");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{step === "review" ? "인식 결과 확인" : "범위 촬영"}</DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-2">
          <SubjectDot color={subjectColor} />
          <span className="text-sm font-semibold">{subjectName}</span>
          <span className="text-xs text-muted-foreground">
            {period ? `${period}교시 · ` : ""}
            {formatShortDate(date)}
          </span>
        </div>

        {step === "capture" && (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              시험 범위가 적힌 안내문이나 칠판 사진을 올리면 항목을 자동으로 인식해요
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Button type="button" variant="outline" className="h-20 flex-col gap-1.5" onClick={() => cameraRef.current?.click()}>
                <Camera className="h-5 w-5" />
                사진 찍기
              </Button>
              <Button type="button" variant="outline" className="h-20 flex-col gap-1.5" onClick={() => galleryRef.current?.click()}>
                <Images className="h-5 w-5" />
                갤러리
              </Button>
            </div>
            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            <input
              ref={galleryRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            <button
              type="button"
              className="w-full text-center text-xs font-medium text-muted-foreground underline-offset-2 hover:underline"
              onClick={onManualEntry}
            >
              사진 없이 직접 입력
            </button>
          </div>
        )}

        {step === "processing" && (
          <div className="space-y-3 py-4">
            {previewUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt="" className="max-h-40 w-full rounded-xl object-cover" />
            )}
            <Progress value={progress} />
            <p className="text-center text-xs text-muted-foreground">{message}</p>
          </div>
        )}

        {step === "review" && (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              한 줄 = 항목 하나예요. 잘못 읽은 부분은 고쳐 주세요
            </p>
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {lines.map((l, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input value={l} onChange={(e) => updateLine(i, e.target.value)} />
                  <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0" onClick={() => removeLine(i)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => setLines((p) => [...p, ""])}>
              <Plus className="h-4 w-4" />
              항목 추가
            </Button>
          </div>
        )}

        <DialogFooter>
          {step === "review" ? (
            <>
              <Button type="button" variant="outline" onClick={reset}>
                <RotateCcw className="h-4 w-4" />
                다시 찍기
              </Button>
              <Button type="button" onClick={submit} disabled={saving || lines.every((l) => !l.trim())}>
                저장
              </Button>
            </>
          ) : (
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              취소
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
