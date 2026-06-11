import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireWorkerAuth } from "@/lib/api";

const schema = z.object({
  level: z.enum(["DEBUG", "INFO", "WARN", "ERROR"]).default("INFO"),
  message: z.string().max(10_000),
  timestamp: z.string().datetime().optional(),
  metadata: z.record(z.unknown()).optional(),
});

const batchSchema = z.object({
  logs: z.array(schema).max(500),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ executionId: string }> },
) {
  const denied = requireWorkerAuth(req);
  if (denied) return denied;

  const { executionId } = await params;
  const body = await req.json().catch(() => null);

  // Accept both single log and batch
  const batchResult = batchSchema.safeParse(body);
  const singleResult = schema.safeParse(body);

  if (!batchResult.success && !singleResult.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 422 });
  }

  const logs = batchResult.success
    ? batchResult.data.logs
    : [singleResult.data!];

  await db.executionLog.createMany({
    data: logs.map((log) => ({
      executionId,
      level: log.level,
      message: log.message,
      timestamp: log.timestamp ? new Date(log.timestamp) : new Date(),
      metadata: log.metadata,
    })),
  });

  await db.execution.update({
    where: { id: executionId },
    data: { lastHeartbeat: new Date() },
  });

  return NextResponse.json({ ok: true });
}
