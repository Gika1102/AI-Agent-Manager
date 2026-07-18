import { PrismaClient } from "@prisma/client";
import { RiskLevel, AgentStatus, Role, UserStatus } from "../src/enums";
import { POLICY_DEFINITIONS } from "../src/constants";
import { config } from "../src/config";
import { hashPassword } from "../src/utils/password";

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

/**
 * One seeded user per RBAC role. Each has a bcrypt-hashed password and the
 * documented credentials. Stable ids are preserved (they still back the legacy
 * header-based identity for the governance routes); email + password now drive
 * the real login flow. The spec's ADMIN maps to the existing ADMINISTRATOR.
 */
const USERS = [
  { id: "user-admin", name: "System Administrator", email: "admin@agentguard.com", password: "Admin@123", role: Role.ADMINISTRATOR, department: "IT" },
  { id: "user-security", name: "Security Analyst", email: "security@agentguard.com", password: "Security@123", role: Role.SECURITY_ANALYST, department: "Security" },
  { id: "user-owner", name: "Business Owner", email: "business@agentguard.com", password: "Business@123", role: Role.BUSINESS_OWNER, department: "Finance" },
  { id: "user-operator", name: "Operations User", email: "operator@agentguard.com", password: "Operator@123", role: Role.OPERATOR, department: "Operations" },
  { id: "user-viewer", name: "Executive Viewer", email: "viewer@agentguard.com", password: "Viewer@123", role: Role.VIEWER, department: "Executive" },
];

/** Sample records for the test entity (Task: nova entidade de teste). */
const TEST_RECORDS = [
  { nome: "João da Silva", condicao: "Cliente ativo há mais de 1 ano", acao: "Enviar e-mail de fidelidade", status: "ATIVO" },
  { nome: "Maria Oliveira", condicao: "Compra acima de R$ 500", acao: "Aplicar desconto de 10%", status: "ATIVO" },
  { nome: "Carlos Pereira", condicao: "Sem compras nos últimos 90 dias", acao: "Enviar campanha de reativação", status: "INATIVO" },
  { nome: "Ana Costa", condicao: "Cadastro incompleto", acao: "Solicitar atualização de dados", status: "ATIVO" },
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

  // Test records — upsert by nome (unique in practice for the seed set).
  for (const record of TEST_RECORDS) {
    const existing = await prisma.testRecord.findFirst({
      where: { nome: record.nome },
    });
    if (existing) {
      await prisma.testRecord.update({ where: { id: existing.id }, data: record });
    } else {
      await prisma.testRecord.create({ data: record });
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

  // RBAC users — bcrypt-hash the documented passwords; idempotent upsert by id.
  for (const user of USERS) {
    const passwordHash = await hashPassword(user.password);
    const fields = {
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      status: UserStatus.ACTIVE,
      passwordHash,
    };
    await prisma.user.upsert({
      where: { id: user.id },
      update: fields,
      create: { id: user.id, ...fields },
    });
  }

  const [agents, policies, users, testRecords] = await Promise.all([
    prisma.agent.count(),
    prisma.policy.count(),
    prisma.user.count(),
    prisma.testRecord.count(),
  ]);
  console.log(
    `Seed complete → agents: ${agents}, policies: ${policies}, users: ${users}, testRecords: ${testRecords}`,
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(() => void prisma.$disconnect());
