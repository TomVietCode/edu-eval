import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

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
  const { mode, subject, level, category, timePoint, content } = body;

  const existing = await prisma.commentLibrary.findUnique({ where: { id: numId } });
  if (!existing) {
    return NextResponse.json({ error: "Không tìm thấy nhận xét" }, { status: 404 });
  }

  const record = await prisma.commentLibrary.update({
    where: { id: numId },
    data: {
      ...(mode !== undefined && { mode }),
      ...(subject !== undefined && { subject }),
      ...(level !== undefined && { level }),
      ...(category !== undefined && { category: category || null }),
      ...(timePoint !== undefined && { timePoint: timePoint || null }),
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
