import { PADRAO_LABEL } from "@/lib/bingo";
import { cn } from "@/lib/utils";

const FAIXAS = [
  { chave: "um", rotulo: "Falta 1" },
  { chave: "dois", rotulo: "Faltam 2" },
  { chave: "tres", rotulo: "Faltam 3" },
  { chave: "mais", rotulo: "Faltam 4+" },
  { chave: "zero", rotulo: "Já bateram" },
];

const CORES = { 0: "#00E599", 1: "#FFB020", 2: "#00F0FF", 3: "#A78BFA" };

// Quantas cartelas estão perto de bater no padrão da partida.
export default function CartelasResumo({ resumo, className }) {
  if (!resumo) return null;
  const { faixas, proximas = [], analisadas, total, parcial, padrao } = resumo;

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

      {proximas.length > 0 && (
        <div className="mt-3 border-t border-border pt-3">
          <p className="mb-2 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
            Cartelas mais próximas de bater
          </p>
          <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
            {proximas.map((cartela) => {
              const cor = CORES[cartela.faltam] || "#8A96A8";
              return (
                <li
                  key={cartela.identificador}
                  className="flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5"
                  style={{ borderColor: `${cor}55`, backgroundColor: `${cor}12` }}
                >
                  <span className="tabular truncate font-display text-sm font-bold text-foreground">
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
        </div>
      )}
    </section>
  );
}