"use client"

import { useState, useCallback, useRef, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  MODE,
  LEVEL,
  TIME_POINT_LABELS,
  COMPETENCY_CRITERIA_LABELS,
  COMPETENCY_CRITERIA_GROUPS,
  CATEGORY,
} from "@/lib/constants"
import { LevelToggle } from "./LevelToggle"
import {
  AssessmentStepIndicator,
  ProcessingStepCard,
  ResultStepCard,
  UploadAndTimePointStep,
  type AssessmentProcessingResult,
} from "./AssessmentWorkflowShared"

interface SheetInfo {
  name: string
  isSubject: boolean
  studentCount: number
  studentNames: string[]
}

const STEPS = [
  { label: "Tải lên", step: 1 },
  { label: "Chọn mức đánh giá", step: 2 },
  { label: "Tạo nhận xét", step: 3 },
  { label: "Tải xuống", step: 4 },
]

/** Group header info for the criteria table */
const CRITERIA_GROUP_HEADERS = [
  {
    category: CATEGORY.GENERAL_COMPETENCY,
    label: "Năng lực chung",
    offsets: COMPETENCY_CRITERIA_GROUPS[CATEGORY.GENERAL_COMPETENCY],
    color: "bg-blue-50 text-blue-700",
  },
  {
    category: CATEGORY.SPECIFIC_COMPETENCY,
    label: "Năng lực đặc thù",
    offsets: COMPETENCY_CRITERIA_GROUPS[CATEGORY.SPECIFIC_COMPETENCY],
    color: "bg-amber-50 text-amber-700",
  },
  {
    category: CATEGORY.MAIN_QUALITIES,
    label: "Phẩm chất chủ yếu",
    offsets: COMPETENCY_CRITERIA_GROUPS[CATEGORY.MAIN_QUALITIES],
    color: "bg-emerald-50 text-emerald-700",
  },
]

/** All criteria offsets in display order */
const ALL_CRITERIA_OFFSETS = Object.values(COMPETENCY_CRITERIA_GROUPS).flat()

