import { COLUNAS, letraDaBola } from "@/lib/bingo";
import { cn } from "@/lib/utils";

export default function MasterGrid({ sorteados = [], onPick, compact = false, className }) {
  const marcados = new Set(sorteados);

  return (
    <div className={cn("grid grid-cols-5 gap-1.5 sm:gap-2", className)}>
      {COLUNAS.map((coluna) => (
        <div key={coluna.letra} className="flex flex-col gap-1.5 sm:gap-2">
          <div
            className="rounded-md border py-1.5 text-center font-display text-base font-bold tracking-[0.18em]"
            style={{
              color: coluna.cor,
              borderColor: `${coluna.cor}44`,
              backgroundColor: `${coluna.cor}14`,
            }}
          >
            {coluna.letra}
          </div>
          <div className={cn("grid gap-1.5", compact ? "gap-1" : "sm:gap-2")}>
            {Array.from({ length: 15 }, (_, i) => {
              const numero = coluna.inicio + i;
              const sorteado = marcados.has(numero);
              const clicavel = Boolean(onPick) && !sorteado;
              return (
                <button
                  key={numero}
                  type="button"
                  disabled={!clicavel}
                  onClick={() => onPick?.(numero)}
                  aria-label={`Bola ${letraDaBola(numero)} ${numero}${sorteado ? " sorteada" : ""}`}
                  className={cn(
                    "tabular grid place-items-center rounded-md border font-display font-semibold transition-all",
                    compact ? "h-8 text-[13px]" : "h-9 text-[15px] sm:h-10 sm:text-base",
                    sorteado
                      ? "border-primary/60 bg-primary text-primary-foreground shadow-[0_0_18px_-4px_hsl(var(--primary)/0.8)]"
                      : "border-border bg-secondary/40 text-muted-foreground",
                    clicavel && "hover:border-primary/60 hover:bg-primary/10 hover:text-foreground active:scale-95",
                  )}
                >
                  {String(numero).padStart(2, "0")}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}