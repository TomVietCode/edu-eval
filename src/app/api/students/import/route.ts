import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";

type ImportedStudent = {
  stt: number;
  moeId: string;
  fullName: string;
  dob: string;
};

function normalizeHeader(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getCellString(value: unknown): string {
  if (value == null) return "";
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  if (
    typeof value === "object" &&
    "richText" in (value as Record<string, unknown>)
  ) {
    const richText = (value as { richText?: Array<{ text?: string }> }).richText;
    return (richText ?? []).map((item) => item.text ?? "").join("").trim();
  }
  if (typeof value === "object" && "text" in (value as Record<string, unknown>)) {
    return String((value as { text?: unknown }).text ?? "").trim();
  }
  if (
    typeof value === "object" &&
    "result" in (value as Record<string, unknown>)
  ) {
    return String((value as { result?: unknown }).result ?? "").trim();
  }
  return String(value).trim();
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Vui lòng chọn file Excel để nhập." },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      return NextResponse.json(
        { error: "Chỉ hỗ trợ file .xlsx." },
        { status: 400 }
      );
    }

    const workbook = new ExcelJS.Workbook();
    const arrayBuffer = await file.arrayBuffer();
    await workbook.xlsx.load(arrayBuffer);

    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      return NextResponse.json(
        { error: "Không tìm thấy sheet dữ liệu trong file." },
        { status: 400 }
      );
    }

    const headerMap = {
      stt: -1,
      moeId: -1,
      fullName: -1,
      dob: -1,
    };

    const headerAliases: Record<keyof typeof headerMap, string[]> = {
      stt: ["stt", "so thu tu"],
      moeId: ["ma dinh danh", "ma dinh danh bo gd dt", "ma hoc sinh", "ma inh danh"],
      fullName: ["ho ten", "ho va ten", "ten hoc sinh"],
      dob: ["ngay sinh", "ngay thang nam sinh"],
    };

    for (let col = 1; col <= worksheet.columnCount; col += 1) {
      const rawHeader = worksheet.getCell(1, col).text || worksheet.getCell(1, col).value;
      const normalized = normalizeHeader(getCellString(rawHeader));
      if (!normalized) continue;

      if (headerAliases.stt.includes(normalized)) headerMap.stt = col;
      if (headerAliases.moeId.includes(normalized)) headerMap.moeId = col;
      if (headerAliases.fullName.includes(normalized)) headerMap.fullName = col;
      if (headerAliases.dob.includes(normalized)) headerMap.dob = col;
    }

    if (Object.values(headerMap).some((idx) => idx === -1)) {
      return NextResponse.json(
        {
          error:
            "Thiếu cột bắt buộc. Cần đủ: STT, Mã định danh, Họ tên, Ngày sinh.",
        },
        { status: 400 }
      );
    }

    const rows: ImportedStudent[] = [];
    const errors: string[] = [];

    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
      const row = worksheet.getRow(rowNumber);
      const sttRaw = getCellString(row.getCell(headerMap.stt).value);
      const moeId = getCellString(row.getCell(headerMap.moeId).value);
      const fullName = getCellString(row.getCell(headerMap.fullName).value);
      const dob = getCellString(row.getCell(headerMap.dob).value);

      if (!sttRaw && !moeId && !fullName && !dob) {
        continue;
      }

      const stt = Number(sttRaw);
      if (!Number.isInteger(stt) || stt <= 0) {
        errors.push(`Dòng ${rowNumber}: STT không hợp lệ.`);
        continue;
      }
      if (!moeId || !fullName || !dob) {
        errors.push(`Dòng ${rowNumber}: Thiếu thông tin bắt buộc.`);
        continue;
      }

      rows.push({ stt, moeId, fullName, dob });
    }

    if (errors.length > 0) {
      return NextResponse.json(
        { error: "Dữ liệu không hợp lệ.", details: errors.slice(0, 20) },
        { status: 400 }
      );
    }

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Không có dữ liệu học sinh hợp lệ để nhập." },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.student.deleteMany({});
      await tx.student.createMany({
        data: rows,
      });
    });

    return NextResponse.json({
      success: true,
      imported: rows.length,
    });
  } catch (error) {
    console.error("Student import error:", error);
    return NextResponse.json(
      { error: "Không thể nhập danh sách học sinh từ file Excel." },
      { status: 500 }
    );
  }
}

