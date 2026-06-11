import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { StatsCard } from "@/components/dashboard/stats-card";
import { ExecutionStatusBadge } from "@/components/executions/execution-status-badge";
import { formatMs, calcPassRate } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import {
  FolderOpen,
  PlayCircle,
  CheckCircle2,
  Clock,
} from "lucide-react";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const membership = await db.organizationMember.findFirst({
    where: { userId: session.user.id },
    include: { organization: true },
  });
  if (!membership) redirect("/onboarding");

  const orgId = membership.organizationId;

  const [projectCount, executions, totalTests] = await Promise.all([
    db.project.count({ where: { organizationId: orgId } }),
    db.execution.findMany({
      where: { project: { organizationId: orgId } },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { suite: { select: { id: true, name: true } }, project: { select: { id: true, name: true } } },
    }),
    db.execution.aggregate({
      where: { project: { organizationId: orgId } },
      _sum: { totalTests: true, passedTests: true },
    }),
  ]);

  const total = totalTests._sum.totalTests ?? 0;
  const passed = totalTests._sum.passedTests ?? 0;
  const passRate = calcPassRate(passed, total);
  const running = executions.filter((e) => e.status === "RUNNING").length;

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-0.5">
          {membership.organization.name}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Projects"
          value={projectCount}
          icon={FolderOpen}
        />
        <StatsCard
          title="Total Executions"
          value={executions.length}
          icon={PlayCircle}
        />
        <StatsCard
          title="Pass Rate"
          value={`${passRate}%`}
          icon={CheckCircle2}
          iconColor={passRate >= 80 ? "text-emerald-600" : "text-destructive"}
        />
        <StatsCard
          title="Running Now"
          value={running}
          icon={Clock}
          iconColor={running > 0 ? "text-amber-600" : "text-muted-foreground"}
        />
      </div>

      {/* Recent Executions */}
      <div className="bg-card border rounded-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h2 className="font-semibold">Recent Executions</h2>
          <Link
            href="/executions"
            className="text-sm text-primary hover:underline"
          >
            View all
          </Link>
        </div>
        <div className="divide-y">
          {executions.length === 0 && (
            <p className="px-5 py-8 text-center text-muted-foreground text-sm">
              No executions yet.{" "}
              <Link href="/projects" className="text-primary hover:underline">
                Create a project
              </Link>{" "}
              to get started.
            </p>
          )}
          {executions.map((ex) => (
            <Link
              key={ex.id}
              href={`/projects/${ex.projectId}/executions/${ex.id}`}
              className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/50 transition-colors"
            >
              <ExecutionStatusBadge status={ex.status} size="sm" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {ex.suite?.name ?? "All suites"} — {ex.project.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {ex.browser.toLowerCase()} ·{" "}
                  {formatDistanceToNow(ex.createdAt, { addSuffix: true })}
                </p>
              </div>
              <div className="text-right shrink-0">
                {ex.totalTests > 0 && (
                  <p className="text-sm">
                    <span className="text-emerald-600">{ex.passedTests}</span>
                    {" / "}
                    {ex.totalTests}
                  </p>
                )}
                {ex.duration && (
                  <p className="text-xs text-muted-foreground">
                    {formatMs(ex.duration)}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
