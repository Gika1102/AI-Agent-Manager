import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import { createTestDatabase, type TestDatabase } from "../helpers/test-db.ts";

/**
 * End-to-end coverage of the governed kill-switch: PATCH /api/agents/:id/status.
 * Asserts the RBAC gating (agents:control), the audit trail
 * (AGENT_STATUS_CHANGED), validation / not-found handling, and that a
 * SUSPENDED or KILLED agent fails closed at execution time. Runs against a
 * throwaway seeded SQLite database. The app is imported dynamically AFTER the DB
 * is provisioned so that src/config captures the test DATABASE_URL.
 */

let db: TestDatabase;
let server: Server;
let baseUrl: string;

// Seed agent #1 = "Customer Support Agent" (ACTIVE, tools CRM / Knowledge Base / Email).
const AGENT_ID = 1;

async function patchStatus(
  id: number | string,
  body: unknown,
  userId?: string,
): Promise<{ status: number; json: any }> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (userId !== undefined) headers["x-user-id"] = userId;
  const res = await fetch(`${baseUrl}/api/agents/${id}/status`, {
    method: "PATCH",
    headers,
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

async function postExecution(
  body: unknown,
  userId: string,
): Promise<{ status: number; json: any }> {
  const res = await fetch(`${baseUrl}/api/executions`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-user-id": userId },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

async function listAudit(userId: string): Promise<any[]> {
  const res = await fetch(`${baseUrl}/api/audit?limit=200`, {
    headers: { "x-user-id": userId },
  });
  return (await res.json().catch(() => [])) as any[];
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

describe("PATCH /api/agents/:id/status — RBAC (fail closed)", () => {
  it("403 when the role lacks agents:control (VIEWER)", async () => {
    const { status, json } = await patchStatus(
      AGENT_ID,
      { status: "SUSPENDED" },
      "user-viewer",
    );
    assert.equal(status, 403);
    assert.equal(json.status, 403);
  });

  it("401 when the acting user cannot be resolved", async () => {
    const { status, json } = await patchStatus(
      AGENT_ID,
      { status: "SUSPENDED" },
      "user-does-not-exist",
    );
    assert.equal(status, 401);
    assert.equal(json.status, 401);
  });
});

describe("PATCH /api/agents/:id/status — authorized roles change status + audit", () => {
  it("OPERATOR can SUSPEND and reactivate an agent from the inventory (agents:control) with audit", async () => {
    const suspend = await patchStatus(
      AGENT_ID,
      { status: "SUSPENDED", reason: "Operator incident response" },
      "user-operator",
    );
    assert.equal(suspend.status, 200);
    assert.equal(suspend.json.id, AGENT_ID);
    assert.equal(suspend.json.status, "SUSPENDED");

    const events = await listAudit("user-admin");
    const match = events.find(
      (e) =>
        e.action === "AGENT_STATUS_CHANGED" &&
        e.target.includes(`agent:${AGENT_ID}`) &&
        e.actor.includes("OPERATOR"),
    );
    assert.ok(match, "expected an AGENT_STATUS_CHANGED audit event by the operator");

    // Restore to ACTIVE so downstream tests start from a known state.
    const reactivate = await patchStatus(
      AGENT_ID,
      { status: "ACTIVE" },
      "user-operator",
    );
    assert.equal(reactivate.status, 200);
    assert.equal(reactivate.json.status, "ACTIVE");
  });

  it("SECURITY_ANALYST can SUSPEND an agent and an AGENT_STATUS_CHANGED audit event is written", async () => {
    const { status, json } = await patchStatus(
      AGENT_ID,
      { status: "SUSPENDED", reason: "Investigating anomalous activity" },
      "user-security",
    );
    assert.equal(status, 200);
    assert.equal(json.id, AGENT_ID);
    assert.equal(json.status, "SUSPENDED");

    const events = await listAudit("user-admin");
    const match = events.find(
      (e) =>
        e.action === "AGENT_STATUS_CHANGED" &&
        e.target.includes(`agent:${AGENT_ID}`) &&
        e.actor.includes("SECURITY_ANALYST"),
    );
    assert.ok(match, "expected an AGENT_STATUS_CHANGED audit event by the analyst");
  });

  it("ADMINISTRATOR can reactivate (SUSPENDED -> ACTIVE) and it is audited", async () => {
    const { status, json } = await patchStatus(
      AGENT_ID,
      { status: "ACTIVE" },
      "user-admin",
    );
    assert.equal(status, 200);
    assert.equal(json.status, "ACTIVE");

    const events = await listAudit("user-admin");
    const match = events.find(
      (e) =>
        e.action === "AGENT_STATUS_CHANGED" &&
        e.target.includes(`agent:${AGENT_ID}`) &&
        e.actor.includes("ADMINISTRATOR"),
    );
    assert.ok(match, "expected an AGENT_STATUS_CHANGED audit event by the admin");
  });
});

describe("PATCH /api/agents/:id/status — validation & not found", () => {
  it("400 when the status is invalid", async () => {
    const { status, json } = await patchStatus(
      AGENT_ID,
      { status: "PAUSED" },
      "user-admin",
    );
    assert.equal(status, 400);
    assert.equal(json.status, 400);
  });

  it("404 when the agent does not exist", async () => {
    const { status, json } = await patchStatus(
      999999,
      { status: "SUSPENDED" },
      "user-admin",
    );
    assert.equal(status, 404);
    assert.equal(json.status, 404);
  });
});

describe("Execution fails closed for a non-ACTIVE agent", () => {
  it("403 when the agent is SUSPENDED", async () => {
    const suspend = await patchStatus(
      AGENT_ID,
      { status: "SUSPENDED" },
      "user-admin",
    );
    assert.equal(suspend.status, 200);

    const { status, json } = await postExecution(
      { agentId: AGENT_ID, input: "hello", tool: "CRM", estimatedCost: 0.05 },
      "user-operator",
    );
    assert.equal(status, 403);
    assert.equal(json.status, 403);
    assert.match(String(json.message ?? json.error ?? ""), /SUSPENDED/);
  });

  it("403 when the agent is KILLED", async () => {
    const kill = await patchStatus(AGENT_ID, { status: "KILLED" }, "user-admin");
    assert.equal(kill.status, 200);

    const { status, json } = await postExecution(
      { agentId: AGENT_ID, input: "hello", tool: "CRM", estimatedCost: 0.05 },
      "user-operator",
    );
    assert.equal(status, 403);
    assert.equal(json.status, 403);
    assert.match(String(json.message ?? json.error ?? ""), /KILLED/);
  });
});
