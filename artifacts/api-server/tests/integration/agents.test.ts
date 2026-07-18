import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import { createTestDatabase, type TestDatabase } from "../helpers/test-db.ts";

/**
 * Coverage of GET /api/agents and GET /api/agents/:id: the success shapes
 * (including JSON-array deserialization of authorizedTools / dependencies),
 * the 404 not-found path, and the 401 RBAC fail-closed path. Every seeded role
 * holds agents:read, so the shared 403 deny-and-audit branch is exercised in
 * audit.test.ts. Runs against a throwaway seeded SQLite database.
 */

let db: TestDatabase;
let server: Server;
let baseUrl: string;

async function get(path: string, userId?: string): Promise<{ status: number; json: any }> {
  const headers: Record<string, string> = {};
  if (userId !== undefined) headers["x-user-id"] = userId;
  const res = await fetch(`${baseUrl}${path}`, { headers });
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

describe("GET /api/agents — inventory listing", () => {
  it("returns the two seeded agents with array fields deserialized", async () => {
    const { status, json } = await get("/api/agents", "user-viewer");
    assert.equal(status, 200);
    assert.ok(Array.isArray(json));
    assert.equal(json.length, 2);

    const support = json.find((a: any) => a.name === "Customer Support Agent");
    assert.ok(support);
    // authorizedTools / dependencies must be arrays, not the persisted JSON strings.
    assert.ok(Array.isArray(support.authorizedTools));
    assert.deepEqual(support.authorizedTools, ["CRM", "Knowledge Base", "Email"]);
    assert.ok(Array.isArray(support.dependencies));
    assert.deepEqual(support.dependencies, ["Zendesk", "Salesforce"]);
    assert.equal(support.riskLevel, "LOW");
    assert.equal(support.status, "ACTIVE");
    assert.equal(support.businessArea, "Customer Success");
  });
});

describe("GET /api/agents/:id — agent detail", () => {
  it("returns a single agent with deserialized array fields", async () => {
    const { status, json } = await get("/api/agents/2", "user-viewer");
    assert.equal(status, 200);
    assert.equal(json.id, 2);
    assert.equal(json.name, "Financial Analyst Agent");
    assert.deepEqual(json.authorizedTools, [
      "Finance Database",
      "BI Dashboard",
      "Excel Export",
    ]);
    assert.deepEqual(json.dependencies, ["Snowflake", "PowerBI"]);
    assert.equal(json.riskLevel, "HIGH");
  });

  it("404 when the agent does not exist", async () => {
    const { status, json } = await get("/api/agents/9999", "user-viewer");
    assert.equal(status, 404);
    assert.equal(json.status, 404);
  });

  it("400 when the id is not a valid number", async () => {
    const { status } = await get("/api/agents/not-a-number", "user-viewer");
    assert.equal(status, 400);
  });
});

describe("GET /api/agents — RBAC (fail closed)", () => {
  it("401 when the acting user cannot be resolved (list)", async () => {
    const { status, json } = await get("/api/agents", "user-does-not-exist");
    assert.equal(status, 401);
    assert.equal(json.status, 401);
  });

  it("401 when the acting user cannot be resolved (detail)", async () => {
    const { status, json } = await get("/api/agents/1", "user-does-not-exist");
    assert.equal(status, 401);
    assert.equal(json.status, 401);
  });
});
