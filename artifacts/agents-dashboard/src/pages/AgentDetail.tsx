import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useGetAgent, 
  getGetAgentQueryKey,
  useUpdateAgent,
  useSetAgentStatus,
  useListAgentRuns,
  useCreateRun,
  getListAgentRunsQueryKey
} from "@workspace/api-client-react";
import { formatDateTime, formatDuration, formatNumber, formatPercent } from "@/lib/utils";
import { 
  Button, Card, CardContent, CardHeader, CardTitle, Badge, Input, Label, Textarea, Skeleton
} from "@/components/ui";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table";
import { Select } from "@/components/ui/select";
import { Bot, Play, Pause, Save, ArrowLeft, Terminal, ServerCrash, ActivitySquare } from "lucide-react";
import { toast } from "sonner";

export function AgentDetail() {
  const params = useParams();
  const id = Number(params.id);
  const queryClient = useQueryClient();

  const { data: agent, isLoading: isLoadingAgent } = useGetAgent(id, { 
    query: { enabled: !!id, queryKey: getGetAgentQueryKey(id) } 
  });
  
  const { data: runs, isLoading: isLoadingRuns } = useListAgentRuns(id, {
    query: { enabled: !!id, queryKey: getListAgentRunsQueryKey(id) }
  });

  const updateAgent = useUpdateAgent();
  const setStatus = useSetAgentStatus();
  const createRun = useCreateRun();

  // Local state for auto-save form
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    model: "",
    systemPrompt: "",
    temperature: 0.7
  });

  const initializedForId = useRef<number | null>(null);
  const lastSaved = useRef({ ...formData });

  // Init form
  useEffect(() => {
    if (agent && initializedForId.current !== id) {
      initializedForId.current = id;
      const initialData = {
        name: agent.name,
        description: agent.description || "",
        model: agent.model,
        systemPrompt: agent.systemPrompt || "",
        temperature: agent.temperature || 0.7
      };
      setFormData(initialData);
      lastSaved.current = initialData;
    }
  }, [agent, id]);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  
  const mutateFnRef = useRef(updateAgent.mutate);
  mutateFnRef.current = updateAgent.mutate;

  const saveChanges = useCallback((data: typeof formData) => {
    mutateFnRef.current(
      { id, data },
      {
        onSuccess: (updatedData) => {
          queryClient.setQueryData(getGetAgentQueryKey(id), updatedData);
          toast.success("Configuração atualizada.", { position: "top-center" });
        },
        onError: () => {
          toast.error("Falha ao salvar configuração.");
        }
      }
    );
  }, [id, queryClient]);

  const handleChange = (field: keyof typeof formData, value: any) => {
    const newData = { ...formData, [field]: value };
    setFormData(newData);
    
    // Auto-save logic
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      if (JSON.stringify(newData) !== JSON.stringify(lastSaved.current)) {
        saveChanges(newData);
        lastSaved.current = { ...newData };
      }
    }, 1000);
  };

  const handleToggleStatus = () => {
    if (!agent) return;
    const newStatus = agent.status === "active" ? "paused" : "active";
    setStatus.mutate(
      { id, data: { status: newStatus as any } },
      {
        onSuccess: (updatedData) => {
          queryClient.setQueryData(getGetAgentQueryKey(id), updatedData);
          toast.success(`Agente ${newStatus === "active" ? "ativado" : "pausado"} com sucesso.`);
        },
        onError: () => toast.error("Falha ao alterar status.")
      }
    );
  };

  const handleSimulateRun = () => {
    if (!agent) return;
    createRun.mutate(
      { 
        data: {
          agentId: id,
          status: "success",
          durationMs: Math.floor(Math.random() * 5000) + 500,
          tokensUsed: Math.floor(Math.random() * 4000) + 100,
          summary: "Execução simulada manualmente via painel."
        } 
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAgentRunsQueryKey(id) });
          queryClient.invalidateQueries({ queryKey: getGetAgentQueryKey(id) });
          toast.success("Execução registrada.");
        }
      }
    );
  };

  if (isLoadingAgent) {
    return <div className="space-y-6"><Skeleton className="h-10 w-1/3" /><Skeleton className="h-64 w-full" /></div>;
  }

  if (!agent) {
    return <div className="text-center py-20 text-muted-foreground"><ServerCrash className="mx-auto h-12 w-12 mb-4 opacity-20" /> Agente não encontrado.</div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/agents" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft size={16} />
            </Link>
            <Badge variant={agent.status === "active" ? "success" : agent.status === "error" ? "destructive" : "secondary"}>
              {agent.status === "active" ? "Ativo" : agent.status === "paused" ? "Pausado" : "Erro"}
            </Badge>
            <span className="font-mono text-xs text-muted-foreground">ID: {agent.id}</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{agent.name}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleSimulateRun} className="gap-2">
            <Terminal size={14} /> Disparar Teste
          </Button>
          <Button 
            variant={agent.status === "active" ? "secondary" : "default"}
            onClick={handleToggleStatus}
            className="gap-2"
          >
            {agent.status === "active" ? <><Pause size={14} /> Pausar Operação</> : <><Play size={14} /> Iniciar Operação</>}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col: Config */}
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Parâmetros do Sistema</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Nome</Label>
                <Input 
                  value={formData.name} 
                  onChange={(e) => handleChange("name", e.target.value)} 
                />
              </div>
              <div className="space-y-1.5">
                <Label>Descrição</Label>
                <Input 
                  value={formData.description} 
                  onChange={(e) => handleChange("description", e.target.value)} 
                />
              </div>
              <div className="space-y-1.5">
                <Label>Modelo Base</Label>
                <Select 
                  value={formData.model} 
                  onChange={(e) => handleChange("model", e.target.value)}
                >
                  <option value="gpt-4o">gpt-4o</option>
                  <option value="gpt-4-turbo">gpt-4-turbo</option>
                  <option value="claude-3-opus">claude-3-opus</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <Label>Temperatura</Label>
                  <span className="text-xs font-mono text-muted-foreground">{formData.temperature}</span>
                </div>
                <input 
                  type="range" 
                  min="0" max="2" step="0.1"
                  className="w-full accent-primary h-2 bg-muted rounded-lg appearance-none cursor-pointer"
                  value={formData.temperature}
                  onChange={(e) => handleChange("temperature", parseFloat(e.target.value))}
                />
              </div>
              <div className="space-y-1.5 pt-2">
                <Label className="flex items-center justify-between">
                  Prompt de Sistema
                  {updateAgent.isPending && <Save size={12} className="text-muted-foreground animate-pulse" />}
                </Label>
                <Textarea 
                  value={formData.systemPrompt} 
                  onChange={(e) => handleChange("systemPrompt", e.target.value)}
                  className="font-mono text-xs h-40 resize-none bg-muted/30"
                  placeholder="Defina o comportamento core do agente..."
                />
              </div>
            </CardContent>
          </Card>
          
          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <CardContent className="p-4 flex flex-col items-center justify-center text-center">
                <span className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">Sucesso</span>
                <span className="text-2xl font-bold mt-1 text-success">{formatPercent(agent.successRate)}</span>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex flex-col items-center justify-center text-center">
                <span className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">Ciclos</span>
                <span className="text-2xl font-bold mt-1">{formatNumber(agent.totalRuns)}</span>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Right Col: Runs */}
        <div className="lg:col-span-2">
          <Card className="h-full flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-sm">Histórico de Execuções Locais</CardTitle>
              <ActivitySquare className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="flex-1 p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-transparent hover:bg-transparent">
                    <TableHead>Status</TableHead>
                    <TableHead>Início</TableHead>
                    <TableHead className="text-right">Duração</TableHead>
                    <TableHead className="text-right">Tokens</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingRuns ? (
                    <TableRow><TableCell colSpan={4}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                  ) : runs?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="h-40 text-center text-muted-foreground">
                        Nenhuma execução registrada.
                      </TableCell>
                    </TableRow>
                  ) : (
                    runs?.map(run => (
                      <TableRow key={run.id} className="group">
                        <TableCell>
                          <Badge variant={run.status === "success" ? "success" : run.status === "failed" ? "destructive" : "secondary"} className="text-[10px] px-1.5 py-0 uppercase">
                            {run.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {formatDateTime(run.startedAt)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {formatDuration(run.durationMs)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs text-muted-foreground">
                          {formatNumber(run.tokensUsed)}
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
