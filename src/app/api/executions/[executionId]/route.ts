import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireOrgAccess } from "@/lib/api";
import { getDownloadUrl } from "@/lib/r2";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ executionId: string }> },
) {
  const { executionId } = await params;

  const execution = await db.execution.findUnique({
    where: { id: executionId },
    include: {
      project: true,
      suite: true,
      testResults: { orderBy: { createdAt: "asc" } },
      artifacts: { orderBy: { createdAt: "asc" } },
      logs: { orderBy: { timestamp: "asc" }, take: 2000 },
    },
  });

  if (!execution) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const result = await requireOrgAccess(req, execution.project.organizationId);
  if (!result.ok) return result.response;

  // Attach signed URLs to artifacts
  const artifactsWithUrls = await Promise.all(
    execution.artifacts.map(async (a) => ({
      ...a,
      url: await getDownloadUrl(a.r2Key),
    })),
  );

  return NextResponse.json({
    data: { ...execution, artifacts: artifactsWithUrls },
  });
}
