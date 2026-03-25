import ExcelJS from "exceljs"
import {
  COMPETENCY_CATEGORY_TO_COMMENT_COLUMN,
  COMPETENCY_EXCEL_COLUMN_MAP,
  COMPETENCY_LEVEL_TO_EXCEL,
} from "./constants"

export interface SheetInfo {
  name: string
  isSubject: boolean
  studentCount: number
  studentNames: string[]
}

export interface PeriodicCompetencyRowAssignment {
  criteriaLevels: Record<string, string>
  categoryComments: Record<string, string>
}

const SKIP_SHEETS = ["Sổ tổng hợp các môn", "HuongDan"]
const DEFAULT_EXCEL_DATA_START_ROW = 3 // 1-indexed
const STUDENT_ID_COL = 2 // Column B (1-indexed)
const STUDENT_NAME_COL = 3 // Column C (1-indexed)

const CATEGORY_COL_MAP: Record<string, number> = {
  SUBJECT_ACTIVITY: 7, // Column G
  GENERAL_COMPETENCY: 9, // Column I
  SPECIFIC_COMPETENCY: 11, // Column K
  MAIN_QUALITIES: 13, // Column M
}

function normalizeCellValue(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return ""
  if (typeof value === "object") {
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText
        .map((part) => part.text ?? "")
        .join("")
        .trim()
    }
    if ("text" in value && typeof value.text === "string") {
      return value.text.trim()
    }
    if ("result" in value && value.result !== undefined && value.result !== null) {
      return String(value.result).trim()
    }
  }
  return String(value).trim()
}

function detectDataStartRow(worksheet: ExcelJS.Worksheet, defaultStartRow = DEFAULT_EXCEL_DATA_START_ROW): number {
  for (let rowIdx = defaultStartRow; rowIdx <= worksheet.rowCount; rowIdx++) {
    const row = worksheet.getRow(rowIdx)
    const hasId = normalizeCellValue(row.getCell(STUDENT_ID_COL).value).length > 0
    const hasName = normalizeCellValue(row.getCell(STUDENT_NAME_COL).value).length > 0
    if (hasId || hasName) {
      return rowIdx
    }
  }

  return defaultStartRow
}

/**
 * Parse an uploaded Excel file buffer.
 * Returns the workbook reference and metadata about each sheet.
 */
export async function parseExcelFile(
  buffer: Buffer,
  dataStartRowOverride?: number
): Promise<{
  workbook: ExcelJS.Workbook
  sheets: SheetInfo[]
}> {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(buffer as any)

  const sheets: SheetInfo[] = workbook.worksheets.map((worksheet) => {
    const name = worksheet.name
    const isSubject = !SKIP_SHEETS.includes(name)
    let studentCount = 0
    const studentNames: string[] = []

    if (isSubject) {
      const dataStartRow = detectDataStartRow(worksheet, dataStartRowOverride)
      for (let rowIdx = dataStartRow; rowIdx <= worksheet.rowCount; rowIdx++) {
        const row = worksheet.getRow(rowIdx)
        const hasId = normalizeCellValue(row.getCell(STUDENT_ID_COL).value).length > 0
        const nameValue = normalizeCellValue(row.getCell(STUDENT_NAME_COL).value)
        const hasName = nameValue.length > 0
        if (hasId || hasName) {
          studentNames.push(nameValue)
          studentCount++
        }
      }
    }

    return { name, isSubject, studentCount, studentNames }
  })

  return { workbook, sheets }
}

/**
 * Inject comments into the workbook and return the modified file as a Buffer.
 *
 * @param workbook - The parsed ExcelJS workbook
 * @param assignments - Map<sheetName, Map<dataRowIndex (0-based from data start), Record<categoryKey, commentContent>>>
 * @returns The modified workbook as a Buffer, plus any warnings
 */
export async function injectComments(
  workbook: ExcelJS.Workbook,
  assignments: Map<string, Map<number, Record<string, string>>>
): Promise<{ buffer: Buffer; warnings: string[] }> {
  const warnings: string[] = []

  for (const [sheetName, rowMap] of assignments) {
    const worksheet = workbook.getWorksheet(sheetName)
    if (!worksheet) {
      warnings.push(`Sheet "${sheetName}" not found in workbook.`)
      continue
    }

    if (SKIP_SHEETS.includes(sheetName)) {
      warnings.push(`Sheet "${sheetName}" is not a subject sheet, skipped.`)
      continue
    }

    const dataStartRow = detectDataStartRow(worksheet)

    for (const [dataRowIdx, categoryComments] of rowMap) {
      const excelRow = dataStartRow + dataRowIdx

      for (const [category, content] of Object.entries(categoryComments)) {
        const col = CATEGORY_COL_MAP[category]
        if (col === undefined) {
          warnings.push(`Unknown category "${category}" for sheet "${sheetName}", row ${dataRowIdx}.`)
          continue
        }

        worksheet.getRow(excelRow).getCell(col).value = content
      }
    }
  }

  const output = await workbook.xlsx.writeBuffer()
  const buf = Buffer.isBuffer(output) ? output : Buffer.from(output)

  return { buffer: buf, warnings }
}

