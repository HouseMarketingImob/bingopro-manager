import { COLUNAS, formatarBola } from "@/lib/bingo";
import { cn } from "@/lib/utils";

// Painel do telão: as 75 posições, com as bolas já cantadas acesas em cor cheia.
export default function ProjectionBoard({ marcados = [], recente = null, className }) {
  const set = new Set(marcados);

  return (
    <div className={cn("grid h-full min-h-0 grid-cols-5 gap-1.5", className)}>
      {COLUNAS.map((coluna) => (
        <div key={coluna.letra} className="flex min-h-0 flex-col gap-1.5">
          <div
            className="rounded-md py-1 text-center font-display text-[clamp(0.9rem,1.9vh,1.5rem)] font-bold tracking-[0.3em] text-[#05070B]"
            style={{ backgroundColor: coluna.cor, boxShadow: `0 0 26px -8px ${coluna.cor}` }}
          >
            {coluna.letra}
          </div>
          <div className="grid min-h-0 flex-1 grid-rows-[repeat(15,minmax(0,1fr))] gap-1">
            {Array.from({ length: 15 }, (_, i) => {
              const numero = coluna.inicio + i;
              const sorteado = set.has(numero);
              return (
                <div
                  key={numero}
                  className={cn(
                    "flex items-center justify-center rounded-md border font-display font-bold leading-none tabular transition-all duration-500",
                    sorteado ? "border-transparent text-[#05070B]" : "border-white/10 bg-white/[0.05] text-white/30",
                    recente === numero && "projection-cell-land",
                  )}
                  style={
                    sorteado
                      ? {
                          background: `linear-gradient(160deg, ${coluna.cor}, ${coluna.cor}d9)`,
                          boxShadow: `0 0 26px -8px ${coluna.cor}, inset 0 1px 0 rgba(255,255,255,0.35)`,
                        }
                      : undefined
                  }
                >
                  <span className="text-[clamp(1rem,3vh,2.4rem)]">{formatarBola(numero)}</span>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}