import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { injectComments } from "@/lib/excel-engine";
import { MODE, REGULAR_CATEGORIES } from "@/lib/constants";
import { workbookCache, resultCache } from "@/lib/workbook-cache";

function pickRandom<T>(arr: T[]): T | undefined {
  if (arr.length === 0) return undefined;
  return arr[Math.floor(Math.random() * arr.length)];
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sessionId, mode, levelMatrix } = body as {
      sessionId: string;
      mode: string;
      levelMatrix: Record<string, Record<string, string>>;
    };

    if (!sessionId || !mode || !levelMatrix) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const cached = workbookCache.get(sessionId);
    if (!cached) {
      return NextResponse.json(
        { error: "Session expired or not found. Please re-upload the file." },
        { status: 404 }
      );
    }

    const { workbook } = cached;
    const assignments = new Map<
      string,
      Map<number, Record<string, string>>
    >();
    let commentsInjected = 0;

    if (mode === MODE.REGULAR) {
      for (const [sheetName, rows] of Object.entries(levelMatrix)) {
        const rowMap = new Map<number, Record<string, string>>();

        for (const [rowIdxStr, level] of Object.entries(rows)) {
          if (!level) continue;
          const rowIdx = parseInt(rowIdxStr, 10);
          const categoryComments: Record<string, string> = {};

          for (const category of REGULAR_CATEGORIES) {
            const candidates = await prisma.commentLibrary.findMany({
              where: {
                mode: MODE.REGULAR,
                subject: { contains: sheetName },
                level,
                category,
              },
              select: { content: true },
            });

            const picked = pickRandom(candidates);
            if (picked) {
              categoryComments[category] = picked.content;
              commentsInjected++;
            }
          }

          if (Object.keys(categoryComments).length > 0) {
            rowMap.set(rowIdx, categoryComments);
          }
        }

        if (rowMap.size > 0) {
          assignments.set(sheetName, rowMap);
        }
      }
    }

    const { buffer, warnings } = await injectComments(workbook, assignments);

    resultCache.set(sessionId, buffer);

    return NextResponse.json({
      success: true,
      commentsInjected,
      warnings,
    });
  } catch (error) {
    console.error("Process error:", error);
    return NextResponse.json(
      { error: "Failed to process assessment" },
      { status: 500 }
    );
  }
}
