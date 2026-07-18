import { useListTestRecords } from "@workspace/api-client-react";
import { Card, CardContent, Badge, Button } from "@/components/ui";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ClipboardList, RefreshCw } from "lucide-react";

export function TestRecords() {
  const { data: records, isLoading, refetch, isFetching } = useListTestRecords();

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Registros de Teste</h1>
          <p className="text-muted-foreground mt-1">
            Entidade de teste da estrutura de dados (nome, condição, ação e status).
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
                <TableHead className="w-[220px]">Nome</TableHead>
                <TableHead>Condição</TableHead>
                <TableHead>Ação</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 4 }).map((_, j) => (
                      <TableCell key={j}>
                        <div className="h-5 w-24 bg-muted animate-pulse rounded" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : records?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-32 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <ClipboardList size={32} className="opacity-20" />
                      <p>Nenhum registro encontrado. Execute o seed do banco.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                records?.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <ClipboardList size={16} className="text-muted-foreground" />
                        {record.nome}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{record.condicao}</TableCell>
                    <TableCell className="text-sm">{record.acao}</TableCell>
                    <TableCell>
                      <Badge variant={record.status === "ATIVO" ? "success" : "secondary"}>
                        {record.status === "ATIVO" ? "Ativo" : "Inativo"}
                      </Badge>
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
