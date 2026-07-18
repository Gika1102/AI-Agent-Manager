import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListExecutions,
  getListExecutionsQueryKey,
  getGetDashboardQueryKey,
  getListAuditQueryKey,
  useApproveExecution,
  useRejectExecution,
} from "@workspace/api-client-react";
import { formatDateTime, formatDuration } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  Button,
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
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  ActivitySquare,
  Bot,
  Check,
  RefreshCw,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { DecisionBadge } from "@/components/DecisionBadge";

export function Runs() {
  const queryClient = useQueryClient();
  const {
    data: executions,
    isLoading,
    refetch,
    isFetching,
  } = useListExecutions({ limit: 50 });

  // The dashboard has no login flow; the API resolves a simulated identity from
  // the x-user-id header. Governance approvals require the executions:approve
  // permission, so these actions act as the Security Analyst approver persona.
  const reviewerRequest = { headers: { "x-user-id": "user-security" } };
  const approveExecution = useApproveExecution({ request: reviewerRequest });
  const rejectExecution = useRejectExecution({ request: reviewerRequest });

  // Reject flow uses a small dialog so the reviewer can record a reason.
  const [rejectTarget, setRejectTarget] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const pendingId =
    approveExecution.isPending && approveExecution.variables
      ? approveExecution.variables.id
      : rejectExecution.isPending && rejectExecution.variables
        ? rejectExecution.variables.id
        : null;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getListExecutionsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListAuditQueryKey() });
  };

  const errorMessage = (err: unknown, fallback: string) => {
    const e = err as { response?: { data?: { message?: string } } };
    return e?.response?.data?.message || fallback;
  };

  const handleApprove = (id: number) => {
    approveExecution.mutate(
      { id, data: {} },
      {
        onSuccess: () => {
          invalidate();
          toast.success("Execução aprovada.");
        },
        onError: (err) =>
          toast.error(errorMessage(err, "Falha ao aprovar execução.")),
      },
    );
  };

  const handleReject = () => {
    if (rejectTarget === null) return;
    const id = rejectTarget;
    const reason = rejectReason.trim();
    rejectExecution.mutate(
      { id, data: reason ? { reason } : {} },
      {
        onSuccess: () => {
          invalidate();
          toast.success("Execução rejeitada.");
          setRejectTarget(null);
          setRejectReason("");
        },
        onError: (err) =>
          toast.error(errorMessage(err, "Falha ao rejeitar execução.")),
      },
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Execuções</h1>
          <p className="text-muted-foreground mt-1">
            Registro de decisões do Policy Engine para todos os agentes.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="gap-2"
        >
          <RefreshCw size={14} className={isFetching ? "animate-spin" : ""} />
          Atualizar
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3 border-b border-border bg-muted/20">
          <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
            <ActivitySquare size={16} /> Últimas 50 execuções
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/10 hover:bg-muted/10">
                <TableHead className="w-[120px]">Decisão</TableHead>
                <TableHead className="w-[110px]">Status</TableHead>
                <TableHead>Ação</TableHead>
                <TableHead>Ferramenta</TableHead>
                <TableHead>Motivo</TableHead>
                <TableHead className="text-right w-[100px]">Custo</TableHead>
                <TableHead className="text-right w-[100px]">Duração</TableHead>
                <TableHead className="text-right w-[150px]">Data/Hora</TableHead>
                <TableHead className="text-right w-[170px]">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 9 }).map((_, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-5 w-20" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : executions?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="h-40 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Bot size={32} className="opacity-20" />
                      <p>Nenhuma execução registrada.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                executions?.map((exec) => {
                  const isPending = exec.status === "PENDING_APPROVAL";
                  const isBusy = pendingId === exec.id;
                  return (
                    <TableRow key={exec.id} className="group">
                      <TableCell>
                        <DecisionBadge decision={exec.decision} />
                      </TableCell>
                      <TableCell>
                        <DecisionBadge decision={exec.status} />
                      </TableCell>
                      <TableCell className="font-medium text-sm">{exec.action}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{exec.tool}</TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-[280px] truncate">
                        {exec.reason}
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
                      <TableCell className="text-right">
                        {isPending ? (
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 gap-1 text-emerald-600 hover:text-emerald-700"
                              disabled={isBusy}
                              onClick={() => handleApprove(exec.id)}
                            >
                              <Check size={14} /> Aprovar
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 gap-1 text-destructive hover:text-destructive"
                              disabled={isBusy}
                              onClick={() => {
                                setRejectTarget(exec.id);
                                setRejectReason("");
                              }}
                            >
                              <X size={14} /> Rejeitar
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog
        open={rejectTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRejectTarget(null);
            setRejectReason("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rejeitar execução</DialogTitle>
            <DialogDescription>
              A execução será bloqueada e o motivo registrado na trilha de
              auditoria.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder="Motivo da rejeição (opcional)"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            rows={3}
          />
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setRejectTarget(null);
                setRejectReason("");
              }}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={rejectExecution.isPending}
              onClick={handleReject}
            >
              Confirmar rejeição
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
