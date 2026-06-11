import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireWorkerAuth } from "@/lib/api";
import { uploadArtifact } from "@/lib/storage";
import type { ArtifactType } from "@prisma/client";

const VALID_TYPES = ["SCREENSHOT", "VIDEO", "TRACE", "REPORT"];

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ executionId: string }> },
) {
  const denied = requireWorkerAuth(req);
  if (denied) return denied;

  const { executionId } = await params;

  const execution = await db.execution.findUnique({
    where: { id: executionId },
    select: { id: true },
  });
  if (!execution) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Expected multipart/form-data" }, { status: 400 });
  }

  const file = formData.get("file") as File | null;
  const type = formData.get("type") as string | null;
  const testName = formData.get("testName") as string | null;

  if (!file || !type || !VALID_TYPES.includes(type)) {
    return NextResponse.json(
      { error: "Required fields: file (binary), type (SCREENSHOT|VIDEO|TRACE|REPORT)" },
      { status: 422 },
    );
  }

  const { url } = await uploadArtifact(
    executionId,
    file.name,
    file,
    file.type || "application/octet-stream",
  );

  const artifact = await db.artifact.create({
    data: {
      executionId,
      type: type as ArtifactType,
      name: file.name,
      storageUrl: url,
      size: file.size,
      mimeType: file.type || "application/octet-stream",
      testName: testName ?? undefined,
    },
  });

  return NextResponse.json({ data: artifact }, { status: 201 });
}
