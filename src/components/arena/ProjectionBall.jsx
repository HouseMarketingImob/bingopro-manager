import { corDaBola, formatarBola, letraDaBola } from "@/lib/bingo";

// Bola gigante que aparece no centro e encolhe (zoom out) até sumir.
export default function ProjectionBall({ numero }) {
  if (typeof numero !== "number") return null;
  const cor = corDaBola(numero);

  return (
    <div className="projection-veil pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-[#05070B]/65">
      <div
        className="projection-ball relative flex aspect-square w-[46vh] items-center justify-center rounded-full border-4"
        style={{
          borderColor: cor,
          background: `radial-gradient(circle at 34% 26%, ${cor}66, #0a0e15 74%)`,
          boxShadow: `0 0 120px -10px ${cor}, inset 0 6px 24px rgba(255,255,255,0.14)`,
        }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-3 rounded-full border"
          style={{ borderColor: `${cor}33` }}
        />
        <div className="flex items-end gap-3">
          <span className="font-display text-[clamp(2rem,7vh,5rem)] font-bold leading-none" style={{ color: cor }}>
            {letraDaBola(numero)}
          </span>
          <span
            className="font-display text-[clamp(4rem,17vh,12rem)] font-bold leading-[0.8] tabular text-foreground"
            style={{ textShadow: `0 0 60px ${cor}99` }}
          >
            {formatarBola(numero)}
          </span>
        </div>
      </div>
    </div>
  );
}