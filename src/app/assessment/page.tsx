"use client"

import { useState, useCallback, useRef } from "react"
import { Upload, Download, RefreshCw, CheckCircle, AlertTriangle, FileSpreadsheet, Loader2, Filter } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu"
import { MODE, LEVEL, TIME_POINT, TIME_POINT_LABELS } from "@/lib/constants"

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

export default function AssessmentPage() {
  const [currentStep, setCurrentStep] = useState(1)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [sheets, setSheets] = useState<SheetInfo[]>([])
  const [levelMatrix, setLevelMatrix] = useState<Record<string, Record<string, string>>>({})
  const [uploading, setUploading] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [processProgress, setProcessProgress] = useState(0)
  const [result, setResult] = useState<ProcessingResult | null>(null)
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

      // Only hide subjects that actually exist in the uploaded file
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

    const res = await fetch(`/api/assessment/download?sessionId=${sessionId}`)
    if (!res.ok) return

    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "danh_gia_thuong_xuyen.xlsx"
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

  // Can proceed to step 2 only if file uploaded AND timePoint selected
  const canProceedToStep2 = sessionId !== null && timePoint !== ""

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Đánh giá học sinh</h2>
        <p className="text-muted-foreground">Tạo nhận xét tự động dựa trên mức đánh giá cho từng học sinh</p>
      </div>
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

      {/* Mode tabs */}
      <Tabs defaultValue={MODE.REGULAR}>
        <TabsList>
          <TabsTrigger value={MODE.REGULAR}>Đánh giá thường xuyên</TabsTrigger>
          <TabsTrigger value={MODE.PERIODIC_SUBJECT} disabled>
            ĐG định kỳ - Môn học
            <Badge variant="secondary" className="ml-1.5 text-[10px]">
              Sắp ra mắt
            </Badge>
          </TabsTrigger>
          <TabsTrigger value={MODE.PERIODIC_COMPETENCY} disabled>
            ĐG định kỳ - NL, PC
            <Badge variant="secondary" className="ml-1.5 text-[10px]">
              Sắp ra mắt
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value={MODE.REGULAR} className="mt-6">
          {/* Step 1: Upload + Time Point */}
          {currentStep === 1 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileSpreadsheet className="size-5" />
                  Tải lên file Excel
                </CardTitle>
                <CardDescription>
                  Chọn file đánh giá thường xuyên theo mẫu Thông tư 27 (định dạng .xlsx)
                </CardDescription>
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

                {/* Time Point selection - shown after successful upload */}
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
                        Đã tải lên thành công ({subjectSheets.length} môn học, {studentNames.length} học sinh)
                      </div>
                      <Button
                        onClick={() => setCurrentStep(2)}
                        disabled={!canProceedToStep2}
                      >
                        Tiếp tục
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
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
                                {sheet.name}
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
            <Card>
              <CardHeader>
                <CardTitle>Đang tạo nhận xét...</CardTitle>
                <CardDescription>
                  Hệ thống đang tra cứu và ghép nhận xét cho {totalAssigned} mục đánh giá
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
        </TabsContent>
      </Tabs>
    </div>
  )
}

function LevelToggle({ value, onChange }: { value: string; onChange: (level: string) => void }) {
  const levels = [
    { key: LEVEL.GOOD, label: "T", color: "bg-green-600" },
    { key: LEVEL.COMPLETED, label: "H", color: "bg-yellow-500" },
    { key: LEVEL.NOT_COMPLETED, label: "CĐ", color: "bg-red-500" },
  ]

  return (
    <div className="inline-flex gap-0.5 rounded-md border p-0.5">
      {levels.map((l) => (
        <button
          key={l.key}
          type="button"
          onClick={() => onChange(l.key)}
          className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors ${
            value === l.key ? `${l.color} text-white` : "text-muted-foreground hover:bg-muted"
          }`}
          title={l.key === LEVEL.GOOD ? "Tốt" : l.key === LEVEL.COMPLETED ? "Hoàn thành" : "Chưa đạt"}
        >
          {l.label}
        </button>
      ))}
    </div>
  )
}
