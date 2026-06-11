import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireWorkerAuth } from "@/lib/api";
import { buildR2Key, getUploadUrl } from "@/lib/r2";

const schema = z.object({
  type: z.enum(["SCREENSHOT", "VIDEO", "TRACE", "REPORT"]),
  name: z.string().max(255),
  mimeType: z.string(),
  size: z.number().int().positive(),
  testName: z.string().optional(),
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

  const execution = await db.execution.findUnique({
    where: { id: executionId },
    include: { project: true },
  });
  if (!execution) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { type, name, mimeType, size, testName } = parsed.data;
  const r2Key = buildR2Key(
    execution.project.organizationId,
    execution.projectId,
    executionId,
    `${Date.now()}-${name}`,
  );

  const uploadUrl = await getUploadUrl(r2Key, mimeType);

  const artifact = await db.artifact.create({
    data: { executionId, type, name, r2Key, size, mimeType, testName },
  });

  return NextResponse.json({ data: { artifact, uploadUrl } }, { status: 201 });
}
