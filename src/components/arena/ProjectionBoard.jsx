import { COLUNAS, formatarBola } from "@/lib/bingo";
import { cn } from "@/lib/utils";

// Painel do telão: as 75 posições, com as bolas já cantadas acesas.
export default function ProjectionBoard({ marcados = [], recente = null, className }) {
  const set = new Set(marcados);

  return (
    <div className={cn("grid h-full min-h-0 grid-cols-5 gap-2 sm:gap-3", className)}>
      {COLUNAS.map((coluna) => (
        <div key={coluna.letra} className="flex min-h-0 flex-col gap-1.5 sm:gap-2">
          <div
            className="rounded-md border py-1 text-center font-display text-[clamp(0.9rem,1.6vw,1.7rem)] font-bold tracking-[0.25em]"
            style={{ color: coluna.cor, borderColor: `${coluna.cor}55`, backgroundColor: `${coluna.cor}18` }}
          >
            {coluna.letra}
          </div>
          <div className="grid min-h-0 flex-1 grid-rows-[repeat(15,minmax(0,1fr))] gap-1 sm:gap-1.5">
            {Array.from({ length: 15 }, (_, i) => {
              const numero = coluna.inicio + i;
              const sorteado = set.has(numero);
              return (
                <div
                  key={numero}
                  className={cn(
                    "flex items-center justify-center rounded-md border font-display font-bold leading-none tabular transition-all duration-500",
                    sorteado ? "text-foreground" : "border-border/50 bg-secondary/15 text-muted-foreground/30",
                    recente === numero && "projection-cell-land",
                  )}
                  style={
                    sorteado
                      ? {
                          color: coluna.cor,
                          borderColor: `${coluna.cor}80`,
                          backgroundColor: `${coluna.cor}1c`,
                          boxShadow: `0 0 26px -8px ${coluna.cor}`,
                        }
                      : undefined
                  }
                >
                  <span className="text-[clamp(1rem,2.1vw,2.2rem)]">{formatarBola(numero)}</span>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}