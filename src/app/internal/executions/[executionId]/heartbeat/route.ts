import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireWorkerAuth } from "@/lib/api";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ executionId: string }> },
) {
  const denied = requireWorkerAuth(req);
  if (denied) return denied;

  const { executionId } = await params;

  const execution = await db.execution.findUnique({
    where: { id: executionId },
    select: { id: true, status: true },
  });

  if (!execution) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (execution.status === "CANCELLED") {
    return NextResponse.json({ cancelled: true }, { status: 200 });
  }

  await db.execution.update({
    where: { id: executionId },
    data: { lastHeartbeat: new Date() },
  });

  return NextResponse.json({ ok: true, cancelled: false });
}
