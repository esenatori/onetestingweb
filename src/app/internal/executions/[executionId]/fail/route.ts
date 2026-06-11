import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireWorkerAuth } from "@/lib/api";

const schema = z.object({
  error: z.string().max(5000),
  completedAt: z.string().datetime().optional(),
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

  const updated = await db.execution.update({
    where: { id: executionId },
    data: {
      status: "ERROR",
      error: parsed.data.error,
      completedAt: parsed.data.completedAt
        ? new Date(parsed.data.completedAt)
        : new Date(),
    },
  });

  return NextResponse.json({ data: updated });
}
