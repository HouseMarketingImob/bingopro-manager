import { corDaBola, formatarBola, letraDaBola } from "@/lib/bingo";
import { cn } from "@/lib/utils";

// As três últimas bolas cantadas, desenhadas como bolas.
export default function ProjectionUltimos({ bolas = [], className }) {
  if (!bolas.length) {
    return <span className={cn("text-sm text-muted-foreground", className)}>Aguardando o primeiro número</span>;
  }

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      {bolas.map((bola, indice) => {
        const atual = indice === bolas.length - 1;
        const cor = corDaBola(bola.numero);
        return (
          <div
            key={`${bola.numero}-${bola.ordem}`}
            className="flex aspect-square items-center justify-center rounded-full border-2"
            style={{
              width: atual ? "clamp(3rem,8vh,4.6rem)" : "clamp(2.3rem,6vh,3.4rem)",
              borderColor: atual ? cor : `${cor}4d`,
              background: `radial-gradient(circle at 34% 26%, ${cor}4d, #0a0e15 76%)`,
              boxShadow: atual
                ? `0 0 34px -6px ${cor}, inset 0 2px 6px rgba(255,255,255,0.12)`
                : "inset 0 2px 6px rgba(255,255,255,0.06)",
            }}
          >
            <div className="flex flex-col items-center leading-none">
              <span
                className="font-display text-[9px] font-bold tracking-[0.2em]"
                style={{ color: atual ? cor : `${cor}cc` }}
              >
                {letraDaBola(bola.numero)}
              </span>
              <span
                className={cn(
                  "tabular font-display font-bold",
                  atual ? "text-lg text-foreground sm:text-xl" : "text-sm text-muted-foreground sm:text-base",
                )}
              >
                {formatarBola(bola.numero)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}