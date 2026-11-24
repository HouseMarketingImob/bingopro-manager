import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Eye, FileDown, Loader2, Printer, Search, Ticket, Wand2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import EmptyState from "@/components/arena/EmptyState";
import PageHeader from "@/components/arena/PageHeader";
import CartelaCard from "@/components/bingo/CartelaCard";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { gerarCartelas, listarCartelas, listarLotes } from "@/lib/cartela-fns";
import { exportarCartelasPDF } from "@/lib/exportar";
import { listarEventos } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/_shell/cartelas")({
  head: () => ({ meta: [{ title: "Cartelas · Bingo Arena" }] }),
  loader: () => listarEventos(),
  validateSearch: (search) => ({ evento: typeof search.evento === "string" ? search.evento : undefined }),
  component: CartelasPage,
});

function CartelasPage() {
  const eventos = Route.useLoaderData();
  const search = Route.useSearch();
  const router = useRouter();
  const gerar = useServerFn(gerarCartelas);
  const listar = useServerFn(listarCartelas);
  const buscarLotes = useServerFn(listarLotes);

  const [eventoId, setEventoId] = useState(search.evento || eventos[0]?.id || "");
  const [loteId, setLoteId] = useState("todos");
  const [busca, setBusca] = useState("");
  const [buscaAplicada, setBuscaAplicada] = useState("");
  const [quantidade, setQuantidade] = useState("100");
  const [prefixo, setPrefixo] = useState("C");
  const [centroLivre, setCentroLivre] = useState(true);
  const [gerando, setGerando] = useState(false);
  const [visualizar, setVisualizar] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setBuscaAplicada(busca.trim().toUpperCase()), 350);
    return () => clearTimeout(timer);
  }, [busca]);

  const { data: lotes = [] } = useQuery({
    queryKey: ["lotes", eventoId],
    queryFn: () => buscarLotes({ data: { evento_id: eventoId || undefined } }),
    enabled: Boolean(eventoId),
  });

  const cartelas = useInfiniteQuery({
    queryKey: ["cartelas", eventoId, loteId, buscaAplicada],
    queryFn: ({ pageParam }) =>
      listar({
        data: {
          evento_id: eventoId || undefined,
          lote_id: loteId === "todos" ? undefined : loteId,
          busca: buscaAplicada || undefined,
          cursor: pageParam || undefined,
          limit: 50,
        },
      }),
    initialPageParam: undefined,
    getNextPageParam: (ultima) => (ultima?.has_more ? ultima.next_cursor : undefined),
    enabled: Boolean(eventoId),
  });

  const itens = cartelas.data?.pages.flatMap((pagina) => pagina.items) ?? [];
  const eventoAtual = eventos.find((e) => e.id === eventoId);

  const executarGeracao = async () => {
    const total = Number(quantidade);
    if (!eventoId) return toast.error("Selecione um evento.");
    if (!total || total < 1) return toast.error("Informe a quantidade de cartelas.");
    if (total > 2000) return toast.error("Gere no máximo 2.000 cartelas por lote.");
    setGerando(true);
    try {
      const resultado = await gerar({ data: { evento_id: eventoId, quantidade: total, prefixo, centro_livre: centroLivre } });
      toast.success(`${resultado.quantidade} cartelas geradas (${resultado.primeiro} a ${resultado.ultimo}).`);
      await cartelas.refetch();
      router.invalidate();
    } catch (erro) {
      toast.error(erro?.message || "Não foi possível gerar as cartelas.");
    } finally {
      setGerando(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Cartelas"
        subtitle="Gere lotes de cartelas de 75 bolas com numeração sequencial e sem duplicatas."
        actions={
          <Button
            variant="secondary"
            className="gap-2"
            disabled={itens.length === 0}
            onClick={() => exportarCartelasPDF({ cartelas: itens.slice(0, 200), titulo: `Cartelas ${eventoAtual?.nome || ""}` })}
          >
            <FileDown className="h-4 w-4" /> Exportar PDF
          </Button>
        }
      />

      {eventos.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="Crie um evento primeiro"
          description="As cartelas pertencem a um evento. Cadastre um evento para começar a gerar."
          action={<Button onClick={() => router.navigate({ to: "/eventos" })}>Ir para eventos</Button>}
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
          <section className="arena-panel h-fit p-4 sm:p-5">
            <p className="arena-label">Gerar cartelas</p>
            <div className="mt-3 space-y-3">
              <div className="space-y-1.5">
                <Label>Evento</Label>
                <Select value={eventoId} onValueChange={setEventoId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o evento" />
                  </SelectTrigger>
                  <SelectContent>
                    {eventos.map((evento) => (
                      <SelectItem key={evento.id} value={evento.id}>
                        {evento.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="qtd">Quantidade</Label>
                  <Input id="qtd" type="number" min={1} max={2000} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prefixo">Prefixo</Label>
                  <Input id="prefixo" value={prefixo} maxLength={4} onChange={(e) => setPrefixo(e.target.value.toUpperCase())} />
                </div>
              </div>
              <label className="flex items-center justify-between rounded-md border border-border bg-secondary/30 px-3 py-2.5 text-sm">
                <span className="text-foreground">Espaço central livre</span>
                <Switch checked={centroLivre} onCheckedChange={setCentroLivre} />
              </label>
              <Button className="h-12 w-full gap-2 font-display uppercase tracking-wide" onClick={executarGeracao} disabled={gerando}>
                {gerando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                {gerando ? "Gerando…" : "Gerar lote"}
              </Button>
              <p className="text-xs text-muted-foreground">
                Até 2.000 cartelas por lote. Combinações repetidas são descartadas automaticamente.
              </p>
              <div className="rounded-md border border-border bg-secondary/30 px-3 py-2 text-xs text-muted-foreground">
                Evento com <span className="font-semibold text-foreground">{eventoAtual?.total_cartelas || 0}</span> cartelas geradas.
              </div>
            </div>
          </section>

          <section className="arena-panel p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar por identificador (ex.: C0042)"
                  className="h-11 pl-9 font-display"
                />
              </div>
              <Select value={loteId} onValueChange={setLoteId}>
                <SelectTrigger className="h-11 w-full sm:w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os lotes</SelectItem>
                  {lotes.map((lote) => (
                    <SelectItem key={lote.id} value={lote.id}>
                      {lote.prefixo}
                      {String(lote.primeiro_numero).padStart(4, "0")} – {lote.prefixo}
                      {String(lote.ultimo_numero).padStart(4, "0")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button asChild variant="secondary" className="h-11 gap-2">
                <Link to="/impressao" search={{ evento: eventoId, lote: loteId === "todos" ? undefined : loteId }}>
                  <Printer className="h-4 w-4" /> Imprimir
                </Link>
              </Button>
            </div>

            {cartelas.isLoading ? (
              <div className="grid place-items-center py-12 text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : itens.length === 0 ? (
              <EmptyState icon={Ticket} title="Nenhuma cartela encontrada" description="Gere um lote ou ajuste os filtros de busca." />
            ) : (
              <>
                <div className="divide-y divide-border">
                  {itens.map((cartela) => (
                    <div key={cartela.id} className="flex items-center gap-3 py-2.5">
                      <button type="button" onClick={() => setVisualizar(cartela)} className="min-w-0 flex-1 text-left">
                        <p className="font-display text-sm font-semibold text-foreground">{cartela.identificador}</p>
                        <p className="text-xs text-muted-foreground">
                          Nº {cartela.numero} · {cartela.impressa ? "impressa" : "não impressa"} ·{" "}
                          {cartela.centro_livre ? "centro livre" : "centro numerado"}
                        </p>
                      </button>
                      <Button size="icon" variant="ghost" aria-label="Ver cartela" onClick={() => setVisualizar(cartela)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{itens.length} cartelas exibidas</span>
                  {cartelas.hasNextPage && (
                    <Button size="sm" variant="secondary" onClick={() => cartelas.fetchNextPage()} disabled={cartelas.isFetchingNextPage}>
                      {cartelas.isFetchingNextPage ? "Carregando…" : "Carregar mais"}
                    </Button>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      )}

      <Dialog open={Boolean(visualizar)} onOpenChange={(aberto) => !aberto && setVisualizar(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display">Cartela {visualizar?.identificador}</DialogTitle>
          </DialogHeader>
          {visualizar && (
            <>
              <CartelaCard cartela={visualizar} />
              <Button asChild variant="secondary" className="w-full gap-2">
                <Link to="/impressao" search={{ evento: visualizar.evento_id, cartela: visualizar.identificador }}>
                  <Printer className="h-4 w-4" /> Imprimir esta cartela
                </Link>
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}