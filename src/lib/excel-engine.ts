import ExcelJS from "exceljs"
import JSZip from "jszip"

export interface SheetInfo {
  name: string
  isSubject: boolean
  studentCount: number
  studentNames: string[]
}

const SKIP_SHEETS = ["Sổ tổng hợp các môn", "HuongDan"]
const DEFAULT_EXCEL_DATA_START_ROW = 3 // 1-indexed
const STUDENT_ID_COL = 2 // Column B (1-indexed)
const STUDENT_NAME_COL = 3 // Column C (1-indexed)

/**
 * Strip XML namespace prefixes (e.g. `x:sst`, `x:si`) from Excel's internal
 * XML files. Works by opening the xlsx as a zip, processing each XML entry,
 * and re-packaging — preserving all original data, styles, and structure.
 */
async function cleanExcelBuffer(buffer: Buffer): Promise<Buffer> {
  const zip = await JSZip.loadAsync(buffer)

  // Regex to strip `x:` namespace prefixes from XML tags and attributes
  // Matches <x:tag, </x:tag, and xmlns:x="..." declarations
  const nsRegex = /(<\/?)x:/g
  const xmlnsDeclRegex = /\s+xmlns:x="[^"]*"/g

  for (const [path, file] of Object.entries(zip.files)) {
    if (file.dir || !path.endsWith(".xml")) continue
    const content = await file.async("string")
    if (!content.includes("x:")) continue
    const cleaned = content.replace(nsRegex, "$1").replace(xmlnsDeclRegex, "")
    zip.file(path, cleaned)
  }

  const output = await zip.generateAsync({ type: "nodebuffer" })
  return output
}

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

function detectDataStartRow(worksheet: ExcelJS.Worksheet): number {
  for (let rowIdx = DEFAULT_EXCEL_DATA_START_ROW; rowIdx <= worksheet.rowCount; rowIdx++) {
    const row = worksheet.getRow(rowIdx)
    const hasId = normalizeCellValue(row.getCell(STUDENT_ID_COL).value).length > 0
    const hasName = normalizeCellValue(row.getCell(STUDENT_NAME_COL).value).length > 0
    if (hasId || hasName) {
      return rowIdx
    }
  }

  return DEFAULT_EXCEL_DATA_START_ROW
}

/**
 * Parse an uploaded Excel file buffer.
 * Returns the workbook reference and metadata about each sheet.
 */
export async function parseExcelFile(buffer: Buffer): Promise<{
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
      const dataStartRow = detectDataStartRow(worksheet)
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
  assignments: Map<string, Map<number, Record<string, string>>>,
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
