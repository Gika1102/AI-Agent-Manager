import type {
  Agent as PrismaAgent,
  Execution as PrismaExecution,
  Policy as PrismaPolicy,
  AuditEvent as PrismaAuditEvent,
  User as PrismaUser,
  TestRecord as PrismaTestRecord,
  RefreshToken as PrismaRefreshToken,
} from "@prisma/client";
import type {
  Decision,
  ExecutionStatus,
  RiskLevel,
  AgentStatus,
  Role,
  Permission,
} from "../enums";

/** Domain view of an Agent with array fields deserialized. */
export interface AgentEntity
  extends Omit<PrismaAgent, "authorizedTools" | "dependencies"> {
  authorizedTools: string[];
  dependencies: string[];
}

export type ExecutionEntity = PrismaExecution;
export type PolicyEntity = PrismaPolicy;
export type AuditEventEntity = PrismaAuditEvent;
export type UserEntity = PrismaUser;
export type RefreshTokenEntity = PrismaRefreshToken;
export type TestRecordEntity = PrismaTestRecord;

/** The resolved acting identity for a request (from RBAC / auth middleware). */
export interface Actor {
  id: string;
  name: string;
  email: string;
  role: Role;
  department?: string;
}

/** Data required to create an execution (post-validation). */
export interface CreateExecutionInput {
  agentId: number;
  input: string;
  action?: string;
  tool?: string;
  estimatedCost?: number;
}

/** Output of the mock Agent Executor / provider layer. */
export interface ExecutorResult {
  action: string;
  tool: string;
  input: string;
  estimatedCost: number;
  duration: number;
  latency: number;
  traceId: string;
  spanId: string;
}

/** Context handed to every policy for evaluation. */
export interface PolicyContext {
  agent: AgentEntity;
  input: string;
  action: string;
  tool: string;
  estimatedCost: number;
}

/** Result returned by a single policy evaluation. */
export interface PolicyResult {
  decision: Decision;
  reason: string;
}

/**
 * Pluggable policy interface. New policies implement this and register with the
 * engine without any existing policy needing to change (open/closed principle).
 */
export interface IPolicy {
  readonly name: string;
  readonly type: string;
  /** Returns a non-ALLOWED result when the policy is triggered, else null. */
  evaluate(context: PolicyContext): PolicyResult | null;
}

/** Aggregated decision produced by the Policy Engine. */
export interface EngineDecision {
  decision: Decision;
  reason: string;
  triggeredPolicy: string | null;
}

/**
 * Provider interface for agent execution. The mock executor implements this;
 * real providers (OpenAI/Anthropic/Gemini/LangGraph/CrewAI/AutoGen/MCP) can be
 * added later without touching controllers or routes.
 */
export interface IAgentExecutionProvider {
  readonly name: string;
  execute(agent: AgentEntity, input: CreateExecutionInput): Promise<ExecutorResult>;
}

/** Repository contracts — the only modules that touch Prisma. */
export interface IAgentRepository {
  findAll(): Promise<AgentEntity[]>;
  findById(id: number): Promise<AgentEntity | null>;
  updateStatus(id: number, status: AgentStatus): Promise<AgentEntity>;
}

export interface IExecutionRepository {
  create(data: Omit<PrismaExecution, "id" | "timestamp">): Promise<ExecutionEntity>;
  update(
    id: number,
    data: Partial<Omit<PrismaExecution, "id" | "timestamp">>,
  ): Promise<ExecutionEntity>;
  findAll(limit?: number): Promise<ExecutionEntity[]>;
  findById(id: number): Promise<ExecutionEntity | null>;
  findByAgentId(agentId: number): Promise<ExecutionEntity[]>;
  countAll(): Promise<number>;
  groupByDecision(): Promise<Record<Decision, number>>;
  groupByStatus(): Promise<Record<ExecutionStatus, number>>;
  totalEstimatedCost(): Promise<number>;
}

export interface ITestRecordRepository {
  findAll(): Promise<TestRecordEntity[]>;
}

export interface IPolicyRepository {
  findAll(): Promise<PolicyEntity[]>;
  findEnabled(): Promise<PolicyEntity[]>;
}

export interface IAuditRepository {
  create(data: Omit<PrismaAuditEvent, "id" | "timestamp">): Promise<AuditEventEntity>;
  findAll(limit?: number): Promise<AuditEventEntity[]>;
}

/** Fields a caller may set when creating a user (id/timestamps are derived). */
export type CreateUserData = Omit<
  PrismaUser,
  "createdAt" | "updatedAt" | "lastLogin"
> & { lastLogin?: Date | null };

/** Fields a caller may update on a user. */
export type UpdateUserData = Partial<
  Pick<
    PrismaUser,
    "name" | "email" | "passwordHash" | "role" | "department" | "status"
  >
>;

export interface IUserRepository {
  findById(id: string): Promise<UserEntity | null>;
  findByEmail(email: string): Promise<UserEntity | null>;
  findAll(): Promise<UserEntity[]>;
  create(data: CreateUserData): Promise<UserEntity>;
  update(id: string, data: UpdateUserData): Promise<UserEntity>;
  delete(id: string): Promise<void>;
  updateLastLogin(id: string, when: Date): Promise<void>;
}

export interface IRefreshTokenRepository {
  create(data: {
    id: string;
    token: string;
    userId: string;
    expiresAt: Date;
  }): Promise<RefreshTokenEntity>;
  findByToken(token: string): Promise<RefreshTokenEntity | null>;
  revokeByToken(token: string): Promise<void>;
  revokeByUser(userId: string): Promise<void>;
  purgeExpired(now?: Date): Promise<number>;
}

/** RBAC permission matrix type. */
export type PermissionMatrix = Record<Role, Permission[]>;
