import { auth } from "./auth";
import { db } from "./db";
import { isWorkerToken } from "./permissions";
import type { MemberRole } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

export type RouteContext = {
  user: { id: string; email: string; name: string };
  orgRole: MemberRole;
  organizationId: string;
};

// ─── Resolve the user's organization membership ───────────────────────────────

export async function requireAuth(
  req: NextRequest,
): Promise<
  | { ok: true; userId: string }
  | { ok: false; response: NextResponse }
> {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { ok: true, userId: session.user.id };
}

export async function requireOrgAccess(
  req: NextRequest,
  organizationId: string,
  minRole: MemberRole = "VIEWER",
): Promise<
  | { ok: true; ctx: RouteContext }
  | { ok: false; response: NextResponse }
> {
  const authResult = await requireAuth(req);
  if (!authResult.ok) return authResult;

  const membership = await db.organizationMember.findUnique({
    where: {
      userId_organizationId: {
        userId: authResult.userId,
        organizationId,
      },
    },
    include: { user: true },
  });

  if (!membership) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  const WEIGHTS: Record<MemberRole, number> = {
    OWNER: 100,
    ADMIN: 75,
    MEMBER: 50,
    VIEWER: 25,
  };

  if (WEIGHTS[membership.role] < WEIGHTS[minRole]) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return {
    ok: true,
    ctx: {
      user: membership.user,
      orgRole: membership.role,
      organizationId,
    },
  };
}

// ─── Internal routes (worker auth) ───────────────────────────────────────────

export function requireWorkerAuth(
  req: NextRequest,
): NextResponse | null {
  const auth = req.headers.get("authorization");
  if (!isWorkerToken(auth)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

// ─── Helper to get orgId from project ────────────────────────────────────────

export async function getProjectOrg(
  projectId: string,
): Promise<string | null> {
  const project = await db.project.findUnique({
    where: { id: projectId },
    select: { organizationId: true },
  });
  return project?.organizationId ?? null;
}