export default function PeriodicCompetencyTab() {
  const [currentStep, setCurrentStep] = useState(1)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [sheets, setSheets] = useState<SheetInfo[]>([])
  // levelMatrix: sheetName → rowIdx → criteriaOffset → level
  const [levelMatrix, setLevelMatrix] = useState<Record<string, Record<string, Record<string, string>>>>({})
  const [uploading, setUploading] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [processProgress, setProcessProgress] = useState(0)
  const [result, setResult] = useState<AssessmentProcessingResult | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [timePoint, setTimePoint] = useState<string>("")
  const fileInputRef = useRef<HTMLInputElement>(null)

  const subjectSheets = useMemo(() => sheets.filter((s) => s.isSubject), [sheets])
  // Use first subject sheet for student names / count
  const studentNames = subjectSheets[0]?.studentNames ?? []
  const studentCount = subjectSheets[0]?.studentCount ?? 0
  // For competency assessment, we use the first sheet's name as the single "sheet"
  const mainSheetName = subjectSheets[0]?.name ?? ""

  const handleFileUpload = useCallback(async (file: File) => {
    if (!file.name.endsWith(".xlsx")) {
      setUploadError("Chỉ hỗ trợ file định dạng .xlsx")
      return
    }

    setUploading(true)
    setUploadError(null)

    try {
      const formData = new FormData()
      formData.append("file", file)
      formData.append("mode", MODE.PERIODIC_COMPETENCY)

      const res = await fetch("/api/assessment/upload", {
        method: "POST",
        body: formData,
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Upload failed")
      }

      const data = await res.json()
      setSessionId(data.sessionId)
      setSheets(data.sheets)

      // Initialize empty level matrix with the first subject sheet
      const firstSubject = (data.sheets as SheetInfo[]).find((s) => s.isSubject)
      if (firstSubject) {
        setLevelMatrix({ [firstSubject.name]: {} })
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Không thể tải lên file")
    } finally {
      setUploading(false)
    }
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      const file = e.dataTransfer.files[0]
      if (file) handleFileUpload(file)
    },
    [handleFileUpload]
  )

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) handleFileUpload(file)
    },
    [handleFileUpload]
  )

  const setLevel = useCallback((rowIdx: number, criteriaOffset: number, level: string) => {
    setLevelMatrix((prev) => {
      const sheetName = Object.keys(prev)[0]
      if (!sheetName) return prev

      const sheetData = { ...prev[sheetName] }
      const rowData = { ...(sheetData[String(rowIdx)] ?? {}) }

      if (rowData[String(criteriaOffset)] === level) {
        delete rowData[String(criteriaOffset)]
      } else {
        rowData[String(criteriaOffset)] = level
      }

      // Clean up empty rows
      if (Object.keys(rowData).length === 0) {
        delete sheetData[String(rowIdx)]
      } else {
        sheetData[String(rowIdx)] = rowData
      }

      return { ...prev, [sheetName]: sheetData }
    })
  }, [])

  const bulkSetAll = useCallback(
    (level: string) => {
      setLevelMatrix((prev) => {
        const sheetName = Object.keys(prev)[0]
        if (!sheetName) return prev

        const sheetData: Record<string, Record<string, string>> = {}
        for (let rowIdx = 0; rowIdx < studentCount; rowIdx++) {
          const rowData: Record<string, string> = {}
          for (const offset of ALL_CRITERIA_OFFSETS) {
            rowData[String(offset)] = level
          }
          sheetData[String(rowIdx)] = rowData
        }
        return { ...prev, [sheetName]: sheetData }
      })
    },
    [studentCount]
  )

  const bulkClearAll = useCallback(() => {
    setLevelMatrix((prev) => {
      const next = { ...prev }
      for (const key of Object.keys(next)) {
        next[key] = {}
      }
      return next
    })
  }, [])

  const bulkSetColumn = useCallback((criteriaOffset: number, level: string) => {
    setLevelMatrix((prev) => {
      const sheetName = Object.keys(prev)[0]
      if (!sheetName) return prev

      const sheetData = { ...(prev[sheetName] ?? {}) }

      for (let rowIdx = 0; rowIdx < studentCount; rowIdx++) {
        const rowKey = String(rowIdx)
        const rowData = { ...(sheetData[rowKey] ?? {}) }
        rowData[String(criteriaOffset)] = level
        sheetData[rowKey] = rowData
      }

      return { ...prev, [sheetName]: sheetData }
    })
  }, [studentCount])

  const bulkClearColumn = useCallback((criteriaOffset: number) => {
    setLevelMatrix((prev) => {
      const sheetName = Object.keys(prev)[0]
      if (!sheetName) return prev

      const sheetData = { ...(prev[sheetName] ?? {}) }

      for (const rowKey of Object.keys(sheetData)) {
        const rowData = { ...(sheetData[rowKey] ?? {}) }
        delete rowData[String(criteriaOffset)]

        if (Object.keys(rowData).length === 0) {
          delete sheetData[rowKey]
        } else {
          sheetData[rowKey] = rowData
        }
      }

      return { ...prev, [sheetName]: sheetData }
    })
  }, [])

  const handleProcess = useCallback(async () => {
    if (!sessionId || !timePoint) return

    setProcessing(true)
    setProcessProgress(10)
    setResult(null)

    try {
      const interval = setInterval(() => {
        setProcessProgress((prev) => Math.min(prev + 15, 85))
      }, 400)

      const res = await fetch("/api/assessment/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          timePoint,
          levelMatrix,
          mode: MODE.PERIODIC_COMPETENCY,
        }),
      })

      clearInterval(interval)
      setProcessProgress(100)

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Processing failed")
      }

      const data: AssessmentProcessingResult = await res.json()
      setResult(data)
      setCurrentStep(4)
    } catch (err) {
      setResult({
        success: false,
        commentsInjected: 0,
        warnings: [err instanceof Error ? err.message : "Có lỗi xảy ra khi xử lý"],
      })
    } finally {
      setProcessing(false)
    }
  }, [sessionId, timePoint, levelMatrix])

  const handleDownload = useCallback(async () => {
    if (!sessionId) return

    const res = await fetch(`/api/assessment/download?sessionId=${sessionId}&mode=${MODE.PERIODIC_COMPETENCY}`)
    if (!res.ok) return

    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "danh_gia_dinh_ky_nlpc.xlsx"
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [sessionId])

  const handleReset = useCallback(() => {
    setCurrentStep(1)
    setSessionId(null)
    setSheets([])
    setLevelMatrix({})
    setResult(null)
    setProcessProgress(0)
    setUploadError(null)
    setTimePoint("")
    if (fileInputRef.current) fileInputRef.current.value = ""
  }, [])

  const totalAssigned = Object.values(levelMatrix).reduce(
    (sum, rows) => sum + Object.values(rows).reduce((rSum, r) => rSum + Object.values(r).filter((v) => v).length, 0),
    0
  )

  const canProceedToStep2 = sessionId !== null && timePoint !== ""

  return (
    <div className="space-y-6">
      <AssessmentStepIndicator steps={STEPS} currentStep={currentStep} />

      {/* Step 1: Upload + Time Point */}
      {currentStep === 1 && (
        <UploadAndTimePointStep
          uploadDescription="Chọn file đánh giá định kỳ năng lực, phẩm chất (định dạng .xlsx)"
          uploading={uploading}
          uploadError={uploadError}
          fileInputRef={fileInputRef}
          onDrop={handleDrop}
          onFileInput={handleFileInput}
          showContinueSection={Boolean(sessionId)}
          timePoint={timePoint}
          onTimePointChange={setTimePoint}
          continueDisabled={!canProceedToStep2}
          onContinue={() => setCurrentStep(2)}
          successMessage={`Đã tải lên thành công (${studentNames.length} học sinh)`}
        />
      )}

      {/* Step 2: Competency Level Matrix */}
      {currentStep >= 2 && (
        <>
          {currentStep === 2 && (
            <Card>
              <CardHeader>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle>Bảng mức đánh giá năng lực, phẩm chất</CardTitle>
                    <CardDescription className="mt-1">
                      Chọn mức đánh giá cho từng tiêu chí của mỗi học sinh ({totalAssigned} đã chọn)
                      <Badge variant="outline" className="ml-2">
                        {TIME_POINT_LABELS[timePoint] ?? timePoint}
                      </Badge>
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={() => bulkSetAll(LEVEL.GOOD)}>
                      Đặt tất cả: T
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => bulkSetAll(LEVEL.COMPLETED)}>
                      Đặt tất cả: Đ
                    </Button>
                    <Button variant="outline" size="sm" onClick={bulkClearAll}>
                      Xóa tất cả
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="max-h-[500px] overflow-auto rounded-md border">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 z-30">
                      {/* Group header row */}
                      <tr className="bg-muted">
                        <th className="sticky left-0 z-20 w-12 min-w-[48px] bg-muted px-3 py-1.5" rowSpan={2}>
                          STT
                        </th>
                        <th
                          className="sticky left-[48px] z-20 min-w-[160px] bg-muted px-3 py-1.5 text-left font-medium shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]"
                          rowSpan={2}
                        >
                          Họ và tên
                        </th>
                        {CRITERIA_GROUP_HEADERS.map((group) => (
                          <th
                            key={group.category}
                            colSpan={group.offsets.length}
                            className={`border-b border-l border-r px-2 py-3 text-center text-xs font-semibold ${group.color}`}
                          >
                            {group.label}
                          </th>
                        ))}
                      </tr>
                      {/* Individual criteria header row — same tint as group row */}
                      <tr className="border-b">
                        {CRITERIA_GROUP_HEADERS.flatMap((group) =>
                          group.offsets.map((offset) => (
                            <th
                              key={offset}
                              className={`min-w-[90px] border-l px-1 py-1 text-center text-xs font-medium leading-tight ${group.color}`}
                            >
                              <div title={COMPETENCY_CRITERIA_LABELS[offset]}>{COMPETENCY_CRITERIA_LABELS[offset]}</div>
                              <div className="mt-1 flex items-center justify-center gap-1">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="h-5 px-1.5 text-[10px]"
                                  onClick={() => bulkSetColumn(offset, LEVEL.GOOD)}
                                  title="Đặt cả cột: T"
                                >
                                  T
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="h-5 px-1.5 text-[10px]"
                                  onClick={() => bulkSetColumn(offset, LEVEL.COMPLETED)}
                                  title="Đặt cả cột: Đ"
                                >
                                  Đ
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="h-5 px-1.5 text-[10px]"
                                  onClick={() => bulkSetColumn(offset, LEVEL.NOT_COMPLETED)}
                                  title="Đặt cả cột: C"
                                >
                                  C
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-5 px-1 text-[10px] text-destructive"
                                  onClick={() => bulkClearColumn(offset)}
                                  title="Xóa cả cột"
                                >
                                  X
                                </Button>
                              </div>
                            </th>
                          ))
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from({ length: studentCount }).map((_, rowIdx) => (
                        <tr key={rowIdx} className="border-b last:border-b-0 hover:bg-muted/30">
                          <td className="sticky left-0 z-20 w-12 min-w-[48px] bg-background px-3 py-1.5 font-medium tabular-nums">
                            {rowIdx + 1}
                          </td>
                          <td className="sticky left-[48px] z-20 min-w-[160px] max-w-[200px] truncate bg-background px-3 py-1.5 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                            {studentNames[rowIdx] ?? ""}
                          </td>
                          {CRITERIA_GROUP_HEADERS.flatMap((group) =>
                            group.offsets.map((offset) => (
                              <td key={offset} className="border-l px-1 py-1.5 text-center">
                                <LevelToggle
                                  value={levelMatrix[mainSheetName]?.[String(rowIdx)]?.[String(offset)] || ""}
                                  onChange={(level) => setLevel(rowIdx, offset, level)}
                                />
                              </td>
                            ))
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-6 flex items-center justify-between">
                  <Button variant="outline" onClick={handleReset}>
                    Bắt đầu lại
                  </Button>
                  <Button
                    onClick={() => {
                      setCurrentStep(3)
                      handleProcess()
                    }}
                    disabled={totalAssigned === 0}
                  >
                    Tạo nhận xét
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Step 3: Processing */}
      {currentStep === 3 && (
        <ProcessingStepCard
          progress={processProgress}
          description={`Hệ thống đang tính toán mức đánh giá tổng hợp và tra cứu nhận xét cho ${studentCount} học sinh`}
        />
      )}

      {/* Step 4: Results & Download */}
      {currentStep === 4 && result && (
        <ResultStepCard
          result={result}
          onDownload={handleDownload}
          onRetry={() => {
            setCurrentStep(3)
            setResult(null)
            setProcessProgress(0)
            handleProcess()
          }}
          onReset={handleReset}
        />
      )}
    </div>
  )
}
