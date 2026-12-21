import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, CalendarDays, MapPin, Pencil, Plus, Printer, Radio, Trash2, Trophy, User } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import ConfirmDialog from "@/components/arena/ConfirmDialog";
import EmptyState from "@/components/arena/EmptyState";
import PageHeader from "@/components/arena/PageHeader";
import StatusBadge from "@/components/arena/StatusBadge";
import EventoDialog from "@/components/forms/EventoDialog";
import PartidaDialog from "@/components/forms/PartidaDialog";
import PremiacaoDialog from "@/components/forms/PremiacaoDialog";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";
import { useAuth } from "@/lib/AuthContext";
import { PADRAO_LABEL, STATUS_PARTIDA } from "@/lib/bingo";
import { excluirPartida, excluirPremiacao, obterEvento } from "@/lib/server-fns";
import { useRouter } from "@tanstack/react-router";

export const Route = createFileRoute("/_authed/_shell/eventos/$eventoId")({
  head: () => ({ meta: [{ title: "Evento · Bingo Arena" }] }),
  loader: ({ params }) => obterEvento({ data: { id: params.eventoId } }),
  component: EventoDetalhePage,
});

const STATUS_EVENTO = { planejado: "Planejado", ativo: "Ativo", encerrado: "Encerrado" };

function EventoDetalhePage() {
  const { evento, partidas, premiacoes, lotes, totalCartelas } = Route.useLoaderData();
  const { user } = useAuth();
  const router = useRouter();
  const excluirP = useServerFn(excluirPartida);
  const excluirPrem = useServerFn(excluirPremiacao);
  const [editarEvento, setEditarEvento] = useState(false);
  const [partidaDialogo, setPartidaDialogo] = useState(false);
  const [premiacaoDialogo, setPremiacaoDialogo] = useState(false);
  const [premiacaoEdicao, setPremiacaoEdicao] = useState(null);
  const [confirmar, setConfirmar] = useState(null);

  const isAdmin = user?.cargo ? user.cargo === "administrador" : user?.role === "admin";

  const executarExclusao = async () => {
    if (!confirmar) return;
    try {
      if (confirmar.tipo === "partida") await excluirP({ data: { id: confirmar.id } });
      else await excluirPrem({ data: { id: confirmar.id } });
      toast.success("Registro excluído.");
      router.invalidate();
    } catch (erro) {
      toast.error(erro?.message || "Não foi possível excluir.");
    } finally {
      setConfirmar(null);
    }
  };

  return (
    <div>
      <Link to="/eventos" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="h-4 w-4" /> Eventos
      </Link>

      <PageHeader
        title={evento.nome}
        subtitle={evento.descricao || "Gestão de partidas, premiações e cartelas do evento."}
        actions={
          <>
            <Button variant="secondary" className="gap-2" onClick={() => setEditarEvento(true)}>
              <Pencil className="h-4 w-4" /> Editar
            </Button>
            <Button asChild variant="secondary" className="gap-2">
              <Link to="/impressao" search={{ evento: evento.id }}>
                <Printer className="h-4 w-4" /> Imprimir
              </Link>
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <StatusBadge status={evento.status} label={STATUS_EVENTO[evento.status] || evento.status} />
        <span className="flex items-center gap-1.5">
          <CalendarDays className="h-4 w-4" /> {evento.data} {evento.horario ? `· ${evento.horario}` : ""}
        </span>
        {evento.organizador && (
          <span className="flex items-center gap-1.5">
            <User className="h-4 w-4" /> {evento.organizador}
          </span>
        )}
        {evento.local && (
          <span className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4" /> {evento.local}
          </span>
        )}
      </div>

      <div className="mb-4 grid grid-cols-3 gap-3">
        {[
          { label: "Partidas", value: partidas.length },
          { label: "Cartelas", value: totalCartelas },
          { label: "Premiações", value: premiacoes.length },
        ].map((item) => (
          <div key={item.label} className="arena-panel p-3.5">
            <p className="arena-label">{item.label}</p>
            <p className="tabular font-display text-2xl font-bold text-foreground">{item.value}</p>
          </div>
        ))}
      </div>

      <section className="arena-panel mb-4 p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <p className="arena-label">Partidas</p>
            <p className="text-sm text-muted-foreground">Cada partida tem histórico próprio de sorteios.</p>
          </div>
          <Button size="sm" className="gap-1.5" onClick={() => setPartidaDialogo(true)}>
            <Plus className="h-4 w-4" /> Nova partida
          </Button>
        </div>

        {partidas.length === 0 ? (
          <EmptyState icon={Radio} title="Nenhuma partida" description="Crie a primeira partida deste evento." />
        ) : (
          <div className="divide-y divide-border">
            {partidas.map((partida) => (
              <div key={partida.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">
                    <span className="mr-2 text-muted-foreground">#{partida.numero}</span>
                    {partida.nome}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {STATUS_PARTIDA[partida.status]} · {partida.bolas_sorteadas || 0}/75 bolas · padrão{" "}
                    {PADRAO_LABEL[partida.padrao_principal] || partida.padrao_principal || "—"}
                  </p>
                </div>
                <StatusBadge status={partida.status} label={STATUS_PARTIDA[partida.status]} />
                <div className="flex items-center gap-1">
                  <Button asChild size="sm" variant="secondary" className="gap-1.5">
                    <Link to="/sorteio/$partidaId" params={{ partidaId: partida.id }}>
                      <Radio className="h-4 w-4" /> Painel
                    </Link>
                  </Button>
                  {isAdmin && (
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Excluir partida"
                      onClick={() => setConfirmar({ tipo: "partida", id: partida.id, nome: partida.nome })}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="arena-panel mb-4 p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <p className="arena-label">Premiações</p>
            <p className="text-sm text-muted-foreground">Padrão necessário, prêmio e ganhadores.</p>
          </div>
          <Button
            size="sm"
            className="gap-1.5"
            onClick={() => {
              setPremiacaoEdicao(null);
              setPremiacaoDialogo(true);
            }}
          >
            <Plus className="h-4 w-4" /> Nova premiação
          </Button>
        </div>

        {premiacoes.length === 0 ? (
          <EmptyState icon={Trophy} title="Nenhuma premiação" description="Cadastre as premiações e os padrões de vitória." />
        ) : (
          <div className="divide-y divide-border">
            {premiacoes.map((premiacao) => (
              <div key={premiacao.id} className="flex flex-wrap items-center gap-3 py-3">
                {premiacao.imagem_url ? (
                  <Image
                    src={premiacao.imagem_url}
                    alt={premiacao.nome}
                    fittingType="fit"
                    className="h-11 w-11 shrink-0 rounded border border-border bg-white object-contain"
                  />
                ) : null}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">{premiacao.nome}</p>
                  <p className="text-xs text-muted-foreground">
                    {PADRAO_LABEL[premiacao.padrao]} · {premiacao.ganhadores_qtd} ganhador(es)
                  </p>
                </div>
                <span className="tabular font-display text-sm font-bold text-primary">{premiacao.valor || "—"}</span>
                <StatusBadge status={premiacao.status} label={premiacao.status === "ativa" ? "Ativa" : "Inativa"} />
                <div className="flex items-center gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Editar premiação"
                    onClick={() => {
                      setPremiacaoEdicao(premiacao);
                      setPremiacaoDialogo(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  {isAdmin && (
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Excluir premiação"
                      onClick={() => setConfirmar({ tipo: "premiacao", id: premiacao.id, nome: premiacao.nome })}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="arena-panel p-4 sm:p-5">
        <p className="arena-label">Lotes de cartelas</p>
        {lotes.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Nenhum lote gerado. Use a área de cartelas para gerar.</p>
        ) : (
          <div className="mt-3 divide-y divide-border">
            {lotes.map((lote) => (
              <div key={lote.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                <span className="font-display font-semibold text-foreground">
                  {lote.prefixo}
                  {String(lote.primeiro_numero).padStart(4, "0")} – {lote.prefixo}
                  {String(lote.ultimo_numero).padStart(4, "0")}
                </span>
                <span className="text-muted-foreground">{lote.quantidade} cartelas</span>
                <span className="ml-auto text-xs text-muted-foreground">{lote.criado_por_nome}</span>
                <Button asChild size="sm" variant="ghost" className="gap-1.5">
                  <Link to="/impressao" search={{ evento: evento.id, lote: lote.id }}>
                    <Printer className="h-4 w-4" /> Imprimir
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      <EventoDialog open={editarEvento} onOpenChange={setEditarEvento} evento={evento} />
      <PartidaDialog open={partidaDialogo} onOpenChange={setPartidaDialogo} eventoId={evento.id} />
      <PremiacaoDialog
        open={premiacaoDialogo}
        onOpenChange={setPremiacaoDialogo}
        eventoId={evento.id}
        premiacao={premiacaoEdicao}
      />
      <ConfirmDialog
        open={Boolean(confirmar)}
        onOpenChange={(aberto) => !aberto && setConfirmar(null)}
        title={`Excluir ${confirmar?.tipo === "partida" ? "partida" : "premiação"}?`}
        description={`"${confirmar?.nome}" será removido permanentemente, junto com o histórico relacionado.`}
        confirmLabel="Excluir"
        destructive
        onConfirm={executarExclusao}
      />
    </div>
  );
}