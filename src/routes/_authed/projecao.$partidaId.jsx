import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Maximize2, Minimize2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import ProjectionBall from "@/components/arena/ProjectionBall";
import ProjectionBoard from "@/components/arena/ProjectionBoard";
import ProjectionUltimos from "@/components/arena/ProjectionUltimos";
import StatusBadge from "@/components/arena/StatusBadge";
import { Button } from "@/components/ui/button";
import { PADRAO_LABEL, STATUS_PARTIDA } from "@/lib/bingo";
import { obterProjecao } from "@/lib/sorteio-fns";

export const Route = createFileRoute("/_authed/projecao/$partidaId")({
  head: () => ({ meta: [{ title: "Telão · SORTE ARENA" }] }),
  loader: ({ params }) => obterProjecao({ data: { partida_id: params.partidaId } }),
  component: ProjecaoPage,
});

function ProjecaoPage() {
  const dados = Route.useLoaderData();
  const buscar = useServerFn(obterProjecao);
  const [estado, setEstado] = useState(dados);
  const [animacao, setAnimacao] = useState(null);
  const [recente, setRecente] = useState(null);
  const [telaCheia, setTelaCheia] = useState(false);
  const contagemRef = useRef(dados.bolas.length);
  const esperaRef = useRef(null);
  const partidaId = dados.partida.id;

  const atualizar = useCallback(async () => {
    try {
      setEstado(await buscar({ data: { partida_id: partidaId } }));
    } catch {
      // mantém o que está na tela
    }
  }, [buscar, partidaId]);

  useEffect(() => {
    const cancelar = base44.entities.BolaSorteada.subscribe(() => {
      clearTimeout(esperaRef.current);
      esperaRef.current = setTimeout(atualizar, 400);
    });
    const intervalo = setInterval(atualizar, 6000);
    const aoVoltar = () => {
      if (document.visibilityState === "visible") atualizar();
    };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      if (typeof cancelar === "function") cancelar();
      clearTimeout(esperaRef.current);
      clearInterval(intervalo);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [atualizar]);

  const total = estado.bolas.length;
  const ultima = total ? estado.bolas[total - 1].numero : null;

  useEffect(() => {
    if (total <= contagemRef.current || ultima === null) {
      contagemRef.current = total;
      return undefined;
    }
    contagemRef.current = total;
    setAnimacao({ numero: ultima, chave: `${ultima}-${total}` });
    const fim = setTimeout(() => {
      setAnimacao(null);
      setRecente(ultima);
    }, 1400);
    const limpa = setTimeout(() => setRecente(null), 3200);
    return () => {
      clearTimeout(fim);
      clearTimeout(limpa);
    };
  }, [total, ultima]);

  useEffect(() => {
    const aoMudar = () => setTelaCheia(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", aoMudar);
    return () => document.removeEventListener("fullscreenchange", aoMudar);
  }, []);

  const alternarTelaCheia = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  };

  const { partida, resumo } = estado;
  const numeros = estado.bolas.map((bola) => bola.numero);
  const animando = animacao?.numero ?? null;
  const marcados = animando === null ? numeros : numeros.filter((numero) => numero !== animando);
  const ultimos = estado.bolas.slice(-3);

  return (
    <div
      className="relative flex h-screen w-full flex-col gap-3 overflow-hidden bg-[#070A0F] p-3 sm:p-5"
      style={{
        backgroundImage:
          "radial-gradient(1100px 520px at 50% -12%, rgba(0,229,153,0.10), transparent 70%), radial-gradient(900px 480px at 105% 110%, rgba(0,240,255,0.07), transparent 70%)",
      }}
    >
      <header className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="hidden shrink-0 items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 sm:flex">
            <span className="h-2 w-2 rounded-full bg-primary shadow-[0_0_10px_rgba(0,229,153,0.9)]" />
            <span className="font-display text-[11px] font-bold uppercase tracking-[0.26em] text-primary">
              Sorte Arena
            </span>
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-[clamp(1.1rem,2.2vw,2.1rem)] font-bold leading-tight text-foreground">
              {partida.nome}
            </p>
            <p className="truncate text-[10px] uppercase tracking-[0.22em] text-muted-foreground sm:text-[11px]">
              {partida.evento_nome}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <StatusBadge
            status={partida.status}
            label={STATUS_PARTIDA[partida.status]}
            className="px-3 py-1.5 text-[11px]"
          />
          <Button size="icon" variant="ghost" aria-label="Tela cheia" onClick={alternarTelaCheia}>
            {telaCheia ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
          </Button>
        </div>
      </header>

      <main className="flex min-h-0 flex-1">
        <div className="mx-auto flex min-h-0 w-full max-w-[48rem] flex-col">
          <ProjectionBoard marcados={marcados} recente={recente} />
        </div>
      </main>

      <footer className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-3 overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.03] px-5 py-4">
        <div aria-hidden="true" className="absolute inset-y-0 left-0 w-[3px] bg-primary" />
        {resumo.minimo === null ? (
          <p className="font-display text-base text-muted-foreground">Nenhuma cartela gerada para este evento</p>
        ) : resumo.minimo === 0 ? (
          <p className="font-display text-[clamp(1.2rem,2.4vw,2.2rem)] font-bold text-primary">
            Temos ganhador! Confira a cartela.
          </p>
        ) : (
          <div className="flex flex-col">
            <span className="font-display text-[10px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">
              Para uma cartela bater · {PADRAO_LABEL[resumo.padrao] || resumo.padrao}
            </span>
            <div className="flex items-baseline gap-2">
              <span
                className="tabular font-display text-[clamp(2rem,4.6vw,4.2rem)] font-bold leading-none text-primary"
                style={{ textShadow: "0 0 44px rgba(0,229,153,0.45)" }}
              >
                {resumo.minimo}
              </span>
              <span className="font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                {resumo.minimo === 1 ? "número" : "números"}
              </span>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3">
          <span className="font-display text-[10px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">
            Últimos 3
          </span>
          <ProjectionUltimos bolas={ultimos} />
        </div>
      </footer>

      {animacao ? <ProjectionBall key={animacao.chave} numero={animacao.numero} /> : null}
    </div>
  );
}