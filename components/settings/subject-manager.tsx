"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SubjectDot } from "@/components/cards/subject-dot";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SubjectFormDialog } from "@/components/forms/subject-form-dialog";
import { useSubjects } from "@/hooks/use-data";
import { addSubject, updateSubjects, deleteSubjects } from "@/lib/repositories";
import { ELECTIVE_SUBJECTS } from "@/lib/constants";
import type { Subject } from "@/types";
import type { SubjectInput } from "@/lib/schemas";

type Row = Subject & { id: string };

export function SubjectManager() {
  const { subjects, idsByName, loading } = useSubjects();
  const [addOpen, setAddOpen] = useState(false);
  const [editRow, setEditRow] = useState<Row | null>(null);
  const [deleteRow, setDeleteRow] = useState<Row | null>(null);

  const nextOrder = Math.max(-1, ...subjects.map((s) => s.order)) + 1;
  const suggestions = ELECTIVE_SUBJECTS.filter((e) => !idsByName.has(e.name));
  // 이름이 같은 과목이 겹쳐 등록돼 있으면 함께 고치고 함께 지운다.
  const idsOf = (s: Row) => idsByName.get(s.name) ?? [s.id];

  async function add(values: SubjectInput) {
    if (idsByName.has(values.name)) {
      toast.error("이미 있는 과목이에요");
      return;
    }
    await addSubject({ ...values, order: nextOrder });
    toast.success(`${values.name} 추가됐어요`);
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <p className="text-sm font-bold tracking-tight">과목</p>
        {loading ? (
          <Skeleton className="h-40 w-full" />
        ) : (
          <ul className="divide-y divide-border">
            {subjects.map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-1.5">
                <SubjectDot color={s.color} className="h-3 w-3" />
                <span className="flex-1 text-sm font-medium">{s.name}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 text-muted-foreground"
                  aria-label={`${s.name} 수정`}
                  onClick={() => setEditRow(s)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 text-muted-foreground"
                  aria-label={`${s.name} 삭제`}
                  onClick={() => setDeleteRow(s)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}

        {suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {suggestions.map((e) => (
              <button
                key={e.name}
                type="button"
                onClick={() => add(e).catch(() => toast.error("추가에 실패했어요"))}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-sm font-medium transition-colors hover:bg-muted"
              >
                <SubjectDot color={e.color} />
                {e.name}
                <Plus className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            ))}
          </div>
        )}

        <Button variant="outline" className="w-full" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" />
          과목 직접 추가
        </Button>
      </CardContent>

      <SubjectFormDialog open={addOpen} onOpenChange={setAddOpen} title="과목 추가" onSubmit={add} />

      <SubjectFormDialog
        open={Boolean(editRow)}
        onOpenChange={(v) => !v && setEditRow(null)}
        title="과목 수정"
        defaultValues={editRow ? { name: editRow.name, color: editRow.color } : undefined}
        onSubmit={async (values: SubjectInput) => {
          if (!editRow) return;
          await updateSubjects(idsOf(editRow), values);
          toast.success("수정됐어요");
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteRow)}
        onOpenChange={(v) => !v && setDeleteRow(null)}
        title="과목을 삭제할까요?"
        description={deleteRow ? `${deleteRow.name}. 이 과목으로 적은 공부는 지워지지 않아요.` : ""}
        onConfirm={async () => {
          if (!deleteRow) return;
          await deleteSubjects(idsOf(deleteRow));
          toast.success("삭제됐어요");
        }}
      />
    </Card>
  );
}
