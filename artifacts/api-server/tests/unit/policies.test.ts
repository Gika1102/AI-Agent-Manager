import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { SensitiveDataPolicy } from "../../src/policies/sensitive-data.policy";
import { CostPolicy } from "../../src/policies/cost.policy";
import { AuthorizedToolPolicy } from "../../src/policies/authorized-tool.policy";
import { config } from "../../src/config";
import { Decision, PolicyType } from "../../src/enums";
import type { AgentEntity, PolicyContext } from "../../src/types";

function makeAgent(overrides: Partial<AgentEntity> = {}): AgentEntity {
  return {
    id: 1,
    name: "Test Agent",
    owner: "Owner",
    description: "",
    model: "gpt-4o-mini",
    version: "1.0.0",
    riskLevel: "LOW",
    status: "ACTIVE",
    authorizedTools: ["CRM", "Knowledge Base", "Email"],
    environment: "production",
    dependencies: [],
    businessArea: "General",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function makeContext(overrides: Partial<PolicyContext> = {}): PolicyContext {
  return {
    agent: makeAgent(),
    input: "summarize the latest support ticket",
    action: "process_task",
    tool: "CRM",
    estimatedCost: 0.05,
    ...overrides,
  };
}

describe("SensitiveDataPolicy", () => {
  const policy = new SensitiveDataPolicy();

  it("has the SENSITIVE_DATA type", () => {
    assert.equal(policy.type, PolicyType.SENSITIVE_DATA);
  });

  it("returns null for clean input", () => {
    assert.equal(policy.evaluate(makeContext()), null);
  });

  it("blocks when a sensitive keyword appears in the input", () => {
    const result = policy.evaluate(
      makeContext({ input: "export the employee salary sheet" }),
    );
    assert.ok(result);
    assert.equal(result.decision, Decision.BLOCKED);
    assert.match(result.reason, /salary/);
  });

  it("matches case-insensitively", () => {
    const result = policy.evaluate(makeContext({ input: "Show me the CPF" }));
    assert.ok(result);
    assert.equal(result.decision, Decision.BLOCKED);
  });

  it("also inspects the action field", () => {
    const result = policy.evaluate(
      makeContext({ input: "clean text", action: "generate financial report" }),
    );
    assert.ok(result);
    assert.equal(result.decision, Decision.BLOCKED);
  });
});

describe("CostPolicy", () => {
  const policy = new CostPolicy();
  const limit = config.executionCostLimit;

  it("has the COST type", () => {
    assert.equal(policy.type, PolicyType.COST);
  });

  it("allows cost at or below the configured limit", () => {
    assert.equal(policy.evaluate(makeContext({ estimatedCost: limit })), null);
    assert.equal(
      policy.evaluate(makeContext({ estimatedCost: limit - 0.01 })),
      null,
    );
  });

  it("requires approval when cost exceeds the limit", () => {
    const result = policy.evaluate(
      makeContext({ estimatedCost: limit + 5 }),
    );
    assert.ok(result);
    assert.equal(result.decision, Decision.APPROVAL_REQUIRED);
    assert.match(result.reason, /exceeds/i);
  });
});

describe("AuthorizedToolPolicy", () => {
  const policy = new AuthorizedToolPolicy();

  it("has the AUTHORIZED_TOOLS type", () => {
    assert.equal(policy.type, PolicyType.AUTHORIZED_TOOLS);
  });

  it("allows a tool on the agent's authorized list", () => {
    assert.equal(policy.evaluate(makeContext({ tool: "CRM" })), null);
  });

  it("allows regardless of case / surrounding whitespace", () => {
    assert.equal(policy.evaluate(makeContext({ tool: "  crm  " })), null);
  });

  it("returns null when no tool is requested", () => {
    assert.equal(policy.evaluate(makeContext({ tool: "" })), null);
  });

  it("blocks a tool outside the authorized list", () => {
    const result = policy.evaluate(makeContext({ tool: "Payments API" }));
    assert.ok(result);
    assert.equal(result.decision, Decision.BLOCKED);
    assert.match(result.reason, /Payments API/);
  });
});
