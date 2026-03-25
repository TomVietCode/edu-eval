"use client"

import { useState, useCallback, useRef } from "react"
import { Filter } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu"
import { MODE, LEVEL, TIME_POINT_LABELS } from "@/lib/constants"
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

const DEFAULT_HIDDEN_SUBJECTS = [
  "Nghệ thuật (Âm nhạc)",
  "Nghệ thuật (Mĩ thuật)",
  "Giáo dục thể chất",
]

const STEPS = [
  { label: "Tải lên", step: 1 },
  { label: "Chọn mức đánh giá", step: 2 },
  { label: "Tạo nhận xét", step: 3 },
  { label: "Tải xuống", step: 4 },
]

export default function PeriodicSubjectTab() {
  const [currentStep, setCurrentStep] = useState(1)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [sheets, setSheets] = useState<SheetInfo[]>([])
  const [levelMatrix, setLevelMatrix] = useState<Record<string, Record<string, string>>>({})
  const [uploading, setUploading] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [processProgress, setProcessProgress] = useState(0)
  const [result, setResult] = useState<AssessmentProcessingResult | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [hiddenSubjects, setHiddenSubjects] = useState<Set<string>>(new Set(DEFAULT_HIDDEN_SUBJECTS))
  const [timePoint, setTimePoint] = useState<string>("")
  const fileInputRef = useRef<HTMLInputElement>(null)

  const subjectSheets = sheets.filter((s) => s.isSubject)
  const visibleSubjects = subjectSheets.filter((s) => !hiddenSubjects.has(s.name))
  const studentNames = subjectSheets[0]?.studentNames ?? []

  const toggleSubjectVisibility = useCallback((name: string) => {
    setHiddenSubjects((prev) => {
      const next = new Set(prev)
      if (next.has(name)) {
        next.delete(name)
      } else {
        next.add(name)
      }
      return next
    })
  }, [])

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
      formData.append("mode", MODE.PERIODIC_SUBJECT)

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

      const matrix: Record<string, Record<string, string>> = {}
      for (const sheet of data.sheets as SheetInfo[]) {
        if (sheet.isSubject) {
          matrix[sheet.name] = {}
        }
      }
      setLevelMatrix(matrix)

      const existingHidden = DEFAULT_HIDDEN_SUBJECTS.filter((name) =>
        (data.sheets as SheetInfo[]).some((s) => s.isSubject && s.name === name)
      )
      setHiddenSubjects(new Set(existingHidden))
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
    [handleFileUpload],
  )

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) handleFileUpload(file)
    },
    [handleFileUpload],
  )

  const setLevel = useCallback((sheetName: string, rowIdx: number, level: string) => {
    setLevelMatrix((prev) => {
      const sheetData = { ...prev[sheetName] }
      if (sheetData[String(rowIdx)] === level) {
        delete sheetData[String(rowIdx)]
      } else {
        sheetData[String(rowIdx)] = level
      }
      return { ...prev, [sheetName]: sheetData }
    })
  }, [])

  const bulkSetAll = useCallback(
    (level: string) => {
      setLevelMatrix((prev) => {
        const next = { ...prev }
        for (const sheet of subjectSheets) {
          const sheetData: Record<string, string> = {}
          for (let i = 0; i < sheet.studentCount; i++) {
            sheetData[String(i)] = level
          }
          next[sheet.name] = sheetData
        }
        return next
      })
    },
    [subjectSheets],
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

  const bulkSetSubjectColumn = useCallback((sheetName: string, level: string) => {
    setLevelMatrix((prev) => {
      const next = { ...prev }
      const sheet = subjectSheets.find((s) => s.name === sheetName)
      if (!sheet) return prev

      const sheetData: Record<string, string> = {}
      for (let rowIdx = 0; rowIdx < sheet.studentCount; rowIdx++) {
        sheetData[String(rowIdx)] = level
      }

      next[sheetName] = sheetData
      return next
    })
  }, [subjectSheets])

  const bulkClearSubjectColumn = useCallback((sheetName: string) => {
    setLevelMatrix((prev) => ({ ...prev, [sheetName]: {} }))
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
          mode: MODE.PERIODIC_SUBJECT,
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

    const res = await fetch(`/api/assessment/download?sessionId=${sessionId}&mode=${MODE.PERIODIC_SUBJECT}`)
    if (!res.ok) return

    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "danh_gia_dinh_ky_mon_hoc.xlsx"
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
    setHiddenSubjects(new Set(DEFAULT_HIDDEN_SUBJECTS))
    if (fileInputRef.current) fileInputRef.current.value = ""
  }, [])

  const totalAssigned = Object.values(levelMatrix).reduce(
    (sum, rows) => sum + Object.values(rows).filter((v) => v).length,
    0,
  )

  const canProceedToStep2 = sessionId !== null && timePoint !== ""

  return (
    <div className="space-y-6">
      <AssessmentStepIndicator steps={STEPS} currentStep={currentStep} />

      {/* Step 1: Upload + Time Point */}
      {currentStep === 1 && (
        <UploadAndTimePointStep
          uploadDescription="Chọn file đánh giá định kỳ theo môn học theo mẫu TT27 (định dạng .xlsx)"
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
          successMessage={`Đã tải lên thành công (${subjectSheets.length} môn học, ${studentNames.length} học sinh)`}
        />
      )}

      {/* Step 2: Level Matrix */}
      {currentStep >= 2 && (
        <>
          {currentStep === 2 && (
            <Card>
              <CardHeader>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle>Bảng mức đánh giá</CardTitle>
                    <CardDescription className="mt-1">
                      Chọn mức đánh giá cho từng học sinh ở mỗi môn học ({totalAssigned} đã chọn)
                      <Badge variant="outline" className="ml-2">
                        {TIME_POINT_LABELS[timePoint] ?? timePoint}
                      </Badge>
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={() => bulkSetAll(LEVEL.GOOD)}>
                      Đặt tất cả: Tốt
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => bulkSetAll(LEVEL.COMPLETED)}>
                      Đặt tất cả: Đạt
                    </Button>
                    <Button variant="outline" size="sm" onClick={bulkClearAll}>
                      Xóa tất cả
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm">
                          <Filter className="mr-1 size-4" />
                          Lọc môn học
                          {hiddenSubjects.size > 0 && (
                            <Badge variant="secondary" className="ml-1.5 text-[10px]">
                              {subjectSheets.length - hiddenSubjects.size}/{subjectSheets.length}
                            </Badge>
                          )}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-64">
                        <DropdownMenuLabel>Hiện/ẩn môn học</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {subjectSheets.map((sheet) => (
                          <DropdownMenuCheckboxItem
                            key={sheet.name}
                            checked={!hiddenSubjects.has(sheet.name)}
                            onCheckedChange={() => toggleSubjectVisibility(sheet.name)}
                          >
                            {sheet.name}
                          </DropdownMenuCheckboxItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="max-h-[500px] overflow-auto rounded-md border">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 z-30">
                      <tr className="border-b bg-muted">
                        <th className="sticky left-0 z-20 w-12 min-w-[48px] bg-muted/50 px-3 py-2 text-left font-medium">
                          STT
                        </th>
                        <th className="sticky left-[48px] z-20 min-w-[160px] bg-muted/50 px-3 py-2 text-left font-medium shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                          Họ và tên
                        </th>
                        {visibleSubjects.map((sheet) => (
                          <th key={sheet.name} className="min-w-[140px] px-3 py-2 text-center font-medium">
                            <div>{sheet.name}</div>
                            <div className="mt-1 flex items-center justify-center gap-1">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-5 px-1.5 text-[10px]"
                                onClick={() => bulkSetSubjectColumn(sheet.name, LEVEL.GOOD)}
                                title="Đặt cột môn: T"
                              >
                                T
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-5 px-1.5 text-[10px]"
                                onClick={() => bulkSetSubjectColumn(sheet.name, LEVEL.COMPLETED)}
                                title="Đặt cột môn: H"
                              >
                                H
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-5 px-1.5 text-[10px]"
                                onClick={() => bulkSetSubjectColumn(sheet.name, LEVEL.NOT_COMPLETED)}
                                title="Đặt cột môn: C"
                              >
                                C
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-5 px-1 text-[10px] text-destructive"
                                onClick={() => bulkClearSubjectColumn(sheet.name)}
                                title="Xóa cột môn"
                              >
                                X
                              </Button>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from({
                        length: Math.max(...subjectSheets.map((s) => s.studentCount), 0),
                      }).map((_, rowIdx) => (
                        <tr key={rowIdx} className="border-b last:border-b-0 hover:bg-muted/30">
                          <td className="sticky left-0 z-20 w-12 min-w-[48px] bg-background px-3 py-1.5 font-medium tabular-nums">
                            {rowIdx + 1}
                          </td>
                          <td className="sticky left-[48px] z-20 min-w-[160px] max-w-[200px] truncate bg-background px-3 py-1.5 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                            {studentNames[rowIdx] ?? ""}
                          </td>
                          {visibleSubjects.map((sheet) => (
                            <td key={sheet.name} className="px-2 py-1.5 text-center">
                              {rowIdx < sheet.studentCount ? (
                                <LevelToggle
                                  value={levelMatrix[sheet.name]?.[String(rowIdx)] || ""}
                                  onChange={(level) => setLevel(sheet.name, rowIdx, level)}
                                />
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </td>
                          ))}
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
          description={`Hệ thống đang tra cứu và ghép nhận xét cho ${totalAssigned} mục đánh giá`}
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
