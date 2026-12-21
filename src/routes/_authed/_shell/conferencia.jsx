import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, CheckCircle2, Loader2, ScanSearch, Trophy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import EmptyState from "@/components/arena/EmptyState";
import PageHeader from "@/components/arena/PageHeader";
import CartelaCard from "@/components/bingo/CartelaCard";
import GanhadorDialog from "@/components/forms/GanhadorDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PADROES, PADRAO_LABEL, STATUS_PARTIDA } from "@/lib/bingo";
import { listarPartidas } from "@/lib/server-fns";
import { conferirCartelaOperacao } from "@/lib/sorteio-fns";

export const Route = createFileRoute("/_authed/_shell/conferencia")({
  head: () => ({ meta: [{ title: "Conferência · Bingo Arena" }] }),
  loader: () => listarPartidas(),
  validateSearch: (search) => ({ cartela: typeof search.cartela === "string" ? search.cartela : undefined }),
  component: ConferenciaPage,
});

function ConferenciaPage() {
  const partidas = Route.useLoaderData();
  const search = Route.useSearch();
  const conferir = useServerFn(conferirCartelaOperacao);

  const inicial = partidas.find((p) => p.status === "em_andamento") || partidas[0];
  const [partidaId, setPartidaId] = useState(inicial?.id || "");
  const [identificador, setIdentificador] = useState(search.cartela || "");
  const [padrao, setPadrao] = useState(inicial?.padrao_principal || "cartela_cheia");
  const [resultado, setResultado] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [ganhadorAberto, setGanhadorAberto] = useState(false);
  const jaConferiu = useRef(false);

  const executar = async (valorCartela) => {
    const alvo = (valorCartela ?? identificador).trim().toUpperCase();
    if (!partidaId || !alvo) {
      toast.error("Selecione a partida e informe a cartela.");
      return;
    }
    setCarregando(true);
    try {
      const resposta = await conferir({ data: { partida_id: partidaId, identificador: alvo, padrao } });
      setResultado(resposta);
      if (!resposta.encontrada) toast.error("Cartela não encontrada neste evento.");
    } catch (erro) {
      toast.error(erro?.message || "Não foi possível conferir.");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    if (search.cartela && partidaId && !jaConferiu.current) {
      jaConferiu.current = true;
      executar(search.cartela);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.cartela, partidaId]);

  return (
    <div>
      <PageHeader title="Conferência de cartelas" subtitle="Compare a cartela com as bolas sorteadas e valide o ganhador." />

      {partidas.length === 0 ? (
        <EmptyState icon={ScanSearch} title="Nenhuma partida disponível" description="Crie uma partida para conferir cartelas." />
      ) : (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
          <section className="arena-panel h-fit p-4 sm:p-5">
            <p className="arena-label">Dados da conferência</p>
            <div className="mt-3 space-y-3">
              <div className="space-y-1.5">
                <Label>Partida</Label>
                <Select value={partidaId} onValueChange={setPartidaId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {partidas.map((partida) => (
                      <SelectItem key={partida.id} value={partida.id}>
                        {partida.nome} · {STATUS_PARTIDA[partida.status]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cartela">Identificador da cartela</Label>
                <Input
                  id="cartela"
                  value={identificador}
                  onChange={(e) => setIdentificador(e.target.value.toUpperCase())}
                  placeholder="Ex.: C0042"
                  className="h-12 font-display text-lg tracking-wide"
                  onKeyDown={(e) => e.key === "Enter" && executar()}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Padrão a verificar</Label>
                <Select value={padrao} onValueChange={setPadrao}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PADROES.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button className="h-12 w-full gap-2 font-display uppercase tracking-wide" onClick={() => executar()} disabled={carregando}>
                {carregando ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanSearch className="h-4 w-4" />}
                {carregando ? "Conferindo…" : "Conferir cartela"}
              </Button>
              <p className="text-xs text-muted-foreground">
                O resultado é registrado na auditoria. O ganhador só é declarado após confirmação do operador.
              </p>
            </div>
          </section>

          <section className="arena-panel p-4 sm:p-5">
            {!resultado ? (
              <EmptyState icon={ScanSearch} title="Aguardando conferência" description="Informe o identificador para comparar a cartela com as bolas sorteadas." />
            ) : !resultado.encontrada ? (
              <div className="flex items-start gap-3 rounded-md border border-destructive/40 bg-destructive/10 p-4">
                <AlertTriangle className="mt-0.5 h-5 w-5 text-destructive" />
                <div>
                  <p className="font-display font-semibold text-foreground">Cartela não encontrada</p>
                  <p className="text-sm text-muted-foreground">
                    Não existe cartela "{resultado.identificador}" no evento desta partida.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
                <CartelaCard cartela={resultado.cartela} marcados={resultado.sorteados} />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {resultado.vencedor ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
                        <CheckCircle2 className="h-4 w-4" /> Padrão completo
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB020]/40 bg-[#FFB020]/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#FFB020]">
                        <AlertTriangle className="h-4 w-4" /> Padrão incompleto
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground">{PADRAO_LABEL[resultado.padrao] || resultado.padrao}</span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-md border border-border bg-secondary/40 p-3">
                      <p className="arena-label">Marcados</p>
                      <p className="tabular font-display text-2xl font-bold text-foreground">
                        {resultado.marcados}/{resultado.total}
                      </p>
                    </div>
                    <div className="rounded-md border border-border bg-secondary/40 p-3">
                      <p className="arena-label">Faltam</p>
                      <p className="tabular font-display text-2xl font-bold text-foreground">{resultado.faltantesGerais.length}</p>
                    </div>
                  </div>

                  <div className="mt-3">
                    <p className="arena-label">Números faltantes</p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {resultado.faltantesGerais.length === 0 ? (
                        <span className="text-sm text-primary">Cartela completa.</span>
                      ) : (
                        resultado.faltantesGerais.map((numero) => (
                          <span key={numero} className="tabular rounded border border-border bg-secondary/50 px-1.5 py-0.5 text-xs text-muted-foreground">
                            {numero}
                          </span>
                        ))
                      )}
                    </div>
                  </div>

                  <Button
                    className="mt-4 w-full gap-2"
                    disabled={!resultado.vencedor}
                    onClick={() => setGanhadorAberto(true)}
                  >
                    <Trophy className="h-4 w-4" /> Registrar ganhador
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {resultado?.encontrada && (
        <GanhadorDialog
          open={ganhadorAberto}
          onOpenChange={setGanhadorAberto}
          partidaId={partidaId}
          identificador={resultado.cartela.identificador}
          premiacoes={resultado.premiacoes || []}
          padrao={resultado.padrao}
        />
      )}
    </div>
  );
}