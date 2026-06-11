import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireOrgAccess, getProjectOrg } from "@/lib/api";

const updateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  repoUrl: z.string().url().optional().nullable(),
  defaultBrowser: z.enum(["CHROMIUM", "FIREFOX", "WEBKIT"]).optional(),
});

async function resolveCtx(req: NextRequest, projectId: string) {
  const orgId = await getProjectOrg(projectId);
  if (!orgId) return { ok: false as const, response: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  return requireOrgAccess(req, orgId);
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;
  const result = await resolveCtx(req, projectId);
  if (!result.ok) return result.response;

  const project = await db.project.findUnique({
    where: { id: projectId },
    include: {
      _count: { select: { suites: true, executions: true } },
    },
  });
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ data: project });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;
  const result = await resolveCtx(req, projectId);
  if (!result.ok) return result.response;
  if (!["OWNER", "ADMIN"].includes(result.ctx.orgRole)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const project = await db.project.update({
    where: { id: projectId },
    data: parsed.data,
  });

  return NextResponse.json({ data: project });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;
  const result = await resolveCtx(req, projectId);
  if (!result.ok) return result.response;
  if (result.ctx.orgRole !== "OWNER") {
    return NextResponse.json({ error: "Only owners can delete projects" }, { status: 403 });
  }

  await db.project.delete({ where: { id: projectId } });
  return new NextResponse(null, { status: 204 });
}
