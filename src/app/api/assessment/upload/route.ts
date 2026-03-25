import { NextRequest, NextResponse } from "next/server";
import { MODE } from "@/lib/constants";
import { parseExcelFile } from "@/lib/excel-engine";
import { workbookCache, purgeStaleEntries } from "@/lib/workbook-cache";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const mode = formData.get("mode") as string | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (!file.name.endsWith(".xlsx")) {
      return NextResponse.json(
        { error: "Only .xlsx files are supported" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // PERIODIC_SUBJECT: data starts at row 2; REGULAR / PERIODIC_COMPETENCY: row 3
    const dataStartRow = mode === MODE.PERIODIC_SUBJECT ? 2 : undefined;
    const { workbook, sheets } = await parseExcelFile(buffer, dataStartRow);

    purgeStaleEntries();

    const sessionId = crypto.randomUUID();
    workbookCache.set(sessionId, { workbook, createdAt: Date.now() });

    return NextResponse.json({ sessionId, sheets });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Failed to parse Excel file" },
      { status: 500 }
    );
  }
}

