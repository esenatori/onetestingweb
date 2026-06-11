import type {
  User,
  Organization,
  OrganizationMember,
  Project,
  Suite,
  Execution,
  ExecutionLog,
  Artifact,
  TestResult,
  Schedule,
  ApiKey,
  ExecutionStatus,
  Browser,
  MemberRole,
  Plan,
  LogLevel,
  ArtifactType,
  TestStatus,
  TriggerType,
} from "@prisma/client";

// ─── Re-exports ───────────────────────────────────────────────────────────────

export type {
  User,
  Organization,
  OrganizationMember,
  Project,
  Suite,
  Execution,
  ExecutionLog,
  Artifact,
  TestResult,
  Schedule,
  ApiKey,
  ExecutionStatus,
  Browser,
  MemberRole,
  Plan,
  LogLevel,
  ArtifactType,
  TestStatus,
  TriggerType,
};

// ─── Enriched types ───────────────────────────────────────────────────────────

export type ProjectWithStats = Project & {
  _count: {
    suites: number;
    executions: number;
  };
  lastExecution?: Execution | null;
};

export type SuiteWithStats = Suite & {
  _count: {
    executions: number;
  };
  lastExecution?: Execution | null;
};

export type ExecutionWithDetails = Execution & {
  suite?: Suite | null;
  project: Project;
  testResults: TestResult[];
  artifacts: Artifact[];
  logs?: ExecutionLog[];
};

export type ExecutionSummary = Pick<
  Execution,
  | "id"
  | "status"
  | "browser"
  | "triggeredBy"
  | "startedAt"
  | "completedAt"
  | "duration"
  | "totalTests"
  | "passedTests"
  | "failedTests"
  | "skippedTests"
  | "flakyTests"
  | "createdAt"
> & {
  suite?: Pick<Suite, "id" | "name"> | null;
};

// ─── API Request/Response types ───────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  meta?: {
    total?: number;
    page?: number;
    perPage?: number;
  };
}

export interface ApiError {
  error: string;
  code?: string;
  details?: unknown;
}

export interface PaginationParams {
  page?: number;
  perPage?: number;
}

// ─── API: Create Execution ────────────────────────────────────────────────────

export interface CreateExecutionInput {
  projectId: string;
  suiteId?: string;
  browser?: Browser;
  metadata?: Record<string, unknown>;
}

// ─── Internal API: Worker callbacks ──────────────────────────────────────────

export interface WorkerStartPayload {
  workerId: string;
  startedAt: string; // ISO 8601
}

export interface WorkerLogPayload {
  level: LogLevel;
  message: string;
  timestamp?: string;
  metadata?: Record<string, unknown>;
}

export interface WorkerUploadPayload {
  type: ArtifactType;
  name: string;
  mimeType: string;
  size: number;
  testName?: string;
}

export interface WorkerCompletePayload {
  completedAt: string;
  duration: number;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  skippedTests: number;
  flakyTests?: number;
  testResults: WorkerTestResult[];
}

export interface WorkerFailPayload {
  error: string;
  completedAt?: string;
}

export interface WorkerTestResult {
  name: string;
  suiteName?: string;
  status: TestStatus;
  duration: number;
  error?: string;
  stackTrace?: string;
  retries?: number;
  filePath?: string;
  line?: number;
}

// ─── Dashboard metrics ────────────────────────────────────────────────────────

export interface DashboardMetrics {
  totalProjects: number;
  totalExecutions: number;
  passRate: number;
  avgDuration: number;
  executionsByDay: ExecutionsByDay[];
  recentExecutions: ExecutionSummary[];
  statusBreakdown: StatusBreakdown[];
}

export interface ExecutionsByDay {
  date: string;
  passed: number;
  failed: number;
  total: number;
}

export interface StatusBreakdown {
  status: ExecutionStatus;
  count: number;
}

export interface ProjectMetrics {
  totalSuites: number;
  totalExecutions: number;
  passRate: number;
  avgDuration: number;
  executionsByDay: ExecutionsByDay[];
  topFailingSuites: Array<{ suite: Suite; failRate: number }>;
}

// ─── Auth context ─────────────────────────────────────────────────────────────

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

export interface AuthSession {
  user: AuthUser;
  session: {
    id: string;
    token: string;
    expiresAt: Date;
  };
}
