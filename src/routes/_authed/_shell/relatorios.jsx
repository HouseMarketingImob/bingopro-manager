import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { FileDown, Loader2, Sheet } from "lucide-react";
import { useState } from "react";
import PageHeader from "@/components/arena/PageHeader";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { exportarCSV, exportarTabelaPDF } from "@/lib/exportar";
import { obterRelatorio } from "@/lib/relatorio-fns";
import { listarEventos, listarPartidas } from "@/lib/server-fns";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_shell/relatorios")({
  head: () => ({ meta: [{ title: "Relatórios · Bingo Arena" }] }),
  loader: async () => {
    const [eventos, partidas] = await Promise.all([listarEventos(), listarPartidas()]);
    return { eventos, partidas };
  },
  component: RelatoriosPage,
});

const TIPOS = [
  { id: "eventos", label: "Eventos" },
  { id: "partidas", label: "Partidas" },
  { id: "cartelas", label: "Cartelas" },
  { id: "bolas", label: "Bolas sorteadas" },
  { id: "premiacoes", label: "Premiações" },
  { id: "ganhadores", label: "Ganhadores" },
];

function RelatoriosPage() {
  const { eventos, partidas } = Route.useLoaderData();
  const buscar = useServerFn(obterRelatorio);
  const [tipo, setTipo] = useState("partidas");
  const [eventoId, setEventoId] = useState("todos");
  const [partidaId, setPartidaId] = useState(partidas.find((p) => p.status === "em_andamento")?.id || partidas[0]?.id || "");

  const { data, isLoading } = useQuery({
    queryKey: ["relatorio", tipo, eventoId, partidaId],
    queryFn: () =>
      buscar({
        data: {
          tipo,
          evento_id: eventoId === "todos" ? undefined : eventoId,
          partida_id: tipo === "bolas" ? partidaId : undefined,
        },
      }),
    enabled: tipo !== "bolas" || Boolean(partidaId),
  });

  const linhas = data?.linhas || [];
  const colunas = data?.colunas || [];

  return (
    <div>
      <PageHeader
        title="Relatórios"
        subtitle="Consulte o histórico e exporte em PDF ou Excel."
        actions={
          <>
            <Button
              variant="secondary"
              className="gap-2"
              disabled={!linhas.length}
              onClick={() => exportarCSV({ titulo: data?.titulo || "Relatório", colunas, linhas })}
            >
              <Sheet className="h-4 w-4" /> Excel
            </Button>
            <Button
              className="gap-2"
              disabled={!linhas.length}
              onClick={() => exportarTabelaPDF({ titulo: data?.titulo || "Relatório", colunas, linhas })}
            >
              <FileDown className="h-4 w-4" /> PDF
            </Button>
          </>
        }
      />

      <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1">
        {TIPOS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTipo(item.id)}
            className={cn(
              "shrink-0 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
              tipo === item.id
                ? "border-primary/50 bg-primary/15 text-primary"
                : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <Select value={eventoId} onValueChange={setEventoId}>
          <SelectTrigger className="h-11 w-full sm:w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os eventos</SelectItem>
            {eventos.map((evento) => (
              <SelectItem key={evento.id} value={evento.id}>
                {evento.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {tipo === "bolas" && (
          <Select value={partidaId} onValueChange={setPartidaId}>
            <SelectTrigger className="h-11 w-full sm:w-64">
              <SelectValue placeholder="Selecione a partida" />
            </SelectTrigger>
            <SelectContent>
              {partidas.map((partida) => (
                <SelectItem key={partida.id} value={partida.id}>
                  {partida.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <section className="arena-panel overflow-hidden">
        {isLoading ? (
          <div className="grid place-items-center py-16 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : (
          <>
            <div className="border-b border-border px-4 py-3">
              <p className="font-display text-sm font-semibold text-foreground">{data?.titulo}</p>
              <p className="text-xs text-muted-foreground">{linhas.length} registro(s)</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/40">
                    {colunas.map((coluna) => (
                      <th key={coluna.key} className="whitespace-nowrap px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {coluna.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {linhas.length === 0 ? (
                    <tr>
                      <td colSpan={colunas.length || 1} className="px-3 py-10 text-center text-muted-foreground">
                        Nenhum registro encontrado.
                      </td>
                    </tr>
                  ) : (
                    linhas.map((linha, indice) => (
                      <tr key={indice} className="border-b border-border/60 last:border-0">
                        {colunas.map((coluna) => (
                          <td key={coluna.key} className="whitespace-nowrap px-3 py-2.5 text-foreground">
                            {linha[coluna.key]}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}