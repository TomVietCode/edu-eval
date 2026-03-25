"use client"

import type React from "react"
import { AlertTriangle, CheckCircle, Download, FileSpreadsheet, Loader2, RefreshCw, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { TIME_POINT_LABELS } from "@/lib/constants"

export interface AssessmentStep {
  label: string
  step: number
}

export interface AssessmentProcessingResult {
  success: boolean
  commentsInjected: number
  warnings: string[]
}

interface StepIndicatorProps {
  steps: AssessmentStep[]
  currentStep: number
}

export function AssessmentStepIndicator({ steps, currentStep }: StepIndicatorProps) {
  return (
    <div className="flex items-center gap-20">
      {steps.map(({ label, step }) => (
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
            className={`hidden whitespace-nowrap text-sm sm:inline ${
              step === currentStep ? "font-medium" : "text-muted-foreground"
            }`}
          >
            {label}
          </span>
        </div>
      ))}
    </div>
  )
}

interface UploadAndTimePointStepProps {
  uploadDescription: string
  uploading: boolean
  uploadError: string | null
  fileInputRef: React.RefObject<HTMLInputElement | null>
  onDrop: (e: React.DragEvent<HTMLDivElement>) => void
  onFileInput: (e: React.ChangeEvent<HTMLInputElement>) => void
  showContinueSection: boolean
  timePoint: string
  onTimePointChange: (value: string) => void
  continueDisabled: boolean
  onContinue: () => void
  successMessage: string
}

export function UploadAndTimePointStep({
  uploadDescription,
  uploading,
  uploadError,
  fileInputRef,
  onDrop,
  onFileInput,
  showContinueSection,
  timePoint,
  onTimePointChange,
  continueDisabled,
  onContinue,
  successMessage,
}: UploadAndTimePointStepProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileSpreadsheet className="size-5" />
          Tải lên file Excel
        </CardTitle>
        <CardDescription>{uploadDescription}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div
          onDrop={onDrop}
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
        <input ref={fileInputRef} type="file" accept=".xlsx" className="hidden" onChange={onFileInput} />
        {uploadError && (
          <div className="flex items-center gap-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            <AlertTriangle className="size-4 shrink-0" />
            {uploadError}
          </div>
        )}

        {showContinueSection && (
          <>
            <Separator />
            <div className="space-y-2">
              <Label className="text-sm font-medium">
                Kỳ đánh giá <span className="text-destructive">*</span>
              </Label>
              <p className="text-xs text-muted-foreground">
                Chọn thời điểm đánh giá để hệ thống tra cứu nhận xét phù hợp
              </p>
              <Select value={timePoint} onValueChange={onTimePointChange}>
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
                {successMessage}
              </div>
              <Button onClick={onContinue} disabled={continueDisabled}>
                Tiếp tục
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

interface ProcessingStepCardProps {
  progress: number
  description: string
}

export function ProcessingStepCard({ progress, description }: ProcessingStepCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Đang tạo nhận xét...</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Progress value={progress} className="h-3" />
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Đang xử lý... {progress}%
        </div>
      </CardContent>
    </Card>
  )
}

interface ResultStepCardProps {
  result: AssessmentProcessingResult
  onDownload: () => void
  onRetry: () => void
  onReset: () => void
}

export function ResultStepCard({ result, onDownload, onRetry, onReset }: ResultStepCardProps) {
  return (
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
                {result.warnings.map((warning, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 size-3 shrink-0" />
                    {warning}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <Button onClick={onDownload} className="gap-2">
              <Download className="size-4" />
              Tải xuống file
            </Button>
            <Button variant="outline" onClick={onRetry} className="gap-2">
              <RefreshCw className="size-4" />
              Tạo lại
            </Button>
            <Button variant="ghost" onClick={onReset} className="gap-2">
              Bắt đầu lại
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
