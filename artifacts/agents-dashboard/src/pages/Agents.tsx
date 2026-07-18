import { useState } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useListAgents, 
  getListAgentsQueryKey,
  useCreateAgent,
  useSetAgentStatus,
  useDeleteAgent
} from "@workspace/api-client-react";
import { formatDateTime, formatPercent } from "@/lib/utils";
import { 
  Button, Card, CardContent, Badge, Input, Label, Textarea 
} from "@/components/ui";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger
} from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { Plus, Bot, Play, Pause, Trash2, Settings, AlertCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";

export function Agents() {
  const queryClient = useQueryClient();
  const { data: agents, isLoading, refetch } = useListAgents();
  const setStatus = useSetAgentStatus();
  const deleteAgent = useDeleteAgent();

  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const handleToggleStatus = (id: number, currentStatus: string) => {
    const newStatus = currentStatus === "active" ? "paused" : "active";
    setStatus.mutate(
      { id, data: { status: newStatus as any } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAgentsQueryKey() });
          toast.success(`Agente ${newStatus === "active" ? "ativado" : "pausado"} com sucesso.`);
        },
        onError: () => {
          toast.error("Falha ao alterar o status do agente.");
        }
      }
    );
  };

  const handleDelete = (id: number) => {
    if (!confirm("Tem certeza que deseja remover este agente? Esta ação não pode ser desfeita.")) return;
    
    deleteAgent.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAgentsQueryKey() });
          toast.success("Agente removido.");
        },
        onError: () => {
          toast.error("Falha ao remover o agente.");
        }
      }
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Frota de Agentes</h1>
          <p className="text-muted-foreground mt-1">Gerencie e monitore todos os seus agentes.</p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => refetch()} disabled={isLoading}>
            <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
          </Button>
          <CreateAgentDialog open={isCreateOpen} onOpenChange={setIsCreateOpen} />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="w-[250px]">Agente</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Modelo</TableHead>
                <TableHead className="text-right">Execuções</TableHead>
                <TableHead className="text-right">Taxa Sucesso</TableHead>
                <TableHead className="text-right">Última Exec.</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><div className="h-5 w-32 bg-muted animate-pulse rounded" /></TableCell>
                    <TableCell><div className="h-5 w-16 bg-muted animate-pulse rounded" /></TableCell>
                    <TableCell><div className="h-5 w-24 bg-muted animate-pulse rounded" /></TableCell>
                    <TableCell><div className="h-5 w-10 bg-muted animate-pulse rounded ml-auto" /></TableCell>
                    <TableCell><div className="h-5 w-12 bg-muted animate-pulse rounded ml-auto" /></TableCell>
                    <TableCell><div className="h-5 w-24 bg-muted animate-pulse rounded ml-auto" /></TableCell>
                    <TableCell><div className="h-8 w-24 bg-muted animate-pulse rounded ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : agents?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Bot size={32} className="opacity-20" />
                      <p>Nenhum agente configurado.</p>
                      <Button variant="link" onClick={() => setIsCreateOpen(true)} className="px-0">
                        Criar primeiro agente
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                agents?.map((agent) => (
                  <TableRow key={agent.id} className="group">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Bot size={16} className="text-muted-foreground" />
                        <Link href={`/agents/${agent.id}`} className="hover:underline text-primary">
                          {agent.name}
                        </Link>
                      </div>
                      <div className="text-xs text-muted-foreground truncate max-w-[200px] mt-0.5">
                        {agent.description || "Sem descrição"}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={agent.status === "active" ? "success" : agent.status === "error" ? "destructive" : "secondary"}
                      >
                        {agent.status === "active" ? "Ativo" : agent.status === "paused" ? "Pausado" : "Erro"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
                        {agent.model}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {agent.totalRuns || 0}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {formatPercent(agent.successRate)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-muted-foreground">
                      {agent.lastRunAt ? formatDateTime(agent.lastRunAt) : "Nunca"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          onClick={() => handleToggleStatus(agent.id, agent.status)}
                          title={agent.status === "active" ? "Pausar" : "Ativar"}
                        >
                          {agent.status === "active" ? <Pause size={14} /> : <Play size={14} />}
                        </Button>
                        <Link href={`/agents/${agent.id}`}>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary">
                            <Settings size={14} />
                          </Button>
                        </Link>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => handleDelete(agent.id)}
                        >
                          <Trash2 size={14} />
                        </Button>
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

function CreateAgentDialog({ open, onOpenChange }: { open: boolean, onOpenChange: (o: boolean) => void }) {
  const queryClient = useQueryClient();
  const createAgent = useCreateAgent();
  
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    model: "gpt-4o",
    systemPrompt: "Você é um assistente útil e direto.",
    temperature: 0.7
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    createAgent.mutate(
      { data: formData },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAgentsQueryKey() });
          toast.success("Agente criado com sucesso.");
          onOpenChange(false);
          setFormData({
            name: "",
            description: "",
            model: "gpt-4o",
            systemPrompt: "Você é um assistente útil e direto.",
            temperature: 0.7
          });
        },
        onError: (err: any) => {
          toast.error(err?.response?.data?.error || "Falha ao criar o agente.");
        }
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus size={16} /> Novo Agente
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Implantar Novo Agente</DialogTitle>
            <DialogDescription>
              Configure os parâmetros iniciais. Você poderá ajustar os detalhes posteriormente.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome da Unidade <span className="text-destructive">*</span></Label>
              <Input 
                id="name" 
                placeholder="ex: Coletor de Dados de Mercado" 
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                required 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Descrição</Label>
              <Input 
                id="description" 
                placeholder="Propósito e escopo de atuação" 
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="model">Modelo Base</Label>
                <Select
                  id="model"
                  value={formData.model}
                  onChange={(e) => setFormData({...formData, model: e.target.value})}
                >
                  <option value="gpt-4o">gpt-4o</option>
                  <option value="gpt-4-turbo">gpt-4-turbo</option>
                  <option value="gpt-3.5-turbo">gpt-3.5-turbo</option>
                  <option value="claude-3-opus">claude-3-opus</option>
                  <option value="claude-3-sonnet">claude-3-sonnet</option>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="temperature">Temperatura ({formData.temperature})</Label>
                <input 
                  type="range" 
                  min="0" max="2" step="0.1"
                  className="w-full h-9 accent-primary"
                  value={formData.temperature}
                  onChange={(e) => setFormData({...formData, temperature: parseFloat(e.target.value)})}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="systemPrompt">Prompt do Sistema</Label>
              <Textarea 
                id="systemPrompt" 
                placeholder="Instruções fundamentais de comportamento"
                className="font-mono text-xs h-24"
                value={formData.systemPrompt}
                onChange={(e) => setFormData({...formData, systemPrompt: e.target.value})}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={createAgent.isPending}>
              {createAgent.isPending ? "Implantando..." : "Confirmar Implantação"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
