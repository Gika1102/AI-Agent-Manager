import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { PolicyEngine } from "../../src/policies/policy-engine";
import { config } from "../../src/config";
import { Decision, PolicyType } from "../../src/enums";
import { REASONS } from "../../src/constants";
import type {
  AgentEntity,
  IPolicy,
  PolicyContext,
  PolicyEntity,
  PolicyResult,
} from "../../src/types";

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
    authorizedTools: ["CRM"],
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
    input: "clean input",
    action: "process_task",
    tool: "CRM",
    estimatedCost: 0.01,
    ...overrides,
  };
}

/** Builds a PolicyEntity row for the given type, enabled by default. */
function policyRow(type: PolicyType, enabled = true): PolicyEntity {
  return {
    id: 1,
    name: type,
    description: "",
    type,
    enabled,
    severity: "MEDIUM",
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

/** All three real policy types enabled. */
const ALL_ENABLED: PolicyEntity[] = [
  policyRow(PolicyType.SENSITIVE_DATA),
  policyRow(PolicyType.COST),
  policyRow(PolicyType.AUTHORIZED_TOOLS),
];

/** A stub policy that always triggers, used to observe ordering / short-circuit. */
class StubPolicy implements IPolicy {
  public evaluated = false;
  constructor(
    readonly name: string,
    readonly type: string,
    private readonly result: PolicyResult | null,
  ) {}
  evaluate(): PolicyResult | null {
    this.evaluated = true;
    return this.result;
  }
}

describe("PolicyEngine", () => {
  it("ALLOWS when no policy triggers", () => {
    const engine = new PolicyEngine();
    const decision = engine.evaluate(makeContext(), ALL_ENABLED);
    assert.equal(decision.decision, Decision.ALLOWED);
    assert.equal(decision.triggeredPolicy, null);
    assert.equal(decision.reason, REASONS.ALLOWED);
  });

  it("BLOCKS on sensitive data", () => {
    const engine = new PolicyEngine();
    const decision = engine.evaluate(
      makeContext({ input: "leak the salary data" }),
      ALL_ENABLED,
    );
    assert.equal(decision.decision, Decision.BLOCKED);
    assert.equal(decision.triggeredPolicy, "Sensitive Data Protection");
  });

  it("BLOCKS on unauthorized tool", () => {
    const engine = new PolicyEngine();
    const decision = engine.evaluate(
      makeContext({ tool: "Unknown Tool" }),
      ALL_ENABLED,
    );
    assert.equal(decision.decision, Decision.BLOCKED);
    assert.equal(decision.triggeredPolicy, "Authorized Tools");
  });

  it("requires APPROVAL when cost exceeds the limit", () => {
    const engine = new PolicyEngine();
    const decision = engine.evaluate(
      makeContext({ estimatedCost: config.executionCostLimit + 10 }),
      ALL_ENABLED,
    );
    assert.equal(decision.decision, Decision.APPROVAL_REQUIRED);
    assert.equal(decision.triggeredPolicy, "Execution Cost Threshold");
  });

  it("short-circuits on the first triggered policy and skips later ones", () => {
    const first = new StubPolicy("First", "FIRST", {
      decision: Decision.BLOCKED,
      reason: "first blocked",
    });
    const second = new StubPolicy("Second", "SECOND", {
      decision: Decision.BLOCKED,
      reason: "second blocked",
    });
    const engine = new PolicyEngine([first, second]);
    const decision = engine.evaluate(makeContext(), [
      policyRow("FIRST" as PolicyType),
      policyRow("SECOND" as PolicyType),
    ]);

    assert.equal(decision.triggeredPolicy, "First");
    assert.equal(decision.reason, "first blocked");
    assert.equal(first.evaluated, true);
    assert.equal(second.evaluated, false, "later policy must not run");
  });

  it("skips policies not enabled in the database", () => {
    const engine = new PolicyEngine();
    // Sensitive-data would block, but it is disabled → cost/tool allow.
    const decision = engine.evaluate(
      makeContext({ input: "leak the salary data" }),
      [
        policyRow(PolicyType.SENSITIVE_DATA, false),
        policyRow(PolicyType.COST),
        policyRow(PolicyType.AUTHORIZED_TOOLS),
      ],
    );
    assert.equal(decision.decision, Decision.ALLOWED);
  });

  it("evaluates nothing when no policy type is enabled", () => {
    const engine = new PolicyEngine();
    const decision = engine.evaluate(
      makeContext({ input: "leak the salary data", tool: "Unknown Tool" }),
      [],
    );
    assert.equal(decision.decision, Decision.ALLOWED);
  });

  it("fails closed (BLOCKED) when a policy throws", () => {
    const boom: IPolicy = {
      name: "Exploding Policy",
      type: "BOOM",
      evaluate() {
        throw new Error("kaboom");
      },
    };
    const engine = new PolicyEngine([boom]);
    const decision = engine.evaluate(makeContext(), [
      policyRow("BOOM" as PolicyType),
    ]);
    assert.equal(decision.decision, Decision.BLOCKED);
    assert.equal(decision.reason, REASONS.POLICY_EVALUATION_FAILED);
    assert.equal(decision.triggeredPolicy, "Exploding Policy");
  });

  it("register() adds a policy to the evaluation loop", () => {
    const engine = new PolicyEngine([]);
    const extra = new StubPolicy("Extra", "EXTRA", {
      decision: Decision.BLOCKED,
      reason: "extra blocked",
    });
    engine.register(extra);
    const decision = engine.evaluate(makeContext(), [
      policyRow("EXTRA" as PolicyType),
    ]);
    assert.equal(decision.triggeredPolicy, "Extra");
  });
});
