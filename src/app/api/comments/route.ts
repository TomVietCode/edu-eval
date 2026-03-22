import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { MODE } from "@/lib/constants";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const mode = searchParams.get("mode");
  const subject = searchParams.get("subject");
  const level = searchParams.get("level");
  const category = searchParams.get("category");
  const timePoint = searchParams.get("timePoint");
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 50));

  const where: Record<string, string> = {};
  if (mode) where.mode = mode;
  if (subject) where.subject = subject;
  if (level) where.level = level;
  if (category) where.category = category;
  if (timePoint) where.timePoint = timePoint;

  const [data, total] = await Promise.all([
    prisma.commentLibrary.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.commentLibrary.count({ where }),
  ]);

  return NextResponse.json({ data, total });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { mode, subject, level, category, timePoint, content, contents } = body;

  // Normalize: support both single content and bulk contents
  const contentList: string[] = Array.isArray(contents)
    ? contents.map((c: string) => String(c).trim()).filter(Boolean)
    : content
      ? [String(content).trim()]
      : [];

  if (!mode || !subject || !level || contentList.length === 0) {
    return NextResponse.json(
      { error: "Thiếu thông tin bắt buộc: mode, subject, level, content/contents" },
      { status: 400 }
    );
  }

  if (mode === MODE.REGULAR) {
    if (!category) {
      return NextResponse.json(
        { error: "Chế độ đánh giá thường xuyên yêu cầu danh mục (category)" },
        { status: 400 }
      );
    }
    if (timePoint) {
      return NextResponse.json(
        { error: "Chế độ đánh giá thường xuyên không sử dụng thời điểm (timePoint)" },
        { status: 400 }
      );
    }
  }

  if (mode === MODE.PERIODIC_SUBJECT) {
    if (!timePoint) {
      return NextResponse.json(
        { error: "Chế độ đánh giá định kỳ - Môn học yêu cầu thời điểm (timePoint)" },
        { status: 400 }
      );
    }
    if (category) {
      return NextResponse.json(
        { error: "Chế độ đánh giá định kỳ - Môn học không sử dụng danh mục (category)" },
        { status: 400 }
      );
    }
  }

  if (mode === MODE.PERIODIC_COMPETENCY) {
    if (!timePoint) {
      return NextResponse.json(
        { error: "Chế độ đánh giá định kỳ - NL, PC yêu cầu thời điểm (timePoint)" },
        { status: 400 }
      );
    }
    if (!category) {
      return NextResponse.json(
        { error: "Chế độ đánh giá định kỳ - NL, PC yêu cầu danh mục (category)" },
        { status: 400 }
      );
    }
  }

  const result = await prisma.commentLibrary.createMany({
    data: contentList.map((c) => ({
      mode,
      subject,
      level,
      category: category || null,
      timePoint: timePoint || null,
      content: c,
    })),
  });

  return NextResponse.json({ created: result.count }, { status: 201 });
}
