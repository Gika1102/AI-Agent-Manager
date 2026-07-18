import { useState } from "react";
import { useParams, Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetAgent,
  getGetAgentQueryKey,
  useListAgentExecutions,
  getListAgentExecutionsQueryKey,
  useCreateExecution,
  useUpdateAgentStatus,
  getGetDashboardQueryKey,
  AgentStatusInputStatus,
} from "@workspace/api-client-react";
import { formatDateTime, formatDuration } from "@/lib/utils";
import { Permissions, useHasPermission } from "@/lib/session";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Input,
  Label,
  Skeleton,
} from "@/components/ui";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ArrowLeft,
  Terminal,
  ServerCrash,
  ActivitySquare,
  ShieldAlert,
  Play,
  PauseOctagon,
  Power,
} from "lucide-react";
import { toast } from "sonner";
import { DecisionBadge } from "@/components/DecisionBadge";

export function AgentDetail() {
  const params = useParams();
  const id = Number(params.id);
  const queryClient = useQueryClient();

  const { data: agent, isLoading: isLoadingAgent } = useGetAgent(id, {
    query: { enabled: !!id, queryKey: getGetAgentQueryKey(id) },
  });

  const { data: executions, isLoading: isLoadingExecutions } = useListAgentExecutions(id, {
    query: { enabled: !!id, queryKey: getListAgentExecutionsQueryKey(id) },
  });

  const createExecution = useCreateExecution();
  const updateStatus = useUpdateAgentStatus();
  const canControl = useHasPermission(Permissions.AGENTS_CONTROL);
  const canCreateExecution = useHasPermission(Permissions.EXECUTIONS_CREATE);
  const [input, setInput] = useState("Gerar relatório de resumo mensal");
  const [tool, setTool] = useState("");

  const handleStatusChange = (status: AgentStatusInputStatus) => {
    if (!agent) return;
    updateStatus.mutate(
      { id, data: { status } },
      {
        onSuccess: (result) => {
          queryClient.invalidateQueries({ queryKey: getGetAgentQueryKey(id) });
          queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
          toast.success(`Status atualizado para ${result.status}.`);
        },
        onError: (err) => {
          const e = err as { response?: { data?: { message?: string } } };
          toast.error(e?.response?.data?.message || "Falha ao alterar status.");
        },
      },
    );
  };

  const handleSimulate = () => {
    if (!agent) return;
    createExecution.mutate(
      {
        data: {
          agentId: id,
          input,
          ...(tool.trim() ? { tool: tool.trim() } : {}),
        },
      },
      {
        onSuccess: (result) => {
          queryClient.invalidateQueries({ queryKey: getListAgentExecutionsQueryKey(id) });
          queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
          toast.success(`Decisão: ${result.decision} — ${result.reason}`);
        },
        onError: (err) => {
          const e = err as { response?: { data?: { message?: string } } };
          toast.error(e?.response?.data?.message || "Falha ao executar.");
        },
      },
    );
  };

  if (isLoadingAgent) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!agent) {
    return (
      <div className="text-center py-20 text-muted-foreground">
        <ServerCrash className="mx-auto h-12 w-12 mb-4 opacity-20" /> Agente não encontrado.
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/agents" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft size={16} />
            </Link>
            <Badge variant={agent.status === "ACTIVE" ? "success" : "secondary"}>
              {agent.status}
            </Badge>
            <Badge
              variant={agent.riskLevel === "HIGH" ? "destructive" : "secondary"}
            >
              Risco {agent.riskLevel}
            </Badge>
            <span className="font-mono text-xs text-muted-foreground">ID: {agent.id}</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{agent.name}</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: inventory + trigger */}
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Inventário</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <Field label="Responsável" value={agent.owner} />
              <Field label="Modelo" value={agent.model} mono />
              <Field label="Versão" value={agent.version} mono />
              <Field label="Ambiente" value={agent.environment} />
              <Field label="Área de Negócio" value={agent.businessArea} />
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">
                  Ferramentas Autorizadas
                </p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {agent.authorizedTools.map((t) => (
                    <Badge key={t} variant="secondary" className="text-[10px]">
                      {t}
                    </Badge>
                  ))}
                </div>
              </div>
              {agent.dependencies.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">
                    Dependências
                  </p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {agent.dependencies.map((d) => (
                      <Badge key={d} variant="secondary" className="text-[10px]">
                        {d}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {canCreateExecution && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Disparar Execução</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1.5">
                  <Label>Entrada</Label>
                  <Input value={input} onChange={(e) => setInput(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Ferramenta (opcional)</Label>
                  <Input
                    value={tool}
                    onChange={(e) => setTool(e.target.value)}
                    placeholder="ex: CRM"
                  />
                </div>
                <Button
                  onClick={handleSimulate}
                  disabled={createExecution.isPending}
                  className="w-full gap-2"
                >
                  <Terminal size={14} />
                  {createExecution.isPending ? "Executando..." : "Executar via Policy Engine"}
                </Button>
              </CardContent>
            </Card>
          )}

          {canControl && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-destructive" />
                  Controle de Governança
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  Suspenda ou acione o kill-switch durante um incidente. Agentes
                  suspensos ou desativados não executam.
                </p>
                <div className="flex flex-col gap-2">
                  <Button
                    variant="outline"
                    onClick={() => handleStatusChange(AgentStatusInputStatus.ACTIVE)}
                    disabled={updateStatus.isPending || agent.status === "ACTIVE"}
                    className="w-full gap-2"
                  >
                    <Play size={14} /> Reativar
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => handleStatusChange(AgentStatusInputStatus.SUSPENDED)}
                    disabled={updateStatus.isPending || agent.status === "SUSPENDED"}
                    className="w-full gap-2"
                  >
                    <PauseOctagon size={14} /> Suspender
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => handleStatusChange(AgentStatusInputStatus.KILLED)}
                    disabled={updateStatus.isPending || agent.status === "KILLED"}
                    className="w-full gap-2"
                  >
                    <Power size={14} /> Kill-Switch
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: executions */}
        <div className="lg:col-span-2">
          <Card className="h-full flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-sm">Histórico de Execuções</CardTitle>
              <ActivitySquare className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="flex-1 p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-transparent hover:bg-transparent">
                    <TableHead>Decisão</TableHead>
                    <TableHead>Ação</TableHead>
                    <TableHead className="text-right">Custo</TableHead>
                    <TableHead className="text-right">Duração</TableHead>
                    <TableHead className="text-right">Data</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingExecutions ? (
                    <TableRow>
                      <TableCell colSpan={5}>
                        <Skeleton className="h-8 w-full" />
                      </TableCell>
                    </TableRow>
                  ) : executions?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-40 text-center text-muted-foreground">
                        Nenhuma execução registrada.
                      </TableCell>
                    </TableRow>
                  ) : (
                    executions?.map((exec) => (
                      <TableRow key={exec.id} className="group">
                        <TableCell>
                          <DecisionBadge decision={exec.decision} />
                        </TableCell>
                        <TableCell className="text-sm">
                          {exec.action}
                          <div className="text-xs text-muted-foreground font-mono truncate max-w-[220px]">
                            {exec.tool} · {exec.reason}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          ${exec.estimatedCost.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {formatDuration(exec.duration)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs text-muted-foreground">
                          {formatDateTime(exec.timestamp)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-muted-foreground uppercase tracking-wider">{label}</span>
      <span className={mono ? "font-mono text-xs" : "text-sm"}>{value}</span>
    </div>
  );
}
