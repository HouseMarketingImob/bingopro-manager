import { corDaBola, formatarBola, letraDaBola } from "@/lib/bingo";
import { cn } from "@/lib/utils";

export default function LastBallStage({ numero, sorteados = 0, restantes = 75, className, statusLabel = "Aguardando sorteio" }) {
  const temBola = typeof numero === "number";
  const cor = temBola ? corDaBola(numero) : "#00E599";

  return (
    <div
      className={cn(
        "relative flex flex-col justify-between overflow-hidden rounded-lg border border-border bg-[#0D1119] p-5 sm:p-6",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full blur-3xl"
        style={{ background: `${cor}22` }}
      />
      <div className="relative flex items-center justify-between">
        <p className="arena-label">Última bola</p>
        <span className="rounded-full border border-border bg-secondary/60 px-2.5 py-1 font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          {statusLabel}
        </span>
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center py-4">
        {temBola ? (
          <div className="flex items-end gap-3">
            <span
              className="font-display text-[clamp(2.5rem,6vw,4.5rem)] font-bold leading-none"
              style={{ color: cor, textShadow: `0 0 42px ${cor}66` }}
            >
              {letraDaBola(numero)}
            </span>
            <span className="font-display text-[clamp(4rem,9vw,8rem)] font-bold leading-[0.85] text-foreground tabular">
              {formatarBola(numero)}
            </span>
          </div>
        ) : (
          <div className="text-center">
            <p className="font-display text-[clamp(2rem,5vw,3rem)] font-bold leading-none text-muted-foreground/50">--</p>
            <p className="mt-2 text-sm text-muted-foreground">Nenhuma bola sorteada</p>
          </div>
        )}
      </div>

      <div className="relative grid grid-cols-2 gap-2">
        <div className="rounded-md border border-border bg-secondary/40 px-3 py-2.5">
          <p className="arena-label">Sorteadas</p>
          <p className="tabular font-display text-2xl font-bold text-foreground">{String(sorteados).padStart(2, "0")}</p>
        </div>
        <div className="rounded-md border border-border bg-secondary/40 px-3 py-2.5">
          <p className="arena-label">Restantes</p>
          <p className="tabular font-display text-2xl font-bold text-foreground">{String(restantes).padStart(2, "0")}</p>
        </div>
      </div>
    </div>
  );
}