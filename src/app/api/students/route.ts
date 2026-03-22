import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const students = await prisma.student.findMany({
      orderBy: { stt: "asc" },
    });
    return NextResponse.json(students);
  } catch (error) {
    console.error("GET /api/students error:", error);
    return NextResponse.json(
      { error: "Không thể tải danh sách học sinh." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { stt, moeId, fullName, dob } = body;

  if (!stt || !moeId || !fullName || !dob) {
    return NextResponse.json(
      { error: "Vui lòng điền đầy đủ thông tin" },
      { status: 400 },
    );
  }

  const student = await prisma.student.create({
    data: { stt: Number(stt), moeId, fullName, dob },
  });

  return NextResponse.json(student, { status: 201 });
}
