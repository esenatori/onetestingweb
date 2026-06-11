import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/api";
import { slugify } from "@/lib/utils";

const createSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  organizationId: z.string().cuid(),
  repoUrl: z.string().url().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const organizationId = searchParams.get("organizationId");
  if (!organizationId) {
    return NextResponse.json({ error: "organizationId required" }, { status: 400 });
  }

  const membership = await db.organizationMember.findUnique({
    where: { userId_organizationId: { userId: auth.userId, organizationId } },
  });
  if (!membership) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const projects = await db.project.findMany({
    where: { organizationId },
    include: {
      _count: { select: { suites: true, executions: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ data: projects });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const { name, description, organizationId, repoUrl } = parsed.data;

  const membership = await db.organizationMember.findUnique({
    where: { userId_organizationId: { userId: auth.userId, organizationId } },
  });
  if (!membership || !["OWNER", "ADMIN", "MEMBER"].includes(membership.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const slug = slugify(name);
  const existing = await db.project.findUnique({
    where: { organizationId_slug: { organizationId, slug } },
  });
  const finalSlug = existing ? `${slug}-${Date.now()}` : slug;

  const project = await db.project.create({
    data: { name, description, organizationId, slug: finalSlug, repoUrl },
  });

  return NextResponse.json({ data: project }, { status: 201 });
}
