import { useGetDashboardSummary, useGetActivityByDay, useListRuns } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, Skeleton, Badge, Button } from "@/components/ui";
import { formatNumber, formatPercent, formatDateTime, formatDuration } from "@/lib/utils";
import { Users, CheckCircle2, XCircle, Activity, Bot, Cpu, ArrowRight } from "lucide-react";
import { Link } from "wouter";

export function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary();
  const { data: activity, isLoading: isLoadingActivity } = useGetActivityByDay();
  const { data: recentRuns, isLoading: isLoadingRuns } = useListRuns({ limit: 5 });

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Visão Geral</h1>
        <p className="text-muted-foreground mt-1">Métricas e atividades da frota de agentes.</p>
      </div>

      {/* Top Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total de Agentes"
          value={summary?.totalAgents}
          icon={Users}
          isLoading={isLoadingSummary}
          description={`${summary?.activeAgents || 0} ativos`}
        />
        <StatCard
          title="Taxa de Sucesso"
          value={summary ? formatPercent(summary.successRate) : undefined}
          icon={CheckCircle2}
          isLoading={isLoadingSummary}
          description="Últimos 30 dias"
        />
        <StatCard
          title="Execuções (Hoje)"
          value={summary?.runsToday}
          icon={Activity}
          isLoading={isLoadingSummary}
          description={`${formatNumber(summary?.totalRuns)} no total`}
        />
        <StatCard
          title="Tokens Consumidos"
          value={summary ? formatNumber(summary.tokensUsed) : undefined}
          icon={Cpu}
          isLoading={isLoadingSummary}
          description="Volume acumulado"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-7">
        {/* Activity Chart (Mocked UI based on data) */}
        <Card className="md:col-span-4">
          <CardHeader>
            <CardTitle>Atividade Recente (14 Dias)</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingActivity ? (
              <Skeleton className="h-[250px] w-full" />
            ) : (
              <div className="h-[250px] flex items-end gap-2 pb-4">
                {activity?.map((day, i) => {
                  const total = day.success + day.failed;
                  const max = Math.max(...(activity.map(d => d.success + d.failed)), 1);
                  const height = total > 0 ? (total / max) * 100 : 0;
                  
                  return (
                    <div key={day.date} className="flex-1 h-full flex flex-col justify-end group relative" title={`${day.date}: ${day.success} sucesso, ${day.failed} falha`}>
                      <div className="w-full bg-primary/20 rounded-t-sm overflow-hidden" style={{ height: `${height}%` }}>
                        <div 
                          className="bg-primary w-full transition-all duration-500" 
                          style={{ height: `${(day.success / (total || 1)) * 100}%` }} 
                        />
                        <div 
                          className="bg-destructive w-full transition-all duration-500" 
                          style={{ height: `${(day.failed / (total || 1)) * 100}%` }} 
                        />
                      </div>
                      <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[10px] text-muted-foreground opacity-0 group-hover:opacity-100 whitespace-nowrap">
                        {new Date(day.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Runs */}
        <Card className="md:col-span-3 flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle>Execuções Recentes</CardTitle>
            <Link href="/runs" className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
              Ver todas <ArrowRight size={14} />
            </Link>
          </CardHeader>
          <CardContent className="flex-1">
            {isLoadingRuns ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : recentRuns?.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground gap-2">
                <Bot size={32} className="opacity-20" />
                <p className="text-sm">Nenhuma execução recente</p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentRuns?.map((run) => (
                  <div key={run.id} className="flex items-center justify-between border-b border-border/50 pb-3 last:border-0 last:pb-0">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{run.agentName}</span>
                        <Badge 
                          variant={run.status === "success" ? "success" : run.status === "failed" ? "destructive" : "secondary"}
                          className="text-[10px] px-1.5 py-0"
                        >
                          {run.status === "success" ? "Sucesso" : run.status === "failed" ? "Falha" : "Executando"}
                        </Badge>
                      </div>
                      <span className="text-xs text-muted-foreground font-mono">
                        {formatDateTime(run.startedAt)}
                      </span>
                    </div>
                    <div className="text-right flex flex-col gap-1">
                      <span className="text-xs font-mono bg-muted px-1.5 rounded">{formatDuration(run.durationMs)}</span>
                      {run.tokensUsed && <span className="text-[10px] text-muted-foreground">{run.tokensUsed} tks</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, isLoading, description }: { title: string, value: string | number | undefined, icon: any, isLoading: boolean, description?: string }) {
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
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}
