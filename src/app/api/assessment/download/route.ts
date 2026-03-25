import { NextRequest, NextResponse } from "next/server";
import { MODE } from "@/lib/constants";
import { resultCache } from "@/lib/workbook-cache";

export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("sessionId");
  const mode = request.nextUrl.searchParams.get("mode");

  if (!sessionId) {
    return NextResponse.json(
      { error: "Missing sessionId parameter" },
      { status: 400 }
    );
  }

  const buffer = resultCache.get(sessionId);
  if (!buffer) {
    return NextResponse.json(
      { error: "File not found or session expired. Please process again." },
      { status: 404 }
    );
  }

  const filename =
    mode === MODE.PERIODIC_SUBJECT
      ? "danh_gia_dinh_ky_mon_hoc.xlsx"
      : mode === MODE.PERIODIC_COMPETENCY
        ? "danh_gia_dinh_ky_nang_luc_pham_chat.xlsx"
        : "danh_gia_thuong_xuyen.xlsx";

  const uint8 = new Uint8Array(buffer);
  return new NextResponse(uint8, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
