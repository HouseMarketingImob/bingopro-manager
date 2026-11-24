import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarDays,
  CirclePlay,
  Layers,
  Maximize2,
  Radio,
  ScanSearch,
  Ticket,
  Trophy,
} from "lucide-react";
import { useState } from "react";
import MasterGrid from "@/components/arena/MasterGrid";
import PageHeader from "@/components/arena/PageHeader";
import StatTile from "@/components/arena/StatTile";
import StatusBadge from "@/components/arena/StatusBadge";
import LastBallStage from "@/components/arena/LastBallStage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PADRAO_LABEL, STATUS_PARTIDA } from "@/lib/bingo";
import { obterDashboard } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/_shell/")({
  head: () => ({ meta: [{ title: "Dashboard · Bingo Arena" }] }),
  loader: () => obterDashboard(),
  component: DashboardPage,
});

function DashboardPage() {
  const dados = Route.useLoaderData();
  const navigate = useNavigate();
  const [cartela, setCartela] = useState("");

  const destaque = dados.destaque;
  const bolas = dados.bolas || [];
  const ultima = bolas.length ? bolas[bolas.length - 1] : null;
  const total = dados.totais;

  const conferir = (e) => {
    e.preventDefault();
    navigate({ to: "/conferencia", search: { cartela: cartela.trim() } });
  };

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle={dados.eventoAtivo ? `${dados.eventoAtivo.nome} · operação em tempo real` : "Visão geral da operação."}
        actions={
          <>
            <Button asChild variant="secondary" className="gap-2">
              <Link to="/eventos">
                <CalendarDays className="h-4 w-4" /> Criar evento
              </Link>
            </Button>
            <Button asChild className="gap-2">
              <Link to="/cartelas">
                <Ticket className="h-4 w-4" /> Gerar cartelas
              </Link>
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatTile label="Eventos" value={total.eventos} hint="cadastrados" icon={CalendarDays} />
        <StatTile label="Partidas realizadas" value={total.partidasRealizadas} hint="encerradas" icon={Layers} accent="cyan" />
        <StatTile
          label="Cartelas geradas"
          value={total.cartelas.toLocaleString("pt-BR")}
          hint="em todos os eventos"
          icon={Ticket}
          accent="amber"
        />
        <StatTile label="Em andamento" value={total.emAndamento} hint={destaque?.evento_nome || "sem partida ativa"} icon={Radio} accent="rose" />
        <StatTile
          label="Última partida"
          value={dados.ultimaPartida?.nome || "—"}
          hint={dados.ultimaPartida ? STATUS_PARTIDA[dados.ultimaPartida.status] : "nenhuma partida"}
          icon={Trophy}
          accent="violet"
        />
      </div>

      <section className="mb-4 grid gap-4 lg:grid-cols-[minmax(0,35fr)_minmax(0,65fr)]">
        <LastBallStage
          numero={ultima}
          sorteados={bolas.length}
          restantes={75 - bolas.length}
          statusLabel={destaque ? STATUS_PARTIDA[destaque.status] : "Sem partida"}
        />
        <div className="arena-panel p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="arena-label">Grade mestra · 75 bolas</p>
              <p className="font-display text-lg font-semibold text-foreground">{destaque?.nome || "Nenhuma partida ativa"}</p>
            </div>
            <span className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
              {bolas.length} / 75
            </span>
          </div>
          <MasterGrid sorteados={bolas} />
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="arena-panel flex flex-col justify-between p-4 sm:p-5">
          <div className="mb-4">
            <p className="arena-label">Operação</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {destaque ? `${destaque.evento_nome} · ${STATUS_PARTIDA[destaque.status]}` : "Crie uma partida para começar a sortear."}
            </p>
          </div>
          <Button asChild size="lg" className="h-16 w-full gap-2 font-display text-base font-bold uppercase tracking-wide">
            <Link to={destaque ? "/sorteio/$partidaId" : "/sorteio"} params={destaque ? { partidaId: destaque.id } : undefined}>
              <CirclePlay className="h-5 w-5" /> Sortear próxima bola
            </Link>
          </Button>
          <Link
            to={destaque ? "/sorteio/$partidaId" : "/sorteio"}
            params={destaque ? { partidaId: destaque.id } : undefined}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary"
          >
            <Maximize2 className="h-3.5 w-3.5" /> Abrir painel em tela cheia
          </Link>
        </div>

        <div className="arena-panel p-4 sm:p-5">
          <p className="arena-label">Conferência rápida</p>
          <p className="mb-3 mt-1 text-sm text-muted-foreground">Informe o identificador da cartela para validar.</p>
          <form onSubmit={conferir} className="flex gap-2">
            <Input
              value={cartela}
              onChange={(e) => setCartela(e.target.value.toUpperCase())}
              placeholder="Ex.: C0042"
              className="h-11 font-display text-base"
            />
            <Button type="submit" className="h-11 gap-1.5">
              <ScanSearch className="h-4 w-4" /> Conferir
            </Button>
          </form>
          <div className="mt-3 space-y-1.5 rounded-md border border-dashed border-border bg-secondary/30 px-3 py-2.5 text-xs text-muted-foreground">
            {dados.partidasAtivas.length === 0 ? (
              <p>Nenhuma partida em andamento.</p>
            ) : (
              dados.partidasAtivas.map((partida) => (
                <Link
                  key={partida.id}
                  to="/sorteio/$partidaId"
                  params={{ partidaId: partida.id }}
                  className="flex items-center justify-between gap-2 rounded px-1 py-0.5 hover:text-primary"
                >
                  <span className="truncate">{partida.nome}</span>
                  <span className="tabular shrink-0 text-foreground">{partida.bolas_sorteadas || 0}/75</span>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="arena-panel p-4 sm:p-5">
          <p className="arena-label">Padrões ativos</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(dados.premiacoes.length ? dados.premiacoes.map((p) => p.padrao) : ["linha", "diagonal", "cartela_cheia"]).map((padrao, i) => (
              <span key={`${padrao}-${i}`} className="rounded-full border border-border bg-secondary/60 px-2.5 py-1 text-[11px] font-medium text-foreground">
                {PADRAO_LABEL[padrao] || padrao}
              </span>
            ))}
          </div>
          <div className="mt-4 flex items-end justify-between border-t border-border pt-3">
            <div className="min-w-0">
              <p className="arena-label">Prêmio principal</p>
              <p className="tabular truncate font-display text-xl font-bold text-primary">
                {dados.premiacoes[0]?.valor || dados.premiacoes[0]?.nome || "—"}
              </p>
            </div>
            <Link to="/eventos" className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary">
              Premiações <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {destaque && (
            <div className="mt-3">
              <StatusBadge status={destaque.status} label={STATUS_PARTIDA[destaque.status]} />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}