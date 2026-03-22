import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();

  const data: Record<string, unknown> = {};
  if (body.stt !== undefined) data.stt = Number(body.stt);
  if (body.moeId !== undefined) data.moeId = body.moeId;
  if (body.fullName !== undefined) data.fullName = body.fullName;
  if (body.dob !== undefined) data.dob = body.dob;

  const student = await prisma.student.update({
    where: { id: Number(id) },
    data,
  });

  return NextResponse.json(student);
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;

  await prisma.student.delete({
    where: { id: Number(id) },
  });

  return NextResponse.json({ success: true });
}
