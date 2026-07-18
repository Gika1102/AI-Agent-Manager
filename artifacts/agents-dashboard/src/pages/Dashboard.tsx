import { useGetDashboard } from "@workspace/api-client-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Skeleton,
  Badge,
} from "@/components/ui";
import { formatNumber } from "@/lib/utils";
import { Users, Activity, ShieldX, Clock, DollarSign } from "lucide-react";
import { Link } from "wouter";
import { DecisionBadge } from "@/components/DecisionBadge";

function formatCurrency(value: number | undefined | null): string {
  return `$${(value ?? 0).toFixed(2)}`;
}

export function Dashboard() {
  const { data: summary, isLoading } = useGetDashboard();

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Governança</h1>
        <p className="text-muted-foreground mt-1">
          Visão executiva do controle de execuções de agentes.
        </p>
      </div>

      {/* Top Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Agentes"
          value={summary?.totalAgents}
          icon={Users}
          isLoading={isLoading}
          description={`${summary?.totalExecutions ?? 0} execuções`}
        />
        <StatCard
          title="Permitidas"
          value={summary?.allowedExecutions}
          icon={Activity}
          isLoading={isLoading}
          description={`${summary?.approvalRequiredExecutions ?? 0} aguardando aprovação`}
        />
        <StatCard
          title="Bloqueadas"
          value={summary?.blockedExecutions}
          icon={ShieldX}
          isLoading={isLoading}
          description="Por política de governança"
        />
        <StatCard
          title="Custo Estimado"
          value={summary ? formatCurrency(summary.totalEstimatedCost) : undefined}
          icon={DollarSign}
          isLoading={isLoading}
          description="Total acumulado"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-7">
        {/* Risk + status distribution */}
        <Card className="md:col-span-3">
          <CardHeader>
            <CardTitle>Distribuição de Risco</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {isLoading ? (
              <Skeleton className="h-[180px] w-full" />
            ) : (
              <>
                <div className="space-y-3">
                  {summary?.riskDistribution.map((r) => (
                    <div key={r.riskLevel} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{r.riskLevel}</span>
                      <span className="font-mono font-semibold">{r.count}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-border pt-4 space-y-3">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                    Execuções por Status
                  </p>
                  {summary?.executionsByStatus.map((s) => (
                    <div key={s.status} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{s.status}</span>
                      <span className="font-mono font-semibold">{s.count}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card className="md:col-span-4 flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle>Atividade Recente</CardTitle>
            <Link href="/runs" className="text-xs text-primary font-medium hover:underline">
              Ver todas
            </Link>
          </CardHeader>
          <CardContent className="flex-1">
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : summary?.recentActivity.length === 0 ? (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm py-8">
                Nenhuma execução registrada.
              </div>
            ) : (
              <div className="space-y-3">
                {summary?.recentActivity.map((exec) => (
                  <div
                    key={exec.id}
                    className="flex items-center justify-between border-b border-border/50 pb-3 last:border-0 last:pb-0"
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <span className="font-medium text-sm truncate">{exec.action}</span>
                      <span className="text-xs text-muted-foreground font-mono truncate max-w-[240px]">
                        {exec.tool} · {exec.reason}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-mono text-muted-foreground">
                        ${exec.estimatedCost.toFixed(2)}
                      </span>
                      <DecisionBadge decision={exec.decision} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Cost per department */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle>Custo por Área de Negócio</CardTitle>
          <Clock className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : summary?.costPerDepartment.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">Sem dados de custo.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {summary?.costPerDepartment.map((d) => (
                <div key={d.department} className="rounded-lg border border-border p-4">
                  <p className="text-sm text-muted-foreground">{d.department}</p>
                  <p className="text-xl font-bold mt-1">{formatCurrency(d.totalCost)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {formatNumber(d.executions)} execuções
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  isLoading,
  description,
}: {
  title: string;
  value: string | number | undefined;
  icon: React.ComponentType<{ className?: string }>;
  isLoading: boolean;
  description?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <div className="text-2xl font-bold">{value !== undefined ? value : "-"}</div>
        )}
        {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
      </CardContent>
    </Card>
  );
}
