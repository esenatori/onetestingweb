import type { MemberRole } from "@prisma/client";

// ─── Role hierarchy ───────────────────────────────────────────────────────────

const ROLE_WEIGHTS: Record<MemberRole, number> = {
  OWNER: 100,
  ADMIN: 75,
  MEMBER: 50,
  VIEWER: 25,
};

export function hasRole(
  userRole: MemberRole,
  requiredRole: MemberRole,
): boolean {
  return ROLE_WEIGHTS[userRole] >= ROLE_WEIGHTS[requiredRole];
}

// ─── Permission matrix ────────────────────────────────────────────────────────

export const Permissions = {
  // Projects
  project: {
    create: (role: MemberRole) => hasRole(role, "MEMBER"),
    read: (role: MemberRole) => hasRole(role, "VIEWER"),
    update: (role: MemberRole) => hasRole(role, "ADMIN"),
    delete: (role: MemberRole) => hasRole(role, "OWNER"),
  },
  // Suites
  suite: {
    create: (role: MemberRole) => hasRole(role, "MEMBER"),
    read: (role: MemberRole) => hasRole(role, "VIEWER"),
    update: (role: MemberRole) => hasRole(role, "MEMBER"),
    delete: (role: MemberRole) => hasRole(role, "ADMIN"),
  },
  // Executions
  execution: {
    create: (role: MemberRole) => hasRole(role, "MEMBER"),
    read: (role: MemberRole) => hasRole(role, "VIEWER"),
    cancel: (role: MemberRole) => hasRole(role, "MEMBER"),
  },
  // API Keys
  apiKey: {
    create: (role: MemberRole) => hasRole(role, "ADMIN"),
    read: (role: MemberRole) => hasRole(role, "ADMIN"),
    delete: (role: MemberRole) => hasRole(role, "ADMIN"),
  },
  // Team
  team: {
    invite: (role: MemberRole) => hasRole(role, "ADMIN"),
    remove: (role: MemberRole) => hasRole(role, "ADMIN"),
    changeRole: (role: MemberRole) => hasRole(role, "OWNER"),
  },
} as const;

// ─── API Key scopes ───────────────────────────────────────────────────────────

export const API_SCOPES = [
  "executions:read",
  "executions:write",
  "executions:cancel",
  "projects:read",
  "suites:read",
  "artifacts:read",
] as const;

export type ApiScope = (typeof API_SCOPES)[number];

export function hasScope(keyScopes: string[], required: ApiScope): boolean {
  return keyScopes.includes(required) || keyScopes.includes("*");
}

// ─── Worker token ─────────────────────────────────────────────────────────────

export function isWorkerToken(authHeader: string | null): boolean {
  if (!authHeader) return false;
  const token = authHeader.replace("Bearer ", "");
  return token === process.env.WORKER_SECRET;
}
