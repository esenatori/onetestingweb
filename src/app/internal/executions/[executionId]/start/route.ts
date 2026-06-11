import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireWorkerAuth } from "@/lib/api";

const schema = z.object({
  workerId: z.string(),
  startedAt: z.string().datetime(),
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

  const execution = await db.execution.findUnique({ where: { id: executionId } });
  if (!execution) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (!["PENDING", "QUEUED"].includes(execution.status)) {
    return NextResponse.json({ error: "Already started" }, { status: 409 });
  }

  const updated = await db.execution.update({
    where: { id: executionId },
    data: {
      status: "RUNNING",
      workerId: parsed.data.workerId,
      startedAt: new Date(parsed.data.startedAt),
      lastHeartbeat: new Date(),
    },
  });

  return NextResponse.json({ data: updated });
}
