import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { CATEGORY, ALL_CATEGORIES, MODE, PERIODIC_LEVEL_MAP, PERIODIC_TIME_POINT_TO_EXCEL } from "@/lib/constants";
import { injectComments, injectPeriodicComments } from "@/lib/excel-engine";
import { workbookCache, resultCache } from "@/lib/workbook-cache";

function pickRandom<T>(arr: T[]): T | undefined {
  if (arr.length === 0) return undefined;
  return arr[Math.floor(Math.random() * arr.length)];
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sessionId, timePoint, levelMatrix, mode } = body as {
      sessionId: string;
      timePoint: string;
      levelMatrix: Record<string, Record<string, string>>;
      mode?: string;
    };

    if (!sessionId || !timePoint || !levelMatrix) {
      return NextResponse.json(
        { error: "Missing required fields: sessionId, timePoint, levelMatrix" },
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
    let commentsInjected = 0;
    let buffer: Buffer;
    let warnings: string[];

    if (mode === MODE.PERIODIC_SUBJECT) {
      // --- Periodic Subject Assessment ---
      const periodicAssignments = new Map<
        string,
        Map<number, { level: string; comment: string; timePointLabel: string }>
      >();

      for (const [sheetName, rows] of Object.entries(levelMatrix)) {
        const rowMap = new Map<number, { level: string; comment: string; timePointLabel: string }>();

        for (const [rowIdxStr, level] of Object.entries(rows)) {
          if (!level) continue;
          const rowIdx = parseInt(rowIdxStr, 10);

          const candidates = await prisma.commentLibrary.findMany({
            where: {
              category: CATEGORY.SUBJECT_ACTIVITY,
              level,
              timePoint,
              subject: { contains: sheetName },
            },
            select: { content: true },
          });

          const picked = pickRandom(candidates);
          if (picked) {
            rowMap.set(rowIdx, {
              level: PERIODIC_LEVEL_MAP[level] ?? level,
              comment: picked.content,
              timePointLabel: PERIODIC_TIME_POINT_TO_EXCEL[timePoint] ?? timePoint,
            });
            commentsInjected++;
          }
        }

        if (rowMap.size > 0) {
          periodicAssignments.set(sheetName, rowMap);
        }
      }

      ({ buffer, warnings } = await injectPeriodicComments(workbook, periodicAssignments));
    } else {
      // --- Regular Assessment (default) ---
      const assignments = new Map<
        string,
        Map<number, Record<string, string>>
      >();

      for (const [sheetName, rows] of Object.entries(levelMatrix)) {
        const rowMap = new Map<number, Record<string, string>>();

        for (const [rowIdxStr, level] of Object.entries(rows)) {
          if (!level) continue;
          const rowIdx = parseInt(rowIdxStr, 10);
          const categoryComments: Record<string, string> = {};

          for (const category of ALL_CATEGORIES) {
            const whereClause: Record<string, unknown> = {
              category,
              level,
              timePoint,
            };

            if (category === CATEGORY.SUBJECT_ACTIVITY) {
              whereClause.subject = { contains: sheetName };
            }

            const candidates = await prisma.commentLibrary.findMany({
              where: whereClause,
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

      ({ buffer, warnings } = await injectComments(workbook, assignments));
    }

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

