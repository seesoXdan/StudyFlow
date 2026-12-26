import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { AcademySchedule } from "@/components/timetable/academy-schedule";
import { SchoolTimetable } from "@/components/timetable/school-timetable";

export default function TimetablePage() {
  return (
    <Tabs defaultValue="academy" className="space-y-4">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="academy">학원</TabsTrigger>
        <TabsTrigger value="school">학교</TabsTrigger>
      </TabsList>
      <TabsContent value="academy" className="mt-0">
        <AcademySchedule />
      </TabsContent>
      <TabsContent value="school" className="mt-0">
        <SchoolTimetable />
      </TabsContent>
    </Tabs>
  );
}
