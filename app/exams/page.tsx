import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ExamsList } from "@/components/exams/exams-list";
import { AssessmentsList } from "@/components/exams/assessments-list";

export default function ExamsPage() {
  return (
    <Tabs defaultValue="exams" className="space-y-4">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="exams">시험</TabsTrigger>
        <TabsTrigger value="assessments">수행평가</TabsTrigger>
      </TabsList>
      <TabsContent value="exams" className="mt-0">
        <ExamsList />
      </TabsContent>
      <TabsContent value="assessments" className="mt-0">
        <AssessmentsList />
      </TabsContent>
    </Tabs>
  );
}
