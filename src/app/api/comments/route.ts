import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { CATEGORY } from "@/lib/constants";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const subject = searchParams.get("subject");
  const level = searchParams.get("level");
  const category = searchParams.get("category");
  const timePoint = searchParams.get("timePoint");
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 50));

  const where: Record<string, string> = {};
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
  const { subject, level, category, timePoint, content, contents } = body;

  // Normalize: support both single content and bulk contents
  const contentList: string[] = Array.isArray(contents)
    ? contents.map((c: string) => String(c).trim()).filter(Boolean)
    : content
      ? [String(content).trim()]
      : [];

  if (!category || !level || !timePoint || contentList.length === 0) {
    return NextResponse.json(
      { error: "Thiếu thông tin bắt buộc: category, level, timePoint, content/contents" },
      { status: 400 }
    );
  }

  // SUBJECT_ACTIVITY requires subject
  if (category === CATEGORY.SUBJECT_ACTIVITY && !subject) {
    return NextResponse.json(
      { error: "Danh mục 'Môn học và HĐGD' yêu cầu chọn môn học (subject)" },
      { status: 400 }
    );
  }

  // Other categories should NOT have subject
  const resolvedSubject = category === CATEGORY.SUBJECT_ACTIVITY ? subject : null;

  const result = await prisma.commentLibrary.createMany({
    data: contentList.map((c) => ({
      subject: resolvedSubject,
      level,
      category,
      timePoint,
      content: c,
    })),
  });

  return NextResponse.json({ created: result.count }, { status: 201 });
}
