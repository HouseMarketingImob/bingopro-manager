import { corDaBola, formatarBola, letraDaBola } from "@/lib/bingo";

// Bola gigante que aparece no centro e encolhe (zoom out) até sumir.
export default function ProjectionBall({ numero }) {
  if (typeof numero !== "number") return null;
  const cor = corDaBola(numero);

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center">
      <div
        className="projection-ball flex aspect-square w-[46vh] items-center justify-center rounded-full border-4"
        style={{
          borderColor: cor,
          background: `radial-gradient(circle at 35% 28%, ${cor}55, #0b0e14 72%)`,
          boxShadow: `0 0 90px -10px ${cor}`,
        }}
      >
        <div className="flex items-end gap-3">
          <span className="font-display text-[clamp(2rem,7vh,5rem)] font-bold leading-none" style={{ color: cor }}>
            {letraDaBola(numero)}
          </span>
          <span className="font-display text-[clamp(4rem,17vh,12rem)] font-bold leading-[0.8] tabular text-foreground">
            {formatarBola(numero)}
          </span>
        </div>
      </div>
    </div>
  );
}