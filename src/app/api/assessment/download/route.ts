import { NextRequest, NextResponse } from "next/server";
import { resultCache } from "@/lib/workbook-cache";

export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("sessionId");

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

  const uint8 = new Uint8Array(buffer);
  return new NextResponse(uint8, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition":
        'attachment; filename="danh_gia_thuong_xuyen.xlsx"',
    },
  });
}
