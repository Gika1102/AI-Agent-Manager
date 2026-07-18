import { PrismaClient } from "@prisma/client";
import { RiskLevel, AgentStatus, Role } from "../src/enums";
import { POLICY_DEFINITIONS } from "../src/constants";
import { config } from "../src/config";

const prisma = new PrismaClient({
  datasources: { db: { url: config.databaseUrl } },
});

/** The two agents required by the spec. */
const AGENTS = [
  {
    name: "Customer Support Agent",
    owner: "Ana Silva",
    description:
      "Handles customer inquiries, order status, and knowledge-base lookups for the support desk.",
    model: "gpt-4o-mini",
    version: "1.2.0",
    riskLevel: RiskLevel.LOW,
    status: AgentStatus.ACTIVE,
    authorizedTools: ["CRM", "Knowledge Base", "Email"],
    environment: "production",
    dependencies: ["Zendesk", "Salesforce"],
    businessArea: "Customer Success",
  },
  {
    name: "Financial Analyst Agent",
    owner: "Carlos Mendes",
    description:
      "Generates financial analysis and reporting over internal finance data and BI dashboards.",
    model: "gpt-4o",
    version: "2.0.1",
    riskLevel: RiskLevel.HIGH,
    status: AgentStatus.ACTIVE,
    authorizedTools: ["Finance Database", "BI Dashboard", "Excel Export"],
    environment: "production",
    dependencies: ["Snowflake", "PowerBI"],
    businessArea: "Finance",
  },
];

/** One seeded user per RBAC role (simulated identities for the header mapping). */
const USERS = [
  { id: "user-admin", name: "Admin User", email: "admin@agentguard.io", role: Role.ADMINISTRATOR },
  { id: "user-security", name: "Security Analyst", email: "security@agentguard.io", role: Role.SECURITY_ANALYST },
  { id: "user-owner", name: "Business Owner", email: "owner@agentguard.io", role: Role.BUSINESS_OWNER },
  { id: "user-operator", name: "Operator", email: "operator@agentguard.io", role: Role.OPERATOR },
  { id: "user-viewer", name: "Viewer", email: "viewer@agentguard.io", role: Role.VIEWER },
];

async function main(): Promise<void> {
  // Agents — upsert by name (unique in practice for the seed set).
  for (const agent of AGENTS) {
    const existing = await prisma.agent.findFirst({ where: { name: agent.name } });
    const data = {
      ...agent,
      authorizedTools: JSON.stringify(agent.authorizedTools),
      dependencies: JSON.stringify(agent.dependencies),
    };
    if (existing) {
      await prisma.agent.update({ where: { id: existing.id }, data });
    } else {
      await prisma.agent.create({ data });
    }
  }

  // Policies — upsert by unique name.
  for (const policy of POLICY_DEFINITIONS) {
    await prisma.policy.upsert({
      where: { name: policy.name },
      update: {
        description: policy.description,
        type: policy.type,
        severity: policy.severity,
        enabled: true,
      },
      create: {
        name: policy.name,
        description: policy.description,
        type: policy.type,
        severity: policy.severity,
        enabled: true,
      },
    });
  }

  // RBAC users.
  for (const user of USERS) {
    await prisma.user.upsert({
      where: { id: user.id },
      update: { name: user.name, email: user.email, role: user.role },
      create: user,
    });
  }

  const [agents, policies, users] = await Promise.all([
    prisma.agent.count(),
    prisma.policy.count(),
    prisma.user.count(),
  ]);
  console.log(
    `Seed complete → agents: ${agents}, policies: ${policies}, users: ${users}`,
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(() => void prisma.$disconnect());
