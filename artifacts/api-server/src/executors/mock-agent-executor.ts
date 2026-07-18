import { newTraceId, newSpanId } from "../utils/telemetry";
import type {
  AgentEntity,
  CreateExecutionInput,
  ExecutorResult,
  IAgentExecutionProvider,
} from "../types";

/** Deterministic-ish pseudo cost derived from input length + risk weighting. */
function estimateCost(agent: AgentEntity, input: string): number {
  const base = 0.02 + input.length * 0.0015;
  const riskWeight =
    agent.riskLevel === "HIGH" ? 1.8 : agent.riskLevel === "MEDIUM" ? 1.3 : 1;
  return Math.round(base * riskWeight * 100) / 100;
}

/**
 * Simulates agent execution without any external AI call. Exposed behind the
 * IAgentExecutionProvider interface so real providers (OpenAI/Anthropic/Gemini/
 * LangGraph/CrewAI/AutoGen/MCP) can be swapped in without touching controllers,
 * services, or routes.
 */
export class MockAgentExecutor implements IAgentExecutionProvider {
  readonly name = "mock-simulator";

  async execute(
    agent: AgentEntity,
    input: CreateExecutionInput,
  ): Promise<ExecutorResult> {
    const duration = 120 + Math.floor(Math.random() * 400);
    const latency = 20 + Math.floor(Math.random() * 80);
    const tool = input.tool?.trim() || agent.authorizedTools[0] || "none";
    const action = input.action?.trim() || "process_task";
    const estimatedCost =
      input.estimatedCost !== undefined
        ? input.estimatedCost
        : estimateCost(agent, input.input);

    return {
      action,
      tool,
      input: input.input,
      estimatedCost,
      duration,
      latency,
      traceId: newTraceId(),
      spanId: newSpanId(),
    };
  }
}

export const agentExecutor: IAgentExecutionProvider = new MockAgentExecutor();
