import { Badge } from "@/components/ui";

const LABELS: Record<string, string> = {
  ALLOWED: "Permitida",
  BLOCKED: "Bloqueada",
  APPROVAL_REQUIRED: "Aprovação",
  COMPLETED: "Concluída",
  PENDING_APPROVAL: "Pendente",
};

export function DecisionBadge({ decision }: { decision: string }) {
  const variant =
    decision === "ALLOWED" || decision === "COMPLETED"
      ? "success"
      : decision === "BLOCKED"
        ? "destructive"
        : "secondary";
  return (
    <Badge variant={variant} className="text-[10px] uppercase font-bold tracking-wider">
      {LABELS[decision] ?? decision}
    </Badge>
  );
}
