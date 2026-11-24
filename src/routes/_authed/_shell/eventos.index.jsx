import { Link, createFileRoute } from "@tanstack/react-router";
import { CalendarDays, MapPin, Plus, Ticket, User } from "lucide-react";
import { useState } from "react";
import EmptyState from "@/components/arena/EmptyState";
import PageHeader from "@/components/arena/PageHeader";
import StatusBadge from "@/components/arena/StatusBadge";
import EventoDialog from "@/components/forms/EventoDialog";
import { Button } from "@/components/ui/button";
import { listarEventos } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/_shell/eventos/")({
  head: () => ({ meta: [{ title: "Eventos · Bingo Arena" }] }),
  loader: () => listarEventos(),
  component: EventosPage,
});

const STATUS = { planejado: "Planejado", ativo: "Ativo", encerrado: "Encerrado" };

function formatarData(valor) {
  if (!valor) return "—";
  const data = new Date(`${valor}T12:00:00`);
  if (Number.isNaN(data.getTime())) return valor;
  return data.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

function EventosPage() {
  const eventos = Route.useLoaderData();
  const [dialogo, setDialogo] = useState(false);

  return (
    <div>
      <PageHeader
        title="Eventos"
        subtitle="Cadastre eventos, partidas e premiações."
        actions={
          <Button onClick={() => setDialogo(true)} className="gap-2">
            <Plus className="h-4 w-4" /> Novo evento
          </Button>
        }
      />

      {eventos.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Nenhum evento cadastrado"
          description="Crie o primeiro evento para organizar partidas, cartelas e premiações."
          action={<Button onClick={() => setDialogo(true)}>Criar evento</Button>}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {eventos.map((evento) => (
            <Link
              key={evento.id}
              to="/eventos/$eventoId"
              params={{ eventoId: evento.id }}
              className="arena-panel group flex flex-col gap-3 p-4 transition-colors hover:border-primary/50"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-semibold text-foreground">{evento.nome}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CalendarDays className="h-3.5 w-3.5" /> {formatarData(evento.data)}
                    {evento.horario ? ` · ${evento.horario}` : ""}
                  </p>
                </div>
                <StatusBadge status={evento.status} label={STATUS[evento.status] || evento.status} />
              </div>

              <div className="space-y-1 text-xs text-muted-foreground">
                {evento.organizador && (
                  <p className="flex items-center gap-1.5 truncate">
                    <User className="h-3.5 w-3.5" /> {evento.organizador}
                  </p>
                )}
                {evento.local && (
                  <p className="flex items-center gap-1.5 truncate">
                    <MapPin className="h-3.5 w-3.5" /> {evento.local}
                  </p>
                )}
              </div>

              <div className="mt-auto flex items-center gap-4 border-t border-border pt-3 text-xs">
                <span className="flex items-center gap-1.5 text-foreground">
                  <CalendarDays className="h-3.5 w-3.5 text-primary" /> {evento.total_partidas} partidas
                </span>
                <span className="flex items-center gap-1.5 text-foreground">
                  <Ticket className="h-3.5 w-3.5 text-[#00F0FF]" /> {evento.total_cartelas} cartelas
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <EventoDialog open={dialogo} onOpenChange={setDialogo} />
    </div>
  );
}