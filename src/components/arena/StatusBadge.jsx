import { cn } from "@/lib/utils";

const ESTILOS = {
  aguardando: "border-border bg-secondary/70 text-muted-foreground",
  em_andamento: "border-primary/40 bg-primary/15 text-primary",
  pausada: "border-[#FFB020]/40 bg-[#FFB020]/15 text-[#FFB020]",
  encerrada: "border-border bg-secondary/40 text-muted-foreground",
  planejado: "border-[#00F0FF]/40 bg-[#00F0FF]/10 text-[#00F0FF]",
  ativo: "border-primary/40 bg-primary/15 text-primary",
  ativa: "border-primary/40 bg-primary/15 text-primary",
  inativa: "border-border bg-secondary/60 text-muted-foreground",
};

export default function StatusBadge({ status, label, className }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider",
        ESTILOS[status] || "border-border bg-secondary/60 text-muted-foreground",
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label || status}
    </span>
  );
}