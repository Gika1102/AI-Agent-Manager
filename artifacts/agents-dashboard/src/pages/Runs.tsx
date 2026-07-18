import { useListExecutions } from "@workspace/api-client-react";
import { formatDateTime, formatDuration } from "@/lib/utils";
import { Card, CardContent, CardHeader, Button, Skeleton } from "@/components/ui";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ActivitySquare, Bot, RefreshCw } from "lucide-react";
import { DecisionBadge } from "@/components/DecisionBadge";

export function Runs() {
  const { data: executions, isLoading, refetch, isFetching } = useListExecutions({
    limit: 50,
  });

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
                <TableHead>Ação</TableHead>
                <TableHead>Ferramenta</TableHead>
                <TableHead>Motivo</TableHead>
                <TableHead className="text-right w-[100px]">Custo</TableHead>
                <TableHead className="text-right w-[100px]">Duração</TableHead>
                <TableHead className="text-right w-[150px]">Data/Hora</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-5 w-20" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : executions?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-40 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Bot size={32} className="opacity-20" />
                      <p>Nenhuma execução registrada.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                executions?.map((exec) => (
                  <TableRow key={exec.id} className="group">
                    <TableCell>
                      <DecisionBadge decision={exec.decision} />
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
