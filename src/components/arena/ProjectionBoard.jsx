import { COLUNAS, formatarBola } from "@/lib/bingo";
import { cn } from "@/lib/utils";

// Painel do telão: as 75 posições, com as bolas já cantadas acesas.
export default function ProjectionBoard({ marcados = [], recente = null, className }) {
  const set = new Set(marcados);

  return (
    <div className={cn("grid h-full min-h-0 grid-cols-5 gap-2 sm:gap-3", className)}>
      {COLUNAS.map((coluna) => (
        <div key={coluna.letra} className="relative flex min-h-0 flex-col gap-2">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-48 blur-3xl"
            style={{ background: `radial-gradient(ellipse at top, ${coluna.cor}40, transparent 72%)` }}
          />
          <div
            className="relative rounded-lg border py-1.5 text-center font-display text-[clamp(0.9rem,1.5vw,1.6rem)] font-bold tracking-[0.3em]"
            style={{
              color: coluna.cor,
              borderColor: `${coluna.cor}44`,
              backgroundColor: `${coluna.cor}12`,
              textShadow: `0 0 24px ${coluna.cor}66`,
            }}
          >
            {coluna.letra}
          </div>
          <div className="relative grid min-h-0 flex-1 grid-rows-[repeat(15,minmax(0,1fr))] gap-1.5">
            {Array.from({ length: 15 }, (_, i) => {
              const numero = coluna.inicio + i;
              const sorteado = set.has(numero);
              return (
                <div
                  key={numero}
                  className={cn(
                    "relative flex items-center justify-center rounded-lg border font-display font-bold leading-none tabular transition-all duration-500",
                    sorteado ? "text-foreground" : "border-white/[0.06] bg-white/[0.025] text-white/20",
                    recente === numero && "projection-cell-land",
                  )}
                  style={
                    sorteado
                      ? {
                          color: coluna.cor,
                          borderColor: `${coluna.cor}66`,
                          background: `linear-gradient(160deg, ${coluna.cor}2e, ${coluna.cor}0d 62%, transparent)`,
                          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.14), 0 12px 28px -16px ${coluna.cor}`,
                          textShadow: `0 0 22px ${coluna.cor}80`,
                        }
                      : undefined
                  }
                >
                  <span className="text-[clamp(1rem,2.05vw,2.15rem)]">{formatarBola(numero)}</span>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}