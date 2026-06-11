import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireWorkerAuth } from "@/lib/api";

const testResultSchema = z.object({
  name: z.string(),
  suiteName: z.string().optional(),
  status: z.enum(["PASSED", "FAILED", "SKIPPED", "FLAKY"]),
  duration: z.number().int().nonnegative(),
  error: z.string().optional(),
  stackTrace: z.string().optional(),
  retries: z.number().int().default(0),
  filePath: z.string().optional(),
  line: z.number().int().optional(),
});

const schema = z.object({
  completedAt: z.string().datetime(),
  duration: z.number().int().nonnegative(),
  totalTests: z.number().int().nonnegative(),
  passedTests: z.number().int().nonnegative(),
  failedTests: z.number().int().nonnegative(),
  skippedTests: z.number().int().nonnegative(),
  flakyTests: z.number().int().nonnegative().default(0),
  testResults: z.array(testResultSchema).default([]),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ executionId: string }> },
) {
  const denied = requireWorkerAuth(req);
  if (denied) return denied;

  const { executionId } = await params;
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const {
    completedAt,
    duration,
    totalTests,
    passedTests,
    failedTests,
    skippedTests,
    flakyTests,
    testResults,
  } = parsed.data;

  const status = failedTests > 0 ? "FAILED" : "PASSED";

  const [updated] = await db.$transaction([
    db.execution.update({
      where: { id: executionId },
      data: {
        status,
        completedAt: new Date(completedAt),
        duration,
        totalTests,
        passedTests,
        failedTests,
        skippedTests,
        flakyTests,
      },
    }),
    ...(testResults.length > 0
      ? [
          db.testResult.createMany({
            data: testResults.map((r) => ({ ...r, executionId })),
          }),
        ]
      : []),
  ]);

  return NextResponse.json({ data: updated });
}
