import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListAgents,
  useUpdateAgentStatus,
  getGetDashboardQueryKey,
  getGetAgentQueryKey,
  AgentStatusInputStatus,
} from "@workspace/api-client-react";
import { Card, CardContent, Badge, Button } from "@/components/ui";
import { Permissions, useHasPermission } from "@/lib/session";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Bot,
  Settings,
  RefreshCw,
  ShieldAlert,
  Play,
  PauseOctagon,
  Power,
} from "lucide-react";
import { toast } from "sonner";

function riskVariant(risk: string): "success" | "secondary" | "destructive" {
  if (risk === "HIGH" || risk === "CRITICAL") return "destructive";
  if (risk === "MEDIUM") return "secondary";
  return "success";
}

export function Agents() {
  const { data: agents, isLoading, refetch, isFetching } = useListAgents();
  const queryClient = useQueryClient();
  const updateStatus = useUpdateAgentStatus();
  const canControl = useHasPermission(Permissions.AGENTS_CONTROL);

  const handleStatusChange = (id: number, status: AgentStatusInputStatus) => {
    updateStatus.mutate(
      { id, data: { status } },
      {
        onSuccess: (result) => {
          queryClient.invalidateQueries({ queryKey: getGetAgentQueryKey(id) });
          queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
          refetch();
          toast.success(`Status atualizado para ${result.status}.`);
        },
        onError: (err) => {
          const e = err as { response?: { data?: { message?: string } } };
          toast.error(e?.response?.data?.message || "Falha ao alterar status.");
        },
      },
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Inventário de Agentes</h1>
          <p className="text-muted-foreground mt-1">
            Registro governado de todos os agentes da organização.
          </p>
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          <RefreshCw size={16} className={isFetching ? "animate-spin" : ""} />
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="w-[240px]">Agente</TableHead>
                <TableHead>Responsável</TableHead>
                <TableHead>Risco</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Modelo</TableHead>
                <TableHead>Área</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <TableCell key={j}>
                        <div className="h-5 w-24 bg-muted animate-pulse rounded" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : agents?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Bot size={32} className="opacity-20" />
                      <p>Nenhum agente cadastrado. Execute o seed do banco.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                agents?.map((agent) => (
                  <TableRow key={agent.id} className="group">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Bot size={16} className="text-muted-foreground" />
                        <Link
                          href={`/agents/${agent.id}`}
                          className="hover:underline text-primary"
                        >
                          {agent.name}
                        </Link>
                      </div>
                      <div className="text-xs text-muted-foreground truncate max-w-[200px] mt-0.5">
                        {agent.description || "Sem descrição"}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{agent.owner}</TableCell>
                    <TableCell>
                      <Badge variant={riskVariant(agent.riskLevel)}>{agent.riskLevel}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={agent.status === "ACTIVE" ? "success" : "secondary"}>
                        {agent.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
                        {agent.model}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {agent.businessArea}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {canControl && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              title="Controle de governança"
                              disabled={updateStatus.isPending}
                            >
                              <ShieldAlert size={14} />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuLabel>Governança</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              disabled={
                                updateStatus.isPending || agent.status === "ACTIVE"
                              }
                              onSelect={() =>
                                handleStatusChange(
                                  agent.id,
                                  AgentStatusInputStatus.ACTIVE,
                                )
                              }
                            >
                              <Play size={14} className="mr-2" /> Reativar
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              disabled={
                                updateStatus.isPending || agent.status === "SUSPENDED"
                              }
                              onSelect={() =>
                                handleStatusChange(
                                  agent.id,
                                  AgentStatusInputStatus.SUSPENDED,
                                )
                              }
                            >
                              <PauseOctagon size={14} className="mr-2" /> Suspender
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              disabled={
                                updateStatus.isPending || agent.status === "KILLED"
                              }
                              onSelect={() =>
                                handleStatusChange(
                                  agent.id,
                                  AgentStatusInputStatus.KILLED,
                                )
                              }
                            >
                              <Power size={14} className="mr-2" /> Kill-Switch
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        )}
                        <Link href={`/agents/${agent.id}`}>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-primary"
                          >
                            <Settings size={14} />
                          </Button>
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
