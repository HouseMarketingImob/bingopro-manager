import { cn } from "@/lib/utils";

const CORES = { 0: "#00E599", 1: "#FFB020", 2: "#00F0FF", 3: "#A78BFA" };

// Cartelas mais próximas de bater, com a identificação de cada uma.
export default function ProjectionCartelas({ proximas = [], className }) {
  return (
    <aside
      className={cn(
        "flex min-h-0 flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.03] p-3",
        className,
      )}
    >
      <p className="mb-2 font-display text-[10px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">
        Cartelas para bater
      </p>

      {proximas.length === 0 ? (
        <p className="text-xs text-muted-foreground">Nenhuma cartela perto de bater.</p>
      ) : (
        <ul className="flex min-h-0 flex-col gap-1.5 overflow-y-auto">
          {proximas.map((cartela) => {
            const cor = CORES[cartela.faltam] || "#8A96A8";
            return (
              <li
                key={cartela.identificador}
                className="flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5"
                style={{ borderColor: `${cor}55`, backgroundColor: `${cor}12` }}
              >
                <span className="truncate font-display text-sm font-bold tabular text-foreground">
                  {cartela.identificador}
                </span>
                <span
                  className="shrink-0 rounded px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wide"
                  style={{ color: cor, backgroundColor: `${cor}1f` }}
                >
                  {cartela.faltam === 0 ? "Bateu" : `falta ${cartela.faltam}`}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}