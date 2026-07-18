import {
  pgTable,
  text,
  serial,
  timestamp,
  real,
  integer,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const agentsTable = pgTable("agents", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  model: text("model").notNull(),
  status: text("status").notNull().default("active"),
  systemPrompt: text("system_prompt").notNull().default(""),
  temperature: real("temperature").notNull().default(0.7),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const runsTable = pgTable("agent_runs", {
  id: serial("id").primaryKey(),
  agentId: integer("agent_id")
    .notNull()
    .references(() => agentsTable.id, { onDelete: "cascade" }),
  status: text("status").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  durationMs: integer("duration_ms").notNull().default(0),
  tokensUsed: integer("tokens_used").notNull().default(0),
  summary: text("summary"),
});

export const insertAgentSchema = createInsertSchema(agentsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertAgent = z.infer<typeof insertAgentSchema>;
export type Agent = typeof agentsTable.$inferSelect;

export const insertRunSchema = createInsertSchema(runsTable).omit({
  id: true,
  startedAt: true,
});
export type InsertRun = z.infer<typeof insertRunSchema>;
export type AgentRun = typeof runsTable.$inferSelect;
