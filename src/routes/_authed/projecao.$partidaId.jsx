import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Maximize2, Minimize2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import ProjectionBall from "@/components/arena/ProjectionBall";
import ProjectionBoard from "@/components/arena/ProjectionBoard";
import StatusBadge from "@/components/arena/StatusBadge";
import { Button } from "@/components/ui/button";
import { STATUS_PARTIDA, corDaBola, formatarBola, letraDaBola } from "@/lib/bingo";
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
    const intervalo = setInterval(atualizar, 15000);
    return () => {
      if (typeof cancelar === "function") cancelar();
      clearTimeout(esperaRef.current);
      clearInterval(intervalo);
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
    <div className="flex h-screen w-full flex-col gap-3 overflow-hidden bg-[#080B10] p-3 sm:p-5">
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-display text-[clamp(1rem,2vw,1.9rem)] font-bold text-foreground">{partida.nome}</p>
          <p className="truncate text-xs text-muted-foreground sm:text-sm">{partida.evento_nome}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <StatusBadge status={partida.status} label={STATUS_PARTIDA[partida.status]} />
          <Button size="icon" variant="ghost" aria-label="Tela cheia" onClick={alternarTelaCheia}>
            {telaCheia ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
          </Button>
        </div>
      </header>

      <main className="min-h-0 flex-1">
        <ProjectionBoard marcados={marcados} recente={recente} />
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-[#0D1119] px-4 py-3">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          {resumo.minimo === null ? (
            <p className="font-display text-base text-muted-foreground">Nenhuma cartela gerada para este evento</p>
          ) : resumo.minimo === 0 ? (
            <p className="font-display text-[clamp(1.1rem,2.2vw,2rem)] font-bold text-primary">
              Temos ganhador! Confira a cartela.
            </p>
          ) : (
            <>
              <span className="arena-label">Para uma cartela bater faltam</span>
              <span className="tabular font-display text-[clamp(1.7rem,3.6vw,3.2rem)] font-bold leading-none text-primary">
                {resumo.minimo}
              </span>
              <span className="font-display text-[clamp(0.9rem,1.5vw,1.3rem)] text-muted-foreground">
                {resumo.minimo === 1 ? "número" : "números"}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="arena-label mr-1 hidden sm:inline">Últimos 3</span>
          {ultimos.length === 0 ? (
            <span className="text-sm text-muted-foreground">Aguardando o primeiro número</span>
          ) : (
            ultimos.map((bola, indice) => {
              const atual = indice === ultimos.length - 1;
              const cor = corDaBola(bola.numero);
              return (
                <div
                  key={`${bola.numero}-${bola.ordem}`}
                  className="flex items-center justify-center gap-1.5 rounded-md border px-2 py-1.5"
                  style={
                    atual
                      ? { borderColor: `${cor}88`, backgroundColor: `${cor}1c` }
                      : { borderColor: "hsl(var(--border))" }
                  }
                >
                  <span className="font-display text-sm font-bold" style={{ color: cor }}>
                    {letraDaBola(bola.numero)}
                  </span>
                  <span
                    className={
                      atual
                        ? "tabular font-display text-2xl font-bold leading-none text-foreground"
                        : "tabular font-display text-lg font-bold leading-none text-muted-foreground"
                    }
                  >
                    {formatarBola(bola.numero)}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </footer>

      {animacao ? <ProjectionBall key={animacao.chave} numero={animacao.numero} /> : null}
    </div>
  );
}