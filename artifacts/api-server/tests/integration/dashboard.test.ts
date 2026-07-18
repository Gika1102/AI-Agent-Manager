import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import { createTestDatabase, type TestDatabase } from "../helpers/test-db.ts";

/**
 * Coverage of GET /api/dashboard: the aggregated summary shape plus the RBAC
 * paths. Every seeded role holds dashboard:read, so the 403 branch of the shared
 * requirePermission middleware is exercised in audit.test.ts (where a role
 * genuinely lacks the permission); here we assert the success shape and the 401
 * fail-closed path. Runs against a throwaway seeded SQLite database.
 */

let db: TestDatabase;
let server: Server;
let baseUrl: string;

async function getDashboard(userId?: string): Promise<{ status: number; json: any }> {
  const headers: Record<string, string> = {};
  if (userId !== undefined) headers["x-user-id"] = userId;
  const res = await fetch(`${baseUrl}/api/dashboard`, { headers });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

async function postExecution(body: unknown, userId: string): Promise<void> {
  await fetch(`${baseUrl}/api/executions`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-user-id": userId },
    body: JSON.stringify(body),
  });
}

before(async () => {
  db = createTestDatabase();
  const { default: app } = await import("../../src/app.ts");
  server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", () => resolve()));
  const { port } = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
  if (db) db.cleanup();
});

describe("GET /api/dashboard — summary shape", () => {
  it("returns the full aggregation shape for an authorized role", async () => {
    const { status, json } = await getDashboard("user-operator");
    assert.equal(status, 200);

    // Two agents are seeded.
    assert.equal(json.totalAgents, 2);
    assert.equal(typeof json.totalExecutions, "number");
    assert.equal(typeof json.allowedExecutions, "number");
    assert.equal(typeof json.blockedExecutions, "number");
    assert.equal(typeof json.approvalRequiredExecutions, "number");
    assert.equal(typeof json.totalEstimatedCost, "number");

    // executionsByStatus enumerates the three statuses.
    assert.ok(Array.isArray(json.executionsByStatus));
    const statuses = json.executionsByStatus.map((s: any) => s.status).sort();
    assert.deepEqual(statuses, ["BLOCKED", "COMPLETED", "PENDING_APPROVAL"]);

    // riskDistribution covers LOW/MEDIUM/HIGH; seeded agents are LOW + HIGH.
    assert.ok(Array.isArray(json.riskDistribution));
    const risk = Object.fromEntries(
      json.riskDistribution.map((r: any) => [r.riskLevel, r.count]),
    );
    assert.equal(risk.LOW, 1);
    assert.equal(risk.HIGH, 1);
    assert.equal(risk.MEDIUM, 0);

    assert.ok(Array.isArray(json.recentActivity));
    assert.ok(Array.isArray(json.costPerAgent));
    assert.ok(Array.isArray(json.costPerDepartment));
  });

  it("reflects executions in the aggregates after they are created", async () => {
    const before = await getDashboard("user-operator");

    await postExecution(
      {
        agentId: 1,
        input: "summarize the customer's last order status",
        tool: "CRM",
        estimatedCost: 0.25,
      },
      "user-operator",
    );

    const after = await getDashboard("user-operator");
    assert.equal(after.status, 200);
    assert.equal(after.json.totalExecutions, before.json.totalExecutions + 1);
    assert.equal(
      after.json.allowedExecutions,
      before.json.allowedExecutions + 1,
    );

    // recentActivity is capped at 10 and newest-first.
    assert.ok(after.json.recentActivity.length <= 10);
    assert.equal(after.json.recentActivity[0].agentId, 1);

    // Cost per agent / department now include the Customer Success agent.
    const supportAgent = after.json.costPerAgent.find((a: any) => a.agentId === 1);
    assert.ok(supportAgent);
    assert.equal(supportAgent.agentName, "Customer Support Agent");
    const support = after.json.costPerDepartment.find(
      (d: any) => d.department === "Customer Success",
    );
    assert.ok(support);
  });
});

describe("GET /api/dashboard — RBAC (fail closed)", () => {
  it("401 when the acting user cannot be resolved", async () => {
    const { status, json } = await getDashboard("user-does-not-exist");
    assert.equal(status, 401);
    assert.equal(json.status, 401);
  });

  it("200 for the lowest-privilege role that holds dashboard:read (VIEWER)", async () => {
    const { status } = await getDashboard("user-viewer");
    assert.equal(status, 200);
  });
});
