import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { CATEGORY } from "@/lib/constants";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const numId = Number(id);

  if (isNaN(numId)) {
    return NextResponse.json({ error: "ID không hợp lệ" }, { status: 400 });
  }

  const body = await request.json();
  const { subject, level, category, timePoint, content } = body;

  const existing = await prisma.commentLibrary.findUnique({ where: { id: numId } });
  if (!existing) {
    return NextResponse.json({ error: "Không tìm thấy nhận xét" }, { status: 404 });
  }

  // Determine the effective category (use new value if provided, else keep existing)
  const effectiveCategory = category !== undefined ? category : existing.category;

  // Resolve subject based on category
  let resolvedSubject: string | null | undefined = undefined;
  if (subject !== undefined || category !== undefined) {
    if (effectiveCategory === CATEGORY.SUBJECT_ACTIVITY) {
      resolvedSubject = subject ?? existing.subject;
    } else {
      resolvedSubject = null; // non-SUBJECT_ACTIVITY categories have no subject
    }
  }

  const record = await prisma.commentLibrary.update({
    where: { id: numId },
    data: {
      ...(resolvedSubject !== undefined && { subject: resolvedSubject }),
      ...(level !== undefined && { level }),
      ...(category !== undefined && { category }),
      ...(timePoint !== undefined && { timePoint }),
      ...(content !== undefined && { content }),
    },
  });

  return NextResponse.json(record);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const numId = Number(id);

  if (isNaN(numId)) {
    return NextResponse.json({ error: "ID không hợp lệ" }, { status: 400 });
  }

  const existing = await prisma.commentLibrary.findUnique({ where: { id: numId } });
  if (!existing) {
    return NextResponse.json({ error: "Không tìm thấy nhận xét" }, { status: 404 });
  }

  await prisma.commentLibrary.delete({ where: { id: numId } });

  return NextResponse.json({ success: true });
}