/**
 * Inject comments into the workbook for Periodic Subject Assessment mode.
 * Each sheet is a single subject with a simpler column layout.
 *
 * @param workbook - The parsed ExcelJS workbook
 * @param assignments - Map<sheetName, Map<dataRowIndex (0-based), { level, comment, timePointLabel }>>
 */
export async function injectPeriodicComments(
  workbook: ExcelJS.Workbook,
  assignments: Map<string, Map<number, { level: string; comment: string; timePointLabel: string }>>
): Promise<{ buffer: Buffer; warnings: string[] }> {
  const LEVEL_COL = 5 // Column E
  const COMMENT_COL = 8 // Column H
  const TIME_POINT_COL = 9 // Column I
  const warnings: string[] = []

  for (const [sheetName, rowMap] of assignments) {
    const worksheet = workbook.getWorksheet(sheetName)
    if (!worksheet) {
      warnings.push(`Sheet "${sheetName}" not found in workbook.`)
      continue
    }

    if (SKIP_SHEETS.includes(sheetName)) {
      warnings.push(`Sheet "${sheetName}" is not a subject sheet, skipped.`)
      continue
    }

    const dataStartRow = detectDataStartRow(worksheet, 2)

    for (const [dataRowIdx, data] of rowMap) {
      const excelRow = dataStartRow + dataRowIdx
      const row = worksheet.getRow(excelRow)

      row.getCell(LEVEL_COL).value = data.level
      row.getCell(COMMENT_COL).value = data.comment
      row.getCell(TIME_POINT_COL).value = data.timePointLabel
    }
  }

  const output = await workbook.xlsx.writeBuffer()
  const buf = Buffer.isBuffer(output) ? output : Buffer.from(output)

  return { buffer: buf, warnings }
}

/**
 * Inject comments into the workbook for Periodic Competency Assessment mode.
 * Each row receives:
 * - criteria level symbols in columns E..S (mapped from user-selected LEVEL), and
 * - one generated comment per competency/quality group (U/W/Y).
 *
 * @param workbook - The parsed ExcelJS workbook
 * @param assignments - Map<sheetName, Map<dataRowIndex (0-based), { criteriaLevels, categoryComments }>>
 */
export async function injectPeriodicCompetencyComments(
  workbook: ExcelJS.Workbook,
  assignments: Map<string, Map<number, PeriodicCompetencyRowAssignment>>
): Promise<{ buffer: Buffer; warnings: string[] }> {
  const warnings: string[] = []

  for (const [sheetName, rowMap] of assignments) {
    const worksheet = workbook.getWorksheet(sheetName)
    if (!worksheet) {
      warnings.push(`Sheet "${sheetName}" not found in workbook.`)
      continue
    }

    if (SKIP_SHEETS.includes(sheetName)) {
      warnings.push(`Sheet "${sheetName}" is not a subject sheet, skipped.`)
      continue
    }

    const dataStartRow = detectDataStartRow(worksheet)

    for (const [dataRowIdx, rowAssignment] of rowMap) {
      const excelRow = dataStartRow + dataRowIdx
      const row = worksheet.getRow(excelRow)

      for (const [criteriaOffset, level] of Object.entries(rowAssignment.criteriaLevels)) {
        const numericOffset = Number(criteriaOffset)
        if (!Number.isInteger(numericOffset)) {
          warnings.push(`Invalid criteria offset "${criteriaOffset}" for sheet "${sheetName}", row ${dataRowIdx}.`)
          continue
        }

        const col = COMPETENCY_EXCEL_COLUMN_MAP.CRITERIA_START + numericOffset
        if (col < COMPETENCY_EXCEL_COLUMN_MAP.CRITERIA_START || col > COMPETENCY_EXCEL_COLUMN_MAP.CRITERIA_END) {
          warnings.push(`Criteria offset "${criteriaOffset}" out of range for sheet "${sheetName}", row ${dataRowIdx}.`)
          continue
        }

        row.getCell(col).value = COMPETENCY_LEVEL_TO_EXCEL[level] ?? level
      }

      for (const [category, comment] of Object.entries(rowAssignment.categoryComments)) {
        const col = COMPETENCY_CATEGORY_TO_COMMENT_COLUMN[category]
        if (col === undefined) {
          warnings.push(`Unknown category "${category}" for sheet "${sheetName}", row ${dataRowIdx}.`)
          continue
        }
        row.getCell(col).value = comment
      }
    }
  }

  const output = await workbook.xlsx.writeBuffer()
  const buf = Buffer.isBuffer(output) ? output : Buffer.from(output)

  return { buffer: buf, warnings }
}
