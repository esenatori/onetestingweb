import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireOrgAccess } from "@/lib/api";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ executionId: string }> },
) {
  const { executionId } = await params;

  const execution = await db.execution.findUnique({
    where: { id: executionId },
    include: { project: true },
  });

  if (!execution) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const result = await requireOrgAccess(req, execution.project.organizationId, "MEMBER");
  if (!result.ok) return result.response;

  const cancellable = ["PENDING", "QUEUED", "RUNNING"];
  if (!cancellable.includes(execution.status)) {
    return NextResponse.json(
      { error: `Cannot cancel execution in status: ${execution.status}` },
      { status: 409 },
    );
  }

  const updated = await db.execution.update({
    where: { id: executionId },
    data: { status: "CANCELLED", completedAt: new Date() },
  });

  return NextResponse.json({ data: updated });
}
