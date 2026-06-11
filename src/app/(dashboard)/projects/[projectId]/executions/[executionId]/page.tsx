import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { ExecutionStatusBadge } from "@/components/executions/execution-status-badge";
import { getDownloadUrl } from "@/lib/r2";
import { formatMs, calcPassRate } from "@/lib/utils";
import { format } from "date-fns";
import {
  CheckCircle2,
  XCircle,
  SkipForward,
  Clock,
  Monitor,
  Image,
  Video,
  FileText,
} from "lucide-react";
import type { ArtifactType } from "@prisma/client";

interface Props {
  params: Promise<{ projectId: string; executionId: string }>;
}

const ARTIFACT_ICONS: Record<ArtifactType, typeof Image> = {
  SCREENSHOT: Image,
  VIDEO: Video,
  TRACE: FileText,
  REPORT: FileText,
};

export default async function ExecutionPage({ params }: Props) {
  const { projectId, executionId } = await params;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const execution = await db.execution.findUnique({
    where: { id: executionId },
    include: {
      project: true,
      suite: true,
      testResults: { orderBy: { status: "asc" } },
      artifacts: { orderBy: { createdAt: "asc" } },
      logs: { orderBy: { timestamp: "asc" }, take: 1000 },
    },
  });

  if (!execution || execution.projectId !== projectId) notFound();

  const membership = await db.organizationMember.findUnique({
    where: {
      userId_organizationId: {
        userId: session.user.id,
        organizationId: execution.project.organizationId,
      },
    },
  });
  if (!membership) redirect("/");

  const artifactsWithUrls = await Promise.all(
    execution.artifacts.map(async (a) => ({
      ...a,
      url: await getDownloadUrl(a.r2Key),
    })),
  );

  const passRate = calcPassRate(execution.passedTests, execution.totalTests);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Breadcrumb & header */}
      <div>
        <nav className="text-sm text-muted-foreground mb-1">
          <Link href="/projects" className="hover:underline">Projects</Link>
          {" / "}
          <Link href={`/projects/${projectId}`} className="hover:underline">
            {execution.project.name}
          </Link>
          {" / "}
          <span>Execution</span>
        </nav>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">
            {execution.suite?.name ?? "Full run"}
          </h1>
          <ExecutionStatusBadge status={execution.status} />
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          {format(execution.createdAt, "PPpp")} ·{" "}
          {execution.browser.toLowerCase()} ·{" "}
          <span className="font-mono text-xs">{execution.id}</span>
        </p>
      </div>

      {/* Summary bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Passed", value: execution.passedTests, icon: CheckCircle2, color: "text-emerald-600" },
          { label: "Failed", value: execution.failedTests, icon: XCircle, color: "text-destructive" },
          { label: "Skipped", value: execution.skippedTests, icon: SkipForward, color: "text-muted-foreground" },
          { label: "Duration", value: execution.duration ? formatMs(execution.duration) : "—", icon: Clock, color: "text-foreground" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-card border rounded-xl p-4 flex items-center gap-3">
            <Icon className={`w-5 h-5 ${color}`} />
            <div>
              <p className="text-xl font-bold">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {execution.error && (
        <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-4">
          <p className="text-sm font-medium text-destructive mb-1">Error</p>
          <pre className="text-xs text-destructive/80 whitespace-pre-wrap font-mono">
            {execution.error}
          </pre>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Test Results */}
        <div className="lg:col-span-2 bg-card border rounded-xl">
          <div className="px-5 py-4 border-b">
            <h2 className="font-semibold">
              Test Results ({execution.totalTests})
            </h2>
          </div>
          <div className="divide-y max-h-[500px] overflow-y-auto">
            {execution.testResults.length === 0 && (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                No test results reported.
              </p>
            )}
            {execution.testResults.map((test) => (
              <div key={test.id} className="px-5 py-3">
                <div className="flex items-center gap-2">
                  {test.status === "PASSED" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : test.status === "FAILED" ? (
                    <XCircle className="w-4 h-4 text-destructive shrink-0" />
                  ) : (
                    <SkipForward className="w-4 h-4 text-muted-foreground shrink-0" />
                  )}
                  <p className="text-sm flex-1 truncate">{test.name}</p>
                  <span className="text-xs text-muted-foreground shrink-0">
                    {formatMs(test.duration)}
                  </span>
                </div>
                {test.error && (
                  <pre className="mt-2 ml-6 text-xs text-destructive/80 bg-destructive/5 rounded p-2 overflow-x-auto">
                    {test.error}
                  </pre>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right column: Artifacts + Logs */}
        <div className="space-y-4">
          {/* Artifacts */}
          <div className="bg-card border rounded-xl">
            <div className="px-4 py-3 border-b">
              <h2 className="font-semibold text-sm">Artifacts ({artifactsWithUrls.length})</h2>
            </div>
            <div className="divide-y">
              {artifactsWithUrls.length === 0 && (
                <p className="px-4 py-4 text-xs text-center text-muted-foreground">
                  No artifacts
                </p>
              )}
              {artifactsWithUrls.map((artifact) => {
                const Icon = ARTIFACT_ICONS[artifact.type];
                return (
                  <a
                    key={artifact.id}
                    href={artifact.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-muted/50 transition-colors"
                  >
                    <Icon className="w-4 h-4 text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">{artifact.name}</p>
                      {artifact.testName && (
                        <p className="text-xs text-muted-foreground truncate">
                          {artifact.testName}
                        </p>
                      )}
                    </div>
                  </a>
                );
              })}
            </div>
          </div>

          {/* Logs preview */}
          <div className="bg-card border rounded-xl">
            <div className="px-4 py-3 border-b">
              <h2 className="font-semibold text-sm">
                Logs ({execution.logs.length})
              </h2>
            </div>
            <div className="p-3 max-h-72 overflow-y-auto">
              {execution.logs.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">No logs</p>
              ) : (
                <pre className="text-xs font-mono space-y-0.5">
                  {execution.logs.map((log) => (
                    <div
                      key={log.id}
                      className={
                        log.level === "ERROR"
                          ? "text-destructive"
                          : log.level === "WARN"
                          ? "text-amber-600"
                          : "text-foreground/70"
                      }
                    >
                      <span className="text-muted-foreground">
                        {format(log.timestamp, "HH:mm:ss.SSS")}{" "}
                      </span>
                      {log.message}
                    </div>
                  ))}
                </pre>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
