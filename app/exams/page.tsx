"use client";

import { useEffect, useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ExamsList } from "@/components/exams/exams-list";
import { AssessmentsList } from "@/components/exams/assessments-list";
import { GradesBoard } from "@/components/exams/grades-board";

export default function ExamsPage() {
  const [tab, setTab] = useState("exams");

  // 홈의 "목표"를 누르면 /exams/?tab=grades로 온다.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("tab");
    if (wanted) setTab(wanted);
  }, []);

  return (
    <Tabs value={tab} onValueChange={setTab} className="space-y-4">
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="exams">시험</TabsTrigger>
        <TabsTrigger value="assessments">수행평가</TabsTrigger>
        <TabsTrigger value="grades">성적과 목표</TabsTrigger>
      </TabsList>
      <TabsContent value="exams" className="mt-0">
        <ExamsList />
      </TabsContent>
      <TabsContent value="assessments" className="mt-0">
        <AssessmentsList />
      </TabsContent>
      <TabsContent value="grades" className="mt-0">
        <GradesBoard />
      </TabsContent>
    </Tabs>
  );
}
