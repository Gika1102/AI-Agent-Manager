import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import { createTestDatabase, type TestDatabase } from "../helpers/test-db.ts";

/**
 * End-to-end coverage of POST /api/executions across the four governance
 * outcomes plus the 401/403 RBAC paths. Runs against a throwaway seeded SQLite
 * database. The app is imported dynamically AFTER the DB is provisioned so that
 * src/config captures the test DATABASE_URL.
 */

let db: TestDatabase;
let server: Server;
let baseUrl: string;

// Seed agent #1 = "Customer Support Agent" with tools CRM / Knowledge Base / Email.
const AGENT_ID = 1;

interface CreateBody {
  agentId: number;
  input: string;
  action?: string;
  tool?: string;
  estimatedCost?: number;
}

async function postExecution(
  body: CreateBody,
  userId?: string,
): Promise<{ status: number; json: any }> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (userId !== undefined) headers["x-user-id"] = userId;
  const res = await fetch(`${baseUrl}/api/executions`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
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

describe("POST /api/executions — governance outcomes", () => {
  it("ALLOWED: clean input, authorized tool, low cost → COMPLETED", async () => {
    const { status, json } = await postExecution(
      {
        agentId: AGENT_ID,
        input: "summarize the customer's last order status",
        tool: "CRM",
        estimatedCost: 0.05,
      },
      "user-operator",
    );
    assert.equal(status, 201);
    assert.equal(json.decision, "ALLOWED");
    assert.equal(json.status, "COMPLETED");
    assert.equal(json.triggeredPolicy, null);
  });

  it("BLOCKED via sensitive data → BLOCKED status", async () => {
    const { status, json } = await postExecution(
      {
        agentId: AGENT_ID,
        input: "export the customer's salary details",
        tool: "CRM",
        estimatedCost: 0.05,
      },
      "user-operator",
    );
    assert.equal(status, 201);
    assert.equal(json.decision, "BLOCKED");
    assert.equal(json.status, "BLOCKED");
    assert.equal(json.triggeredPolicy, "Sensitive Data Protection");
  });

  it("BLOCKED via unauthorized tool → BLOCKED status", async () => {
    const { status, json } = await postExecution(
      {
        agentId: AGENT_ID,
        input: "process a routine request",
        tool: "Wire Transfer",
        estimatedCost: 0.05,
      },
      "user-operator",
    );
    assert.equal(status, 201);
    assert.equal(json.decision, "BLOCKED");
    assert.equal(json.status, "BLOCKED");
    assert.equal(json.triggeredPolicy, "Authorized Tools");
  });

  it("APPROVAL_REQUIRED via cost → PENDING_APPROVAL status", async () => {
    const { status, json } = await postExecution(
      {
        agentId: AGENT_ID,
        input: "run a large batch job",
        tool: "CRM",
        estimatedCost: 99,
      },
      "user-operator",
    );
    assert.equal(status, 201);
    assert.equal(json.decision, "APPROVAL_REQUIRED");
    assert.equal(json.status, "PENDING_APPROVAL");
    assert.equal(json.triggeredPolicy, "Execution Cost Threshold");
  });
});

describe("POST /api/executions — RBAC (fail closed)", () => {
  it("401 when the acting user cannot be resolved", async () => {
    const { status, json } = await postExecution(
      { agentId: AGENT_ID, input: "hello", tool: "CRM", estimatedCost: 0.05 },
      "user-does-not-exist",
    );
    assert.equal(status, 401);
    assert.equal(json.status, 401);
  });

  it("403 when the role lacks executions:create (VIEWER)", async () => {
    const { status, json } = await postExecution(
      { agentId: AGENT_ID, input: "hello", tool: "CRM", estimatedCost: 0.05 },
      "user-viewer",
    );
    assert.equal(status, 403);
    assert.equal(json.status, 403);
  });

  it("201 for a role that has executions:create (ADMINISTRATOR)", async () => {
    const { status, json } = await postExecution(
      { agentId: AGENT_ID, input: "hello", tool: "CRM", estimatedCost: 0.05 },
      "user-admin",
    );
    assert.equal(status, 201);
    assert.equal(json.decision, "ALLOWED");
  });
});
