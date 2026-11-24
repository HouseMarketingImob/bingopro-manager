import { COLUNAS, matrizDaCartela } from "@/lib/bingo";
import { cn } from "@/lib/utils";

export default function CartelaCard({ cartela, marcados = [], className, compacto = false }) {
  const marcadosSet = new Set(marcados);
  const linhas = matrizDaCartela(cartela);

  return (
    <div className={cn("overflow-hidden rounded-lg border border-border bg-card", className)}>
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <span className="font-display text-sm font-bold tracking-wide text-foreground">{cartela.identificador}</span>
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">Cartela nº {cartela.numero}</span>
      </div>
      <div className="grid grid-cols-5 gap-1 p-2">
        {COLUNAS.map((coluna) => (
          <div
            key={coluna.letra}
            className="rounded-sm py-1 text-center font-display text-sm font-bold"
            style={{ color: coluna.cor, backgroundColor: `${coluna.cor}1a` }}
          >
            {coluna.letra}
          </div>
        ))}
        {linhas.map((linha, r) =>
          linha.map((valor, c) => {
            const livre = valor === null;
            const marcado = !livre && marcadosSet.has(valor);
            return (
              <div
                key={`${r}-${c}`}
                className={cn(
                  "tabular grid place-items-center rounded-sm border font-display font-semibold",
                  compacto ? "h-7 text-xs" : "h-9 text-sm",
                  livre
                    ? "border-border/60 bg-secondary/40 text-[9px] uppercase tracking-wider text-muted-foreground"
                    : marcado
                      ? "border-primary/60 bg-primary/20 text-primary"
                      : "border-border bg-secondary/30 text-foreground",
                )}
              >
                {livre ? "Livre" : valor}
              </div>
            );
          }),
        )}
      </div>
    </div>
  );
}