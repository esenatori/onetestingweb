import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireOrgAccess, getProjectOrg } from "@/lib/api";

const createSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(500).optional(),
  filePath: z.string().optional(),
  tags: z.array(z.string()).default([]),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;
  const orgId = await getProjectOrg(projectId);
  if (!orgId) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const result = await requireOrgAccess(req, orgId);
  if (!result.ok) return result.response;

  const suites = await db.suite.findMany({
    where: { projectId },
    include: {
      _count: { select: { executions: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ data: suites });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;
  const orgId = await getProjectOrg(projectId);
  if (!orgId) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const result = await requireOrgAccess(req, orgId, "MEMBER");
  if (!result.ok) return result.response;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const suite = await db.suite.create({
    data: { ...parsed.data, projectId },
  });

  return NextResponse.json({ data: suite }, { status: 201 });
}
