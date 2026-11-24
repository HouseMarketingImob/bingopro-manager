import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRight, Radio, Timer, Trophy } from "lucide-react";
import EmptyState from "@/components/arena/EmptyState";
import PageHeader from "@/components/arena/PageHeader";
import StatusBadge from "@/components/arena/StatusBadge";
import { Button } from "@/components/ui/button";
import { PADRAO_LABEL, STATUS_PARTIDA } from "@/lib/bingo";
import { listarPartidas } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/_shell/sorteio/")({
  head: () => ({ meta: [{ title: "Painel de sorteio · Bingo Arena" }] }),
  loader: () => listarPartidas(),
  component: SorteioHubPage,
});

function Grupo({ titulo, partidas }) {
  if (partidas.length === 0) return null;
  return (
    <section className="arena-panel p-4 sm:p-5">
      <p className="arena-label mb-3">{titulo}</p>
      <div className="divide-y divide-border">
        {partidas.map((partida) => (
          <div key={partida.id} className="flex flex-wrap items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-base font-semibold text-foreground">{partida.nome}</p>
              <p className="text-xs text-muted-foreground">
                {partida.evento_nome} · {partida.bolas_sorteadas || 0}/75 bolas ·{" "}
                {PADRAO_LABEL[partida.padrao_principal] || partida.padrao_principal || "livre"}
              </p>
            </div>
            <StatusBadge status={partida.status} label={STATUS_PARTIDA[partida.status]} />
            <Button asChild size="sm" className="gap-1.5">
              <Link to="/sorteio/$partidaId" params={{ partidaId: partida.id }}>
                Abrir painel <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        ))}
      </div>
    </section>
  );
}

function SorteioHubPage() {
  const partidas = Route.useLoaderData();
  const ativas = partidas.filter((p) => p.status === "em_andamento" || p.status === "pausada");
  const aguardando = partidas.filter((p) => p.status === "aguardando");
  const encerradas = partidas.filter((p) => p.status === "encerrada").slice(0, 10);

  return (
    <div>
      <PageHeader
        title="Painel de sorteio"
        subtitle="Escolha a partida para operar. O painel abre em tela cheia para projeção."
        actions={
          <Button asChild variant="secondary" className="gap-2">
            <Link to="/eventos">
              <Trophy className="h-4 w-4" /> Gerenciar partidas
            </Link>
          </Button>
        }
      />

      {partidas.length === 0 ? (
        <EmptyState
          icon={Radio}
          title="Nenhuma partida criada"
          description="Crie um evento e uma partida para abrir o painel de sorteio."
          action={
            <Button asChild>
              <Link to="/eventos">Ir para eventos</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <Grupo titulo="Em operação" partidas={ativas} />
          <Grupo titulo="Aguardando início" partidas={aguardando} />
          {encerradas.length > 0 && (
            <section className="arena-panel p-4 sm:p-5">
              <p className="arena-label mb-3 flex items-center gap-1.5">
                <Timer className="h-3.5 w-3.5" /> Encerradas recentemente
              </p>
              <div className="divide-y divide-border">
                {encerradas.map((partida) => (
                  <div key={partida.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-foreground">{partida.nome}</p>
                      <p className="text-xs text-muted-foreground">{partida.evento_nome}</p>
                    </div>
                    <span className="tabular text-xs text-muted-foreground">{partida.bolas_sorteadas || 0}/75</span>
                    <Button asChild size="sm" variant="ghost">
                      <Link to="/sorteio/$partidaId" params={{ partidaId: partida.id }}>
                        Ver
                      </Link>
                    </Button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}