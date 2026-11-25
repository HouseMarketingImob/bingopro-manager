import { PADRAO_LABEL } from "@/lib/bingo";
import { cn } from "@/lib/utils";

const FAIXAS = [
  { chave: "um", rotulo: "Falta 1" },
  { chave: "dois", rotulo: "Faltam 2" },
  { chave: "tres", rotulo: "Faltam 3" },
  { chave: "mais", rotulo: "Faltam 4+" },
  { chave: "zero", rotulo: "Já bateram" },
];

// Quantas cartelas estão perto de bater no padrão da partida.
export default function CartelasResumo({ resumo, className }) {
  if (!resumo) return null;
  const { faixas, paraBater, analisadas, total, parcial, padrao } = resumo;

  return (
    <section className={cn("arena-panel p-3 sm:p-4", className)}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="arena-label">Cartelas para bater · {PADRAO_LABEL[padrao] || padrao}</p>
        <span className="text-[11px] text-muted-foreground">
          {analisadas} de {total} cartelas analisadas{parcial ? " (parcial)" : ""}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {FAIXAS.map((faixa) => {
          const destaque = faixa.chave === "um";
          return (
            <div
              key={faixa.chave}
              className={cn(
                "rounded-md border px-3 py-2",
                destaque ? "border-primary/60 bg-primary/10" : "border-border bg-secondary/30",
              )}
            >
              <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{faixa.rotulo}</p>
              <p
                className={cn(
                  "tabular font-display text-2xl font-bold",
                  destaque ? "text-primary" : "text-foreground",
                )}
              >
                {faixas[faixa.chave]}
              </p>
            </div>
          );
        })}
      </div>

      {paraBater.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Para bater:</span>
          {paraBater.map((identificador) => (
            <span
              key={identificador}
              className="tabular rounded border border-primary/40 bg-primary/10 px-2 py-0.5 font-display text-xs font-semibold text-primary"
            >
              {identificador}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}