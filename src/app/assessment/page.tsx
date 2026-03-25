"use client"

import { Badge } from "@/components/ui/badge"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { MODE } from "@/lib/constants"
import RegularAssessmentTab from "./components/RegularAssessmentTab"
import PeriodicSubjectTab from "./components/PeriodicSubjectTab"

export default function AssessmentPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Đánh giá học sinh</h2>
        <p className="text-muted-foreground">Tạo nhận xét tự động dựa trên mức đánh giá cho từng học sinh</p>
      </div>

      <Tabs defaultValue={MODE.REGULAR}>
        <TabsList>
          <TabsTrigger value={MODE.REGULAR}>Đánh giá thường xuyên</TabsTrigger>
          <TabsTrigger value={MODE.PERIODIC_SUBJECT}>
            ĐG định kỳ - Môn học
          </TabsTrigger>
          <TabsTrigger value={MODE.PERIODIC_COMPETENCY} disabled>
            ĐG định kỳ - NL, PC
            <Badge variant="secondary" className="ml-1.5 text-[10px]">
              Sắp ra mắt
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value={MODE.REGULAR} className="mt-6">
          <RegularAssessmentTab />
        </TabsContent>

        <TabsContent value={MODE.PERIODIC_SUBJECT} className="mt-6">
          <PeriodicSubjectTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
