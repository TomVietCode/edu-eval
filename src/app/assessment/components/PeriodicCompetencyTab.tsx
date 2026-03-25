"use client"

import { useState, useCallback, useRef, useMemo } from "react"
import { Upload, Download, RefreshCw, CheckCircle, AlertTriangle, FileSpreadsheet, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import {
  MODE,
  LEVEL,
  TIME_POINT_LABELS,
  COMPETENCY_CRITERIA_LABELS,
  COMPETENCY_CRITERIA_GROUPS,
  CATEGORY,
} from "@/lib/constants"
import { LevelToggle } from "./LevelToggle"

interface SheetInfo {
  name: string
  isSubject: boolean
  studentCount: number
  studentNames: string[]
}

interface ProcessingResult {
  success: boolean
  commentsInjected: number
  warnings: string[]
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
  const [result, setResult] = useState<ProcessingResult | null>(null)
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

      const data: ProcessingResult = await res.json()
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
      {/* Step indicator */}
      <div className="flex items-center gap-20">
        {STEPS.map(({ label, step }) => (
          <div key={step} className="flex items-center gap-2">
            <div
              className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-medium ${
                step < currentStep
                  ? "bg-primary text-primary-foreground"
                  : step === currentStep
                  ? "bg-primary text-primary-foreground ring-2 ring-primary/30 ring-offset-2"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {step < currentStep ? <CheckCircle className="size-4" /> : step}
            </div>
            <span
              className={`text-sm hidden sm:inline whitespace-nowrap ${
                step === currentStep ? "font-medium" : "text-muted-foreground"
              }`}
            >
              {label}
            </span>
          </div>
        ))}
      </div>

      {/* Step 1: Upload + Time Point */}
      {currentStep === 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="size-5" />
              Tải lên file Excel
            </CardTitle>
            <CardDescription>Chọn file đánh giá định kỳ năng lực, phẩm chất (định dạng .xlsx)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center gap-4 rounded-lg border-2 border-dashed border-muted-foreground/25 bg-muted/50 p-12 transition-colors hover:border-primary/50 hover:bg-muted"
            >
              {uploading ? (
                <Loader2 className="size-10 animate-spin text-primary" />
              ) : (
                <Upload className="size-10 text-muted-foreground" />
              )}
              <div className="text-center">
                <p className="text-sm font-medium">
                  {uploading ? "Đang xử lý file..." : "Kéo thả file Excel vào đây hoặc nhấn để chọn file"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Chỉ hỗ trợ file .xlsx</p>
              </div>
            </div>
            <input ref={fileInputRef} type="file" accept=".xlsx" className="hidden" onChange={handleFileInput} />
            {uploadError && (
              <div className="flex items-center gap-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                <AlertTriangle className="size-4 shrink-0" />
                {uploadError}
              </div>
            )}

            {sessionId && (
              <>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-sm font-medium">
                    Kỳ đánh giá <span className="text-destructive">*</span>
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Chọn thời điểm đánh giá để hệ thống tra cứu nhận xét phù hợp
                  </p>
                  <Select value={timePoint} onValueChange={setTimePoint}>
                    <SelectTrigger className="w-full sm:w-[280px]">
                      <SelectValue placeholder="Chọn kỳ đánh giá..." />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(TIME_POINT_LABELS).map(([key, label]) => (
                        <SelectItem key={key} value={key}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-sm text-muted-foreground">
                    <CheckCircle className="mr-1.5 inline size-4 text-green-600" />
                    Đã tải lên thành công ({studentNames.length} học sinh)
                  </div>
                  <Button onClick={() => setCurrentStep(2)} disabled={!canProceedToStep2}>
                    Tiếp tục
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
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
                              className={`min-w-[90px] border-l px-1.5 py-1.5 text-center text-xs font-medium leading-tight ${group.color}`}
                              title={COMPETENCY_CRITERIA_LABELS[offset]}
                            >
                              {COMPETENCY_CRITERIA_LABELS[offset]}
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
        <Card>
          <CardHeader>
            <CardTitle>Đang tạo nhận xét...</CardTitle>
            <CardDescription>
              Hệ thống đang tính toán mức đánh giá tổng hợp và tra cứu nhận xét cho {studentCount} học sinh
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress value={processProgress} className="h-3" />
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Đang xử lý... {processProgress}%
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 4: Results & Download */}
      {currentStep === 4 && result && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {result.success ? (
                  <>
                    <CheckCircle className="size-5 text-green-600" />
                    Hoàn tất
                  </>
                ) : (
                  <>
                    <AlertTriangle className="size-5 text-orange-500" />
                    Có vấn đề
                  </>
                )}
              </CardTitle>
              <CardDescription>Đã tạo {result.commentsInjected} nhận xét thành công</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {result.warnings.length > 0 && (
                <div className="rounded-md bg-orange-50 p-4 dark:bg-orange-950/20">
                  <p className="mb-2 text-sm font-medium text-orange-800 dark:text-orange-200">Cảnh báo:</p>
                  <ul className="space-y-1 text-sm text-orange-700 dark:text-orange-300">
                    {result.warnings.map((w, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <AlertTriangle className="mt-0.5 size-3 shrink-0" />
                        {w}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <Button onClick={handleDownload} className="gap-2">
                  <Download className="size-4" />
                  Tải xuống file
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setCurrentStep(3)
                    setResult(null)
                    setProcessProgress(0)
                    handleProcess()
                  }}
                  className="gap-2"
                >
                  <RefreshCw className="size-4" />
                  Tạo lại
                </Button>
                <Button variant="ghost" onClick={handleReset} className="gap-2">
                  Bắt đầu lại
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
