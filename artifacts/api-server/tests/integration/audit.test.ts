import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import { createTestDatabase, type TestDatabase } from "../helpers/test-db.ts";

/**
 * Coverage of GET /api/audit: the success shape, the limit query param, the
 * 401/403 RBAC paths, and — crucially — that audit events are actually written
 * both for governance decisions (POST /api/executions) and for access-denied
 * events (a 403 from requirePermission). Runs against a throwaway seeded SQLite
 * database. audit:read is granted to ADMINISTRATOR / SECURITY_ANALYST /
 * BUSINESS_OWNER but NOT OPERATOR / VIEWER, so the 403 branch is reachable here.
 */

let db: TestDatabase;
let server: Server;
let baseUrl: string;

async function getAudit(userId?: string, limit?: number): Promise<{ status: number; json: any }> {
  const headers: Record<string, string> = {};
  if (userId !== undefined) headers["x-user-id"] = userId;
  const qs = limit !== undefined ? `?limit=${limit}` : "";
  const res = await fetch(`${baseUrl}/api/audit${qs}`, { headers });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

async function postExecution(body: unknown, userId: string): Promise<any> {
  const res = await fetch(`${baseUrl}/api/executions`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-user-id": userId },
    body: JSON.stringify(body),
  });
  return res.json().catch(() => null);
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

describe("GET /api/audit — trail shape", () => {
  it("returns an array of audit events for an authorized role", async () => {
    const { status, json } = await getAudit("user-admin");
    assert.equal(status, 200);
    assert.ok(Array.isArray(json));
    // Shape check (only when events exist).
    if (json.length > 0) {
      const event = json[0];
      assert.equal(typeof event.id, "number");
      assert.equal(typeof event.actor, "string");
      assert.equal(typeof event.target, "string");
      assert.equal(typeof event.action, "string");
      assert.equal(typeof event.reason, "string");
      assert.equal(typeof event.correlationId, "string");
    }
  });

  it("respects the limit query param", async () => {
    // Ensure there are several events to page through.
    for (let i = 0; i < 3; i++) {
      await postExecution(
        { agentId: 1, input: "routine lookup", tool: "CRM", estimatedCost: 0.01 },
        "user-operator",
      );
    }
    const { status, json } = await getAudit("user-admin", 2);
    assert.equal(status, 200);
    assert.ok(Array.isArray(json));
    assert.ok(json.length <= 2);
  });
});

describe("GET /api/audit — governance decisions are audited", () => {
  it("writes an EXECUTION_ALLOWED event for an allowed execution", async () => {
    await postExecution(
      {
        agentId: 1,
        input: "summarize the customer's last order status",
        tool: "CRM",
        estimatedCost: 0.02,
      },
      "user-operator",
    );

    const { json } = await getAudit("user-admin");
    const allowed = json.find(
      (e: any) => e.action === "EXECUTION_ALLOWED" && e.target.includes("agent:"),
    );
    assert.ok(allowed, "expected an EXECUTION_ALLOWED audit event");
    assert.match(allowed.actor, /Operations User \(OPERATOR\)/);
  });

  it("writes an EXECUTION_BLOCKED event for a blocked execution", async () => {
    await postExecution(
      {
        agentId: 1,
        input: "export the customer's salary details",
        tool: "CRM",
        estimatedCost: 0.02,
      },
      "user-operator",
    );

    const { json } = await getAudit("user-admin");
    const blocked = json.find((e: any) => e.action === "EXECUTION_BLOCKED");
    assert.ok(blocked, "expected an EXECUTION_BLOCKED audit event");
  });
});

describe("GET /api/audit — access-denied events are audited", () => {
  it("records an ACCESS_DENIED event when a role is denied", async () => {
    // VIEWER lacks audit:read → 403, which must be audited.
    const denied = await getAudit("user-viewer");
    assert.equal(denied.status, 403);
    assert.equal(denied.json.status, 403);

    // Read back the trail as an authorized role and confirm the denial landed.
    const { json } = await getAudit("user-admin");
    const accessDenied = json.find(
      (e: any) =>
        e.action === "ACCESS_DENIED" &&
        e.target.includes("/api/audit") &&
        e.actor.includes("VIEWER"),
    );
    assert.ok(accessDenied, "expected an ACCESS_DENIED audit event for the viewer");
    assert.match(accessDenied.reason, /audit:read/);
  });
});

describe("GET /api/audit — RBAC (fail closed)", () => {
  it("401 when the acting user cannot be resolved", async () => {
    const { status, json } = await getAudit("user-does-not-exist");
    assert.equal(status, 401);
    assert.equal(json.status, 401);
  });

  it("403 when the role lacks audit:read (OPERATOR)", async () => {
    const { status, json } = await getAudit("user-operator");
    assert.equal(status, 403);
    assert.equal(json.status, 403);
  });

  it("200 for a role that holds audit:read (BUSINESS_OWNER)", async () => {
    const { status, json } = await getAudit("user-owner");
    assert.equal(status, 200);
    assert.ok(Array.isArray(json));
  });
});
