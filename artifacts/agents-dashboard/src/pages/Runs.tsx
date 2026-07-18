import { useListRuns } from "@workspace/api-client-react";
import { formatDateTime, formatDuration, formatNumber } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, Badge, Button, Skeleton } from "@/components/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ActivitySquare, Bot, RefreshCw } from "lucide-react";
import { Link } from "wouter";

export function Runs() {
  const { data: runs, isLoading, refetch, isFetching } = useListRuns({ limit: 50 });

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Histórico Global</h1>
          <p className="text-muted-foreground mt-1">Registro de execuções de todos os agentes do sistema.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching} className="gap-2">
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
                <TableHead className="w-[120px]">Status</TableHead>
                <TableHead>Agente</TableHead>
                <TableHead>Sumário</TableHead>
                <TableHead className="text-right w-[150px]">Data/Hora</TableHead>
                <TableHead className="text-right w-[100px]">Duração</TableHead>
                <TableHead className="text-right w-[100px]">Tokens</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-64" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-24 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-12 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-16 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : runs?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-40 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Bot size={32} className="opacity-20" />
                      <p>Nenhuma execução registrada globalmente.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                runs?.map(run => (
                  <TableRow key={run.id} className="group">
                    <TableCell>
                      <Badge 
                        variant={run.status === "success" ? "success" : run.status === "failed" ? "destructive" : "secondary"}
                        className="text-[10px] uppercase font-bold tracking-wider"
                      >
                        {run.status === "success" ? "Sucesso" : run.status === "failed" ? "Falha" : "Executando"}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium text-sm">
                      <Link href={`/agents/${run.agentId}`} className="hover:underline text-primary">
                        {run.agentName}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-[300px] truncate">
                      {run.summary || "-"}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-muted-foreground">
                      {formatDateTime(run.startedAt)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {formatDuration(run.durationMs)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {run.tokensUsed ? formatNumber(run.tokensUsed) : "-"}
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
