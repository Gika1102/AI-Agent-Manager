import { Router, type IRouter } from "express";
import { eq, desc, sql, gte, count } from "drizzle-orm";
import { db, agentsTable, runsTable } from "@workspace/db";
import {
  ListAgentsResponse,
  CreateAgentBody,
  CreateAgentResponse,
  GetAgentParams,
  GetAgentResponse,
  UpdateAgentParams,
  UpdateAgentBody,
  UpdateAgentResponse,
  DeleteAgentParams,
  SetAgentStatusParams,
  SetAgentStatusBody,
  SetAgentStatusResponse,
  ListAgentRunsParams,
  ListAgentRunsResponse,
  ListRunsQueryParams,
  ListRunsResponse,
  CreateRunBody,
  CreateRunResponse,
  GetDashboardSummaryResponse,
  GetActivityByDayResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

type AgentRow = typeof agentsTable.$inferSelect;

async function agentStats(agentId: number) {
  const [stats] = await db
    .select({
      totalRuns: count(),
      successes: sql<number>`count(*) filter (where ${runsTable.status} = 'success')`,
      lastRunAt: sql<string | null>`max(${runsTable.startedAt})`,
    })
    .from(runsTable)
    .where(eq(runsTable.agentId, agentId));
  const totalRuns = Number(stats?.totalRuns ?? 0);
  const successes = Number(stats?.successes ?? 0);
  return {
    totalRuns,
    successRate: totalRuns > 0 ? Math.round((successes / totalRuns) * 1000) / 10 : 0,
    lastRunAt: stats?.lastRunAt ?? null,
  };
}

function serializeAgent(agent: AgentRow, stats: Awaited<ReturnType<typeof agentStats>>) {
  return {
    ...agent,
    createdAt: agent.createdAt.toISOString(),
    lastRunAt: stats.lastRunAt ? new Date(stats.lastRunAt).toISOString() : null,
    totalRuns: stats.totalRuns,
    successRate: stats.successRate,
  };
}

router.get("/agents", async (_req, res): Promise<void> => {
  const agents = await db.select().from(agentsTable).orderBy(agentsTable.createdAt);
  const result = await Promise.all(
    agents.map(async (a) => serializeAgent(a, await agentStats(a.id))),
  );
  res.json(ListAgentsResponse.parse(result));
});

router.post("/agents", async (req, res): Promise<void> => {
  const parsed = CreateAgentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [agent] = await db.insert(agentsTable).values(parsed.data).returning();
  res
    .status(201)
    .json(CreateAgentResponse.parse(serializeAgent(agent!, await agentStats(agent!.id))));
});

router.get("/agents/:id", async (req, res): Promise<void> => {
  const params = GetAgentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [agent] = await db
    .select()
    .from(agentsTable)
    .where(eq(agentsTable.id, params.data.id));
  if (!agent) {
    res.status(404).json({ error: "Agente não encontrado" });
    return;
  }
  res.json(GetAgentResponse.parse(serializeAgent(agent, await agentStats(agent.id))));
});

router.patch("/agents/:id", async (req, res): Promise<void> => {
  const params = UpdateAgentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateAgentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [agent] = await db
    .update(agentsTable)
    .set(parsed.data)
    .where(eq(agentsTable.id, params.data.id))
    .returning();
  if (!agent) {
    res.status(404).json({ error: "Agente não encontrado" });
    return;
  }
  res.json(UpdateAgentResponse.parse(serializeAgent(agent, await agentStats(agent.id))));
});

router.delete("/agents/:id", async (req, res): Promise<void> => {
  const params = DeleteAgentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [agent] = await db
    .delete(agentsTable)
    .where(eq(agentsTable.id, params.data.id))
    .returning();
  if (!agent) {
    res.status(404).json({ error: "Agente não encontrado" });
    return;
  }
  res.sendStatus(204);
});

router.patch("/agents/:id/status", async (req, res): Promise<void> => {
  const params = SetAgentStatusParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = SetAgentStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [agent] = await db
    .update(agentsTable)
    .set({ status: parsed.data.status })
    .where(eq(agentsTable.id, params.data.id))
    .returning();
  if (!agent) {
    res.status(404).json({ error: "Agente não encontrado" });
    return;
  }
  res.json(SetAgentStatusResponse.parse(serializeAgent(agent, await agentStats(agent.id))));
});

function serializeRun(run: typeof runsTable.$inferSelect, agentName: string) {
  return {
    id: run.id,
    agentId: run.agentId,
    agentName,
    status: run.status,
    startedAt: run.startedAt.toISOString(),
    durationMs: run.durationMs,
    tokensUsed: run.tokensUsed,
    summary: run.summary,
  };
}

router.get("/agents/:id/runs", async (req, res): Promise<void> => {
  const params = ListAgentRunsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const rows = await db
    .select({ run: runsTable, agentName: agentsTable.name })
    .from(runsTable)
    .innerJoin(agentsTable, eq(runsTable.agentId, agentsTable.id))
    .where(eq(runsTable.agentId, params.data.id))
    .orderBy(desc(runsTable.startedAt));
  res.json(ListAgentRunsResponse.parse(rows.map((r) => serializeRun(r.run, r.agentName))));
});

router.get("/runs", async (req, res): Promise<void> => {
  const query = ListRunsQueryParams.safeParse(req.query);
  const limit = query.success && query.data.limit ? query.data.limit : 100;
  const rows = await db
    .select({ run: runsTable, agentName: agentsTable.name })
    .from(runsTable)
    .innerJoin(agentsTable, eq(runsTable.agentId, agentsTable.id))
    .orderBy(desc(runsTable.startedAt))
    .limit(limit);
  res.json(ListRunsResponse.parse(rows.map((r) => serializeRun(r.run, r.agentName))));
});

router.post("/runs", async (req, res): Promise<void> => {
  const parsed = CreateRunBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [agent] = await db
    .select()
    .from(agentsTable)
    .where(eq(agentsTable.id, parsed.data.agentId));
  if (!agent) {
    res.status(400).json({ error: "Agente não encontrado" });
    return;
  }
  const [run] = await db.insert(runsTable).values(parsed.data).returning();
  res.status(201).json(CreateRunResponse.parse(serializeRun(run!, agent.name)));
});

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const [agentCounts] = await db
    .select({
      totalAgents: count(),
      activeAgents: sql<number>`count(*) filter (where ${agentsTable.status} = 'active')`,
      pausedAgents: sql<number>`count(*) filter (where ${agentsTable.status} = 'paused')`,
      errorAgents: sql<number>`count(*) filter (where ${agentsTable.status} = 'error')`,
    })
    .from(agentsTable);

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [runCounts] = await db
    .select({
      totalRuns: count(),
      successes: sql<number>`count(*) filter (where ${runsTable.status} = 'success')`,
      tokensUsed: sql<number>`coalesce(sum(${runsTable.tokensUsed}), 0)`,
    })
    .from(runsTable);

  const [todayCounts] = await db
    .select({ runsToday: count() })
    .from(runsTable)
    .where(gte(runsTable.startedAt, todayStart));

  const totalRuns = Number(runCounts?.totalRuns ?? 0);
  const successes = Number(runCounts?.successes ?? 0);

  res.json(
    GetDashboardSummaryResponse.parse({
      totalAgents: Number(agentCounts?.totalAgents ?? 0),
      activeAgents: Number(agentCounts?.activeAgents ?? 0),
      pausedAgents: Number(agentCounts?.pausedAgents ?? 0),
      errorAgents: Number(agentCounts?.errorAgents ?? 0),
      totalRuns,
      runsToday: Number(todayCounts?.runsToday ?? 0),
      successRate: totalRuns > 0 ? Math.round((successes / totalRuns) * 1000) / 10 : 0,
      tokensUsed: Number(runCounts?.tokensUsed ?? 0),
    }),
  );
});

router.get("/dashboard/activity", async (_req, res): Promise<void> => {
  const since = new Date();
  since.setDate(since.getDate() - 13);
  since.setHours(0, 0, 0, 0);

  const rows = await db
    .select({
      date: sql<string>`to_char(${runsTable.startedAt}::date, 'YYYY-MM-DD')`,
      success: sql<number>`count(*) filter (where ${runsTable.status} = 'success')`,
      failed: sql<number>`count(*) filter (where ${runsTable.status} = 'failed')`,
    })
    .from(runsTable)
    .where(gte(runsTable.startedAt, since))
    .groupBy(sql`${runsTable.startedAt}::date`)
    .orderBy(sql`${runsTable.startedAt}::date`);

  const byDate = new Map(rows.map((r) => [r.date, r]));
  const result = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    const row = byDate.get(key);
    result.push({
      date: key,
      success: Number(row?.success ?? 0),
      failed: Number(row?.failed ?? 0),
    });
  }
  res.json(GetActivityByDayResponse.parse(result));
});

export default router;
