import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireOrgAccess, getProjectOrg } from "@/lib/api";

const createSchema = z.object({
  projectId: z.string().cuid(),
  suiteId: z.string().cuid().optional(),
  browser: z.enum(["CHROMIUM", "FIREFOX", "WEBKIT"]).default("CHROMIUM"),
  metadata: z.record(z.unknown()).optional(),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");
  if (!projectId) {
    return NextResponse.json({ error: "projectId required" }, { status: 400 });
  }

  const orgId = await getProjectOrg(projectId);
  if (!orgId) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const result = await requireOrgAccess(req, orgId);
  if (!result.ok) return result.response;

  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1"));
  const perPage = Math.min(100, parseInt(searchParams.get("perPage") ?? "20"));
  const status = searchParams.get("status") ?? undefined;
  const suiteId = searchParams.get("suiteId") ?? undefined;

  const [executions, total] = await Promise.all([
    db.execution.findMany({
      where: {
        projectId,
        ...(status && { status: status as any }),
        ...(suiteId && { suiteId }),
      },
      include: {
        suite: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: perPage,
      skip: (page - 1) * perPage,
    }),
    db.execution.count({
      where: {
        projectId,
        ...(status && { status: status as any }),
        ...(suiteId && { suiteId }),
      },
    }),
  ]);

  return NextResponse.json({
    data: executions,
    meta: { total, page, perPage, pages: Math.ceil(total / perPage) },
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const { projectId, suiteId, browser, metadata } = parsed.data;

  const orgId = await getProjectOrg(projectId);
  if (!orgId) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const result = await requireOrgAccess(req, orgId, "MEMBER");
  if (!result.ok) return result.response;

  if (suiteId) {
    const suite = await db.suite.findFirst({ where: { id: suiteId, projectId } });
    if (!suite) return NextResponse.json({ error: "Suite not found" }, { status: 404 });
  }

  const execution = await db.execution.create({
    data: {
      projectId,
      suiteId,
      browser,
      metadata,
      status: "PENDING",
      triggeredBy: "MANUAL",
    },
  });

  return NextResponse.json({ data: execution }, { status: 201 });
}
