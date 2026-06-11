import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { ExecutionStatusBadge } from "@/components/executions/execution-status-badge";
import { StatsCard } from "@/components/dashboard/stats-card";
import { formatMs, calcPassRate } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { Plus, PlayCircle, CheckCircle2, Clock, Layers } from "lucide-react";

interface Props {
  params: Promise<{ projectId: string }>;
}

export default async function ProjectPage({ params }: Props) {
  const { projectId } = await params;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const project = await db.project.findUnique({
    where: { id: projectId },
    include: {
      _count: { select: { suites: true, executions: true } },
    },
  });

  if (!project) notFound();

  const membership = await db.organizationMember.findUnique({
    where: {
      userId_organizationId: {
        userId: session.user.id,
        organizationId: project.organizationId,
      },
    },
  });
  if (!membership) redirect("/");

  const [suites, recentExecutions, stats] = await Promise.all([
    db.suite.findMany({
      where: { projectId },
      include: { _count: { select: { executions: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    db.execution.findMany({
      where: { projectId },
      include: { suite: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    db.execution.aggregate({
      where: { projectId },
      _sum: { totalTests: true, passedTests: true, duration: true },
      _count: { id: true },
    }),
  ]);

  const passRate = calcPassRate(
    stats._sum.passedTests ?? 0,
    stats._sum.totalTests ?? 0,
  );
  const avgDuration =
    stats._count.id > 0
      ? Math.round((stats._sum.duration ?? 0) / stats._count.id)
      : 0;

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <nav className="text-sm text-muted-foreground mb-1">
            <Link href="/projects" className="hover:underline">Projects</Link>
            {" / "}
            <span>{project.name}</span>
          </nav>
          <h1 className="text-2xl font-bold">{project.name}</h1>
          {project.description && (
            <p className="text-muted-foreground text-sm mt-0.5">{project.description}</p>
          )}
        </div>
        <Link
          href={`/projects/${projectId}/executions`}
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium hover:opacity-90 transition"
        >
          <PlayCircle className="w-4 h-4" />
          Run suite
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard title="Suites" value={project._count.suites} icon={Layers} />
        <StatsCard title="Total Runs" value={project._count.executions} icon={PlayCircle} />
        <StatsCard title="Pass Rate" value={`${passRate}%`} icon={CheckCircle2} />
        <StatsCard title="Avg Duration" value={avgDuration ? formatMs(avgDuration) : "—"} icon={Clock} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Suites */}
        <div className="bg-card border rounded-xl">
          <div className="flex items-center justify-between px-5 py-4 border-b">
            <h2 className="font-semibold">Suites</h2>
            <Link
              href={`/projects/${projectId}/suites`}
              className="text-sm text-primary hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="divide-y">
            {suites.length === 0 && (
              <p className="px-5 py-6 text-sm text-center text-muted-foreground">
                No suites yet.{" "}
                <Link href={`/projects/${projectId}/suites/new`} className="text-primary hover:underline">
                  Add one
                </Link>
              </p>
            )}
            {suites.map((suite) => (
              <Link
                key={suite.id}
                href={`/projects/${projectId}/suites/${suite.id}`}
                className="flex items-center gap-3 px-5 py-3 hover:bg-muted/50 transition-colors"
              >
                <Layers className="w-4 h-4 text-muted-foreground shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{suite.name}</p>
                  {suite.filePath && (
                    <p className="text-xs text-muted-foreground truncate">{suite.filePath}</p>
                  )}
                </div>
                <span className="text-xs text-muted-foreground shrink-0">
                  {suite._count.executions} runs
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Executions */}
        <div className="bg-card border rounded-xl">
          <div className="flex items-center justify-between px-5 py-4 border-b">
            <h2 className="font-semibold">Recent Executions</h2>
            <Link
              href={`/projects/${projectId}/executions`}
              className="text-sm text-primary hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="divide-y">
            {recentExecutions.length === 0 && (
              <p className="px-5 py-6 text-sm text-center text-muted-foreground">
                No executions yet.
              </p>
            )}
            {recentExecutions.map((ex) => (
              <Link
                key={ex.id}
                href={`/projects/${projectId}/executions/${ex.id}`}
                className="flex items-center gap-3 px-5 py-3 hover:bg-muted/50 transition-colors"
              >
                <ExecutionStatusBadge status={ex.status} size="sm" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate">{ex.suite?.name ?? "All suites"}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDistanceToNow(ex.createdAt, { addSuffix: true })}
                  </p>
                </div>
                {ex.totalTests > 0 && (
                  <span className="text-xs text-muted-foreground shrink-0">
                    {ex.passedTests}/{ex.totalTests}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
