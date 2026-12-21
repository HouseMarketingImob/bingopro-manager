import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Check, CirclePlay, Dices, Maximize2, Minimize2, MonitorPlay, Pause, Play, RotateCcw, Square, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import CartelasResumo from "@/components/arena/CartelasResumo";
import ConfirmDialog from "@/components/arena/ConfirmDialog";
import { Input } from "@/components/ui/input";
import LastBallStage from "@/components/arena/LastBallStage";
import MasterGrid from "@/components/arena/MasterGrid";
import StatusBadge from "@/components/arena/StatusBadge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { STATUS_PARTIDA, formatarBola, letraDaBola } from "@/lib/bingo";
import { alterarStatusPartida, desfazerSorteio, obterOperacao, resumoCartelas, sortearBola } from "@/lib/sorteio-fns";

export const Route = createFileRoute("/_authed/sorteio/$partidaId")({
  head: () => ({ meta: [{ title: "Operação de sorteio · Bingo Arena" }] }),
  loader: ({ params }) => obterOperacao({ data: { partida_id: params.partidaId } }),
  component: PainelSorteioPage,
});

function PainelSorteioPage() {
  const dados = Route.useLoaderData();
  const sortear = useServerFn(sortearBola);
  const desfazer = useServerFn(desfazerSorteio);
  const buscarResumo = useServerFn(resumoCartelas);
  const alterarStatus = useServerFn(alterarStatusPartida);

  const [partida, setPartida] = useState(dados.partida);
  const [bolas, setBolas] = useState(dados.bolas);
  const [auto, setAuto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [telaCheia, setTelaCheia] = useState(false);
  const [encerrarAberto, setEncerrarAberto] = useState(false);
  const [resumo, setResumo] = useState(dados.resumo);
  const [entrada, setEntrada] = useState("");
  const [pendente, setPendente] = useState(null);
  const [remover, setRemover] = useState(null);
  const entradaRef = useRef(null);
  const pendenteRef = useRef(null);

  const somenteLeitura = dados.perfil === "consulta";
  const encerrada = partida.status === "encerrada";
  const pausada = partida.status === "pausada";
  const sorteados = bolas.map((b) => b.numero);
  const ultima = sorteados.length ? sorteados[sorteados.length - 1] : null;
  const podeSortear = !somenteLeitura && !encerrada && !pausada && bolas.length < 75;

  const sortearRef = useRef(null);

  const atualizarResumo = useCallback(async () => {
    try {
      setResumo(await buscarResumo({ data: { partida_id: partida.id } }));
    } catch {
      // mantém o último resumo exibido
    }
  }, [buscarResumo, partida.id]);

  const executarSorteio = useCallback(
    async (numero) => {
      if (somenteLeitura) return false;
      if (encerrada || pausada) {
        setAuto(false);
        return false;
      }
      setOcupado(true);
      try {
        const resultado = await sortear({ data: { partida_id: partida.id, numero } });
        setBolas((atuais) => [
          ...atuais,
          { id: `local-${resultado.numero}`, numero: resultado.numero, letra: resultado.letra, ordem: resultado.ordem, sorteado_em: resultado.sorteado_em },
        ]);
        setPartida((atual) => ({ ...atual, status: "em_andamento", bolas_sorteadas: resultado.ordem, ultima_bola: resultado.numero }));
        setPendente(null);
        atualizarResumo();
        return true;
      } catch (erro) {
        toast.error(erro?.message || "Não foi possível sortear.");
        return false;
      } finally {
        setOcupado(false);
      }
    },
    [atualizarResumo, encerrada, pausada, partida.id, somenteLeitura, sortear],
  );

  useEffect(() => {
    sortearRef.current = executarSorteio;
  }, [executarSorteio]);

  useEffect(() => {
    if (!auto) return undefined;
    const timer = setInterval(() => sortearRef.current?.(), 4000);
    return () => clearInterval(timer);
  }, [auto]);

  useEffect(() => {
    if (!podeSortear) setAuto(false);
  }, [podeSortear]);

  useEffect(() => {
    const aoMudar = () => setTelaCheia(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", aoMudar);
    return () => document.removeEventListener("fullscreenchange", aoMudar);
  }, []);

  useEffect(() => {
    const aoTeclar = (evento) => {
      if (evento.code !== "Space") return;
      if (pendenteRef.current !== null) return;
      const alvo = document.activeElement?.tagName;
      if (["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(alvo)) return;
      evento.preventDefault();
      sortearRef.current?.();
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, []);

  useEffect(() => {
    pendenteRef.current = pendente;
  }, [pendente]);

  useEffect(() => {
    const aoEscapar = (evento) => {
      if (evento.key !== "Escape") return;
      if (pendenteRef.current === null) return;
      setPendente(null);
      setEntrada("");
      entradaRef.current?.focus();
    };
    window.addEventListener("keydown", aoEscapar);
    return () => window.removeEventListener("keydown", aoEscapar);
  }, []);

  const alternarTelaCheia = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      toast.error("O navegador não permitiu tela cheia.");
    }
  };

  const executarDesfazer = async (numero) => {
    if (somenteLeitura || encerrada) return;
    setOcupado(true);
    try {
      const resultado = await desfazer({ data: { partida_id: partida.id, numero } });
      setBolas((atuais) => (numero ? atuais.filter((bola) => bola.numero !== numero) : atuais.slice(0, -1)));
      setPartida((atual) => ({ ...atual, bolas_sorteadas: resultado.restantes }));
      toast.success(`Bola ${letraDaBola(resultado.numero)}-${formatarBola(resultado.numero)} retirada.`);
      atualizarResumo();
    } catch (erro) {
      toast.error(erro?.message || "Não foi possível desfazer.");
    } finally {
      setOcupado(false);
    }
  };

  const registrarNumero = async (evento) => {
    evento.preventDefault();
    const numero = Number(entrada);
    if (!Number.isInteger(numero) || numero < 1 || numero > 75) {
      toast.error("Digite um número entre 1 e 75.");
      return;
    }
    if (sorteados.includes(numero)) {
      toast.error(`A bola ${formatarBola(numero)} já foi sorteada.`);
      setEntrada("");
      setPendente(null);
      entradaRef.current?.focus();
      return;
    }
    if (pendente !== numero) {
      setPendente(numero);
      entradaRef.current?.select();
      return;
    }
    const registrou = await executarSorteio(numero);
    setPendente(null);
    setEntrada("");
    entradaRef.current?.focus();
    if (registrou) toast.success(`Bola ${letraDaBola(numero)}-${formatarBola(numero)} transmitida ao telão.`);
  };

  const confirmarPendente = async () => {
    if (pendente === null) return;
    const numero = pendente;
    setPendente(null);
    setEntrada("");
    const registrou = await executarSorteio(numero);
    if (registrou) toast.success(`Bola ${letraDaBola(numero)}-${formatarBola(numero)} transmitida ao telão.`);
    entradaRef.current?.focus();
  };

  // Clique na grade: seleciona o número e pede a mesma confirmação do teclado.
  const selecionarNumero = (numero) => {
    if (!podeSortear || sorteados.includes(numero)) return;
    if (pendente === numero) {
      confirmarPendente();
      return;
    }
    setPendente(numero);
    setEntrada(String(numero).padStart(2, "0"));
    entradaRef.current?.focus();
  };

  const retirarBola = async () => {
    const alvo = remover;
    setRemover(null);
    if (!alvo) return;
    await executarDesfazer(alvo.numero);
  };

  const mudarStatus = async (acao) => {
    try {
      const atualizada = await alterarStatus({ data: { partida_id: partida.id, acao } });
      setPartida((atual) => ({ ...atual, status: atualizada.status }));
      if (acao === "pausar" || acao === "encerrar") setAuto(false);
      toast.success(acao === "pausar" ? "Partida pausada." : acao === "retomar" ? "Partida retomada." : "Partida encerrada.");
    } catch (erro) {
      toast.error(erro?.message || "Não foi possível alterar o status.");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#080B10]">
      <header className="flex flex-wrap items-center gap-3 border-b border-border bg-[#0B0E14]/90 px-3 py-2.5 sm:px-5">
        <Button asChild size="icon" variant="ghost" aria-label="Voltar">
          <Link to="/sorteio">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-base font-bold text-foreground sm:text-lg">{partida.nome}</p>
          <p className="truncate text-xs text-muted-foreground">{partida.evento_nome}</p>
        </div>
        <StatusBadge status={partida.status} label={STATUS_PARTIDA[partida.status]} />
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="secondary" className="gap-1.5" asChild>
            <Link to="/projecao/$partidaId" params={{ partidaId: partida.id }} target="_blank" rel="noopener noreferrer">
              <MonitorPlay className="h-4 w-4" />
              <span className="hidden sm:inline">Abrir telão</span>
            </Link>
          </Button>
          <Button size="icon" variant="ghost" aria-label="Tela cheia" onClick={alternarTelaCheia}>
            {telaCheia ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
          </Button>
        </div>
      </header>

      <main className="flex-1 px-3 pb-32 pt-3 sm:px-5 lg:pb-4">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,34fr)_minmax(0,66fr)]">
          <div className="flex flex-col gap-3">
            <LastBallStage
              numero={ultima}
              ultimos={bolas.slice(-3)}
              sorteados={bolas.length}
              restantes={75 - bolas.length}
              statusLabel={STATUS_PARTIDA[partida.status]}
              className="min-h-[260px] flex-1"
            />

            {!somenteLeitura && (
              <div className="arena-panel flex items-center justify-between p-3">
                <div>
                  <p className="font-display text-sm font-semibold text-foreground">Sorteio automático</p>
                  <p className="text-[11px] text-muted-foreground">Uma bola a cada 4 segundos</p>
                </div>
                <Switch checked={auto} onCheckedChange={setAuto} disabled={!podeSortear} aria-label="Sorteio automático" />
              </div>
            )}

            {!somenteLeitura && (
              <div className="hidden gap-2 lg:flex">
                <Button
                  size="lg"
                  className="h-16 flex-1 gap-2 font-display text-base font-bold uppercase tracking-wide"
                  disabled={!podeSortear || ocupado}
                  onClick={() => executarSorteio()}
                >
                  <CirclePlay className="h-5 w-5" /> Sortear próxima bola
                </Button>
                <Button
                  size="icon"
                  variant="secondary"
                  className="h-16 w-16"
                  aria-label="Desfazer último sorteio"
                  disabled={!bolas.length || encerrada || somenteLeitura || ocupado}
                  onClick={() => executarDesfazer()}
                >
                  <RotateCcw className="h-5 w-5" />
                </Button>
              </div>
            )}

            {!somenteLeitura && (
              <div className="flex gap-2">
                {partida.status === "em_andamento" ? (
                  <Button variant="secondary" className="h-11 flex-1 gap-2" onClick={() => mudarStatus("pausar")}>
                    <Pause className="h-4 w-4" /> Pausar
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    className="h-11 flex-1 gap-2"
                    disabled={encerrada}
                    onClick={() => mudarStatus("retomar")}
                  >
                    <Play className="h-4 w-4" /> Continuar
                  </Button>
                )}
                <Button
                  variant="secondary"
                  className="h-11 flex-1 gap-2 text-destructive"
                  disabled={encerrada}
                  onClick={() => setEncerrarAberto(true)}
                >
                  <Square className="h-4 w-4" /> Encerrar
                </Button>
              </div>
            )}
          </div>

          <div className="arena-panel p-3 sm:p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="arena-label">Registrar bola sorteada</p>
              <span className="rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 font-display text-[11px] font-semibold text-primary">
                {bolas.length}/75
              </span>
            </div>

            {!somenteLeitura && (
              <form onSubmit={registrarNumero} className="flex gap-2">
                <Input
                  ref={entradaRef}
                  value={entrada}
                  onChange={(evento) => {
                    setEntrada(evento.target.value.replace(/\D/g, "").slice(0, 2));
                    setPendente(null);
                  }}
                  inputMode="numeric"
                  autoFocus
                  aria-label="Número sorteado"
                  placeholder="00"
                  className="tabular h-14 flex-1 text-center font-display text-2xl font-bold tracking-[0.2em]"
                  disabled={!podeSortear || ocupado}
                />
                <Button
                  type="submit"
                  className="h-14 gap-2 px-6 font-display text-sm font-bold uppercase tracking-wide"
                  disabled={!podeSortear || ocupado}
                >
                  {pendente !== null && pendente === Number(entrada) ? (
                    <>
                      <Check className="h-5 w-5" /> Confirmar
                    </>
                  ) : (
                    <>
                      <Dices className="h-5 w-5" /> Registrar
                    </>
                  )}
                </Button>
              </form>
            )}
            {!somenteLeitura && pendente !== null && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary/50 bg-primary/10 px-3 py-2">
                <div>
                  <p className="font-display text-sm font-bold text-primary">
                    Transmitir {letraDaBola(pendente)}-{formatarBola(pendente)} ao telão?
                  </p>
                  <p className="text-[11px] text-muted-foreground">Enter, novo clique no número ou o botão confirmar · Esc cancela</p>
                </div>
                <Button size="sm" className="gap-1.5" onClick={confirmarPendente} disabled={ocupado}>
                  <Check className="h-4 w-4" /> Confirmar
                </Button>
              </div>
            )}
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              {somenteLeitura
                ? "Perfil de consulta: apenas acompanhamento."
                : pendente !== null
                  ? "O número ainda não foi para a tela. Confirme para transmitir."
                  : "Digite o número que saiu na urna ou clique na grade: confirme para transmitir ao telão."}
            </p>

            <div className="mt-3 border-t border-border pt-3">
              <p className="arena-label mb-2">Grade · situação</p>
              <MasterGrid
                sorteados={sorteados}
                onPick={podeSortear ? selecionarNumero : undefined}
                className="mx-auto max-w-2xl"
              />
            </div>
          </div>
        </div>

        <CartelasResumo resumo={resumo} className="mt-3" />

        <section className="arena-panel mt-3 p-3 sm:p-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="arena-label">Histórico de sorteios</p>
            <span className="text-[11px] text-muted-foreground">Tecla espaço sorteia</span>
          </div>
          {bolas.length === 0 ? (
            <p className="py-3 text-sm text-muted-foreground">Nenhuma bola sorteada ainda.</p>
          ) : (
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {bolas.map((bola, indice) => (
                <div
                  key={bola.id || `${bola.numero}-${indice}`}
                  className="relative shrink-0 rounded-md border border-primary/30 bg-primary/10 px-2.5 py-1.5 pr-4 text-center"
                >
                  <p className="text-[9px] leading-none text-muted-foreground">{indice + 1}º</p>
                  <p className="tabular font-display text-sm font-bold text-primary">
                    {letraDaBola(bola.numero)}-{formatarBola(bola.numero)}
                  </p>
                  {!somenteLeitura && !encerrada && (
                    <button
                      type="button"
                      onClick={() => setRemover(bola)}
                      aria-label={`Retirar a bola ${formatarBola(bola.numero)}`}
                      className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-destructive text-destructive-foreground"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {!somenteLeitura && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-[#0B0E14]/95 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 lg:hidden">
          <div className="flex gap-2">
            <Button
              size="lg"
              className="h-[60px] flex-1 gap-2 font-display text-base font-bold uppercase tracking-wide"
              disabled={!podeSortear || ocupado}
              onClick={() => executarSorteio()}
            >
              <Dices className="h-5 w-5" /> Sortear próxima bola
            </Button>
            <Button
              size="icon"
              variant="secondary"
              className="h-[60px] w-[60px]"
              aria-label="Desfazer último sorteio"
              disabled={!bolas.length || encerrada || ocupado}
              onClick={() => executarDesfazer()}
            >
              <RotateCcw className="h-5 w-5" />
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={encerrarAberto}
        onOpenChange={setEncerrarAberto}
        title="Encerrar a partida?"
        description="Após encerrar, não será possível sortear nem desfazer bolas. O histórico permanece disponível para conferência e relatórios."
        confirmLabel="Encerrar partida"
        destructive
        onConfirm={() => mudarStatus("encerrar")}
      />

      <ConfirmDialog
        open={Boolean(remover)}
        onOpenChange={(aberto) => {
          if (!aberto) setRemover(null);
        }}
        title={remover ? `Retirar a bola ${letraDaBola(remover.numero)}-${formatarBola(remover.numero)}?` : "Retirar bola"}
        description="Use quando o número foi digitado errado. A bola volta a ficar disponível e as demais são renumeradas na ordem."
        confirmLabel="Retirar bola"
        destructive
        onConfirm={retirarBola}
      />
    </div>
  );
}