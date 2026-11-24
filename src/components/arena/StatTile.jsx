import { cn } from "@/lib/utils";

export default function StatTile({ label, value, hint, icon: Icon, accent = "primary" }) {
  const accentClass = {
    primary: "text-primary",
    cyan: "text-[#00F0FF]",
    amber: "text-[#FFB020]",
    violet: "text-[#A78BFA]",
    rose: "text-[#FB7185]",
  }[accent];

  return (
    <div className="arena-panel flex items-center gap-3 p-3.5">
      {Icon && (
        <div className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-md bg-secondary/70", accentClass)}>
          <Icon className="h-5 w-5" />
        </div>
      )}
      <div className="min-w-0">
        <p className="arena-label truncate">{label}</p>
        <p className="tabular font-display text-xl font-bold leading-tight text-foreground">{value}</p>
        {hint && <p className="truncate text-[11px] text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}