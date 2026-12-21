import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCheck, FileDown, Loader2, Printer, Save } from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { toast } from "sonner";
import EmptyState from "@/components/arena/EmptyState";
import PageHeader from "@/components/arena/PageHeader";
import CartelaPrint from "@/components/bingo/CartelaPrint";
import FolhaCartelas from "@/components/bingo/FolhaCartelas";
import ImagemUpload from "@/components/bingo/ImagemUpload";
import PatrocinadoresPrint from "@/components/bingo/PatrocinadoresPrint";
import PatrocinadoresUpload from "@/components/bingo/PatrocinadoresUpload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cartelasParaImpressao, listarLotes, listarModelos, marcarCartelasImpressas, salvarModelo } from "@/lib/cartela-fns";
import { LAYOUT_FOLHA } from "@/lib/bingo";
import { exportarCartelasPDF } from "@/lib/exportar";
import { exportarFolhasTicketPDF } from "@/lib/exportar-ticket";
import { listarEventos, premiacoesDoEvento } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/_shell/impressao")({
  head: () => ({ meta: [{ title: "Impressão · Bingo Arena" }] }),
  loader: () => listarEventos(),
  validateSearch: (search) => ({
    evento: typeof search.evento === "string" ? search.evento : undefined,
    lote: typeof search.lote === "string" ? search.lote : undefined,
    cartela: typeof search.cartela === "string" ? search.cartela : undefined,
  }),
  component: ImpressaoPage,
});

const OPCOES_FOLHA = [1, 2, 3, 4, 5, 6, 9];

function ImpressaoPage() {
  const eventos = Route.useLoaderData();
  const search = Route.useSearch();
  const buscarCartelas = useServerFn(cartelasParaImpressao);
  const buscarLotes = useServerFn(listarLotes);
  const buscarModelos = useServerFn(listarModelos);
  const buscarPremios = useServerFn(premiacoesDoEvento);
  const marcarImpressas = useServerFn(marcarCartelasImpressas);
  const salvar = useServerFn(salvarModelo);

  const [eventoId, setEventoId] = useState(search.evento || eventos[0]?.id || "");
  const [loteId, setLoteId] = useState(search.lote || "todos");
  const [cartelaFiltro, setCartelaFiltro] = useState(search.cartela || "");
  const [porPagina, setPorPagina] = useState(5);
  const [cabecalho, setCabecalho] = useState("SORTE ARENA");
  const [rodape, setRodape] = useState("Boa sorte!");
  const [logoUrl, setLogoUrl] = useState("");
  const [cor, setCor] = useState("#111111");
  const [bordas, setBordas] = useState(true);
  const [versoAtivo, setVersoAtivo] = useState(true);
  const [patrocinadoresTexto, setPatrocinadoresTexto] = useState("");
  const [imagens, setImagens] = useState([]);
  const [anunciosPorFolha, setAnunciosPorFolha] = useState(4);
  const [nomeModelo, setNomeModelo] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (search.evento) setEventoId(search.evento);
    if (search.lote) setLoteId(search.lote);
    setCartelaFiltro(search.cartela || "");
  }, [search.evento, search.lote, search.cartela]);

  const { data: lotes = [] } = useQuery({
    queryKey: ["lotes", eventoId],
    queryFn: () => buscarLotes({ data: { evento_id: eventoId || undefined } }),
    enabled: Boolean(eventoId),
  });

  const { data: modelos = [], refetch: recarregarModelos } = useQuery({
    queryKey: ["modelos-impressao"],
    queryFn: () => buscarModelos(),
  });

  const { data: premios = [] } = useQuery({
    queryKey: ["premios-impressao", eventoId],
    queryFn: () => buscarPremios({ data: { evento_id: eventoId } }),
    enabled: Boolean(eventoId),
  });

  const cartelas = useQuery({
    queryKey: ["cartelas-impressao", eventoId, loteId, cartelaFiltro],
    queryFn: () =>
      buscarCartelas({
        data: {
          evento_id: eventoId || undefined,
          lote_id: loteId === "todos" ? undefined : loteId,
          identificador: cartelaFiltro || undefined,
          limite: 120,
        },
      }),
    enabled: Boolean(eventoId),
  });

  const eventoAtual = eventos.find((evento) => evento.id === eventoId) || null;

  useEffect(() => {
    if (!eventoAtual) return;
    setCabecalho(eventoAtual.nome || "SORTE ARENA");
    setLogoUrl(eventoAtual.logo_url || "");
  }, [eventoId]);

  const itens = cartelas.data || [];
  const modelo = {
    cabecalho,
    rodape,
    logo_url: logoUrl,
    cor_primaria: cor,
    mostrar_bordas: bordas,
    evento: eventoAtual,
  };
  const patrocinadores = patrocinadoresTexto
    .split("\n")
    .map((nome) => nome.trim())
    .filter(Boolean);
  const verso = { ativo: versoAtivo, patrocinadores, imagens, anuncios: anunciosPorFolha };
  const paginas = [];
  for (let i = 0; i < itens.length; i += porPagina) paginas.push(itens.slice(i, i + porPagina));
  const layoutFolha = LAYOUT_FOLHA[porPagina] || LAYOUT_FOLHA[4];

  const aplicarModelo = (id) => {
    const encontrado = modelos.find((m) => m.id === id);
    if (!encontrado) return;
    setPorPagina(encontrado.cartelas_por_pagina || 4);
    setCabecalho(encontrado.cabecalho || "SORTE ARENA");
    setRodape(encontrado.rodape || "Boa sorte!");
    setLogoUrl(encontrado.logo_url || "");
    setCor(encontrado.cor_primaria || "#111111");
    setBordas(encontrado.mostrar_bordas !== false);
    setVersoAtivo(encontrado.verso_ativo !== false);
    setPatrocinadoresTexto(encontrado.patrocinadores || "");
    setImagens(encontrado.patrocinadores_imagens || []);
    setAnunciosPorFolha(encontrado.anuncios_por_folha || 4);
  };

  const confirmarImpressao = async () => {
    if (!itens.length) return;
    try {
      await marcarImpressas({ data: { ids: itens.slice(0, 500).map((c) => c.id) } });
      await cartelas.refetch();
      toast.success("Cartelas marcadas como impressas.");
    } catch (erro) {
      toast.error(erro?.message || "Não foi possível registrar a impressão.");
    }
  };

  const gravarModelo = async () => {
    if (!nomeModelo.trim()) return toast.error("Dê um nome ao modelo.");
    setSalvando(true);
    try {
      await salvar({
        data: {
          nome: nomeModelo,
          cartelas_por_pagina: porPagina,
          cabecalho,
          rodape,
          logo_url: logoUrl,
          cor_primaria: cor,
          mostrar_bordas: bordas,
          verso_ativo: versoAtivo,
          patrocinadores: patrocinadoresTexto,
          patrocinadores_imagens: imagens,
          anuncios_por_folha: anunciosPorFolha,
        },
      });
      toast.success("Modelo salvo.");
      setNomeModelo("");
      recarregarModelos();
    } catch (erro) {
      toast.error(erro?.message || "Não foi possível salvar o modelo.");
    } finally {
      setSalvando(false);
    }
  };

  const baixarPDF = async () => {
    try {
      if (porPagina === 5) {
        await exportarFolhasTicketPDF({ cartelas: itens, evento: eventoAtual, premios, modelo, titulo: "Cartelas", verso });
        return;
      }
      await exportarCartelasPDF({ cartelas: itens, titulo: "Cartelas", modelo, verso, por_pagina: porPagina });
    } catch (erro) {
      toast.error("Não foi possível gerar o PDF.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Impressão"
        subtitle="Layouts próprios para papel A4, com pré-visualização antes de imprimir."
        actions={
          <>
            <Button variant="secondary" className="gap-2" disabled={!itens.length} onClick={confirmarImpressao}>
              <CheckCheck className="h-4 w-4" /> Marcar impressas
            </Button>
            <Button className="gap-2" disabled={!itens.length} onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Imprimir
            </Button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <section className="arena-panel no-print h-fit p-4 sm:p-5">
          <p className="arena-label">Configuração</p>
          <div className="mt-3 space-y-3">
            <div className="space-y-1.5">
              <Label>Evento</Label>
              <Select value={eventoId} onValueChange={setEventoId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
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
            <div className="space-y-1.5">
              <Label>Lote</Label>
              <Select value={loteId} onValueChange={setLoteId}>
                <SelectTrigger>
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
            </div>
            <div className="space-y-1.5">
              <Label>Cartelas por folha</Label>
              <Select value={String(porPagina)} onValueChange={(valor) => setPorPagina(Number(valor))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OPCOES_FOLHA.map((qtd) => (
                    <SelectItem key={qtd} value={String(qtd)}>
                      {qtd} por folha
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cabecalho">Cabeçalho</Label>
              <Input id="cabecalho" value={cabecalho} onChange={(e) => setCabecalho(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rodape">Rodapé</Label>
              <Input id="rodape" value={rodape} onChange={(e) => setRodape(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Logotipo</Label>
              <ImagemUpload valor={logoUrl} onChange={setLogoUrl} rotulo="Enviar logotipo" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cor">Cor das bordas e cabeçalho</Label>
              <div className="flex items-center gap-2">
                <input
                  id="cor"
                  type="color"
                  value={cor}
                  onChange={(e) => setCor(e.target.value)}
                  className="h-11 w-14 cursor-pointer rounded-md border border-border bg-secondary"
                />
                <Input value={cor} onChange={(e) => setCor(e.target.value)} className="h-11 font-mono" />
              </div>
            </div>
            <label className="flex items-center justify-between rounded-md border border-border bg-secondary/30 px-3 py-2.5 text-sm">
              <span className="text-foreground">Bordas nas cartelas</span>
              <Switch checked={bordas} onCheckedChange={setBordas} />
            </label>

            <label className="flex items-center justify-between rounded-md border border-border bg-secondary/30 px-3 py-2.5 text-sm">
              <span className="text-foreground">Verso com anúncios</span>
              <Switch checked={versoAtivo} onCheckedChange={setVersoAtivo} />
            </label>

            {versoAtivo && (
              <div className="space-y-3 rounded-md border border-border bg-secondary/20 p-3">
                <p className="arena-label">Patrocinadores</p>
                <div className="space-y-1.5">
                  <Label>Áreas por folha</Label>
                  <Select value={String(anunciosPorFolha)} onValueChange={(valor) => setAnunciosPorFolha(Number(valor))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[2, 4, 6, 8, 9].map((qtd) => (
                        <SelectItem key={qtd} value={String(qtd)}>
                          {qtd} anúncios
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Artes dos patrocinadores</Label>
                  <PatrocinadoresUpload imagens={imagens} onChange={setImagens} maximo={9} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="patrocinadores">Nomes nos espaços vazios (um por linha)</Label>
                  <Textarea
                    id="patrocinadores"
                    rows={3}
                    value={patrocinadoresTexto}
                    onChange={(e) => setPatrocinadoresTexto(e.target.value)}
                    placeholder={"Padaria do Zé\nAuto Peças Silva"}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Cada arte ocupa uma área do verso, na ordem enviada. Espaços sem arte ficam em branco para preencher à mão.
                </p>
              </div>
            )}

            <div className="space-y-1.5 border-t border-border pt-3">
              <Label>Modelos salvos</Label>
              <Select onValueChange={aplicarModelo}>
                <SelectTrigger>
                  <SelectValue placeholder="Aplicar modelo" />
                </SelectTrigger>
                <SelectContent>
                  {modelos.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex gap-2 pt-1">
                <Input value={nomeModelo} onChange={(e) => setNomeModelo(e.target.value)} placeholder="Nome do modelo" />
                <Button variant="secondary" size="icon" aria-label="Salvar modelo" onClick={gravarModelo} disabled={salvando}>
                  <Save className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <Button
              variant="secondary"
              className="w-full gap-2"
              disabled={!itens.length}
              onClick={baixarPDF}
            >
              <FileDown className="h-4 w-4" /> Baixar PDF
            </Button>
          </div>
        </section>

        <section className="arena-panel p-3 sm:p-4">
          <div className="no-print mb-3 flex items-center justify-between text-xs text-muted-foreground">
            <span className="arena-label">Pré-visualização A4</span>
            <span>
              {itens.length} cartelas · {paginas.length} folha(s){versoAtivo ? " · frente e verso" : ""}
            </span>
          </div>

          {cartelaFiltro && (
            <div className="no-print mb-3 flex items-center justify-between gap-2 rounded-md border border-primary/40 bg-primary/10 px-3 py-2 text-xs text-primary">
              <span>Imprimindo apenas a cartela {cartelaFiltro}</span>
              <button type="button" onClick={() => setCartelaFiltro("")} className="font-semibold underline">
                Mostrar todas
              </button>
            </div>
          )}

          {cartelas.isLoading ? (
            <div className="grid place-items-center py-16 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : itens.length === 0 ? (
            <EmptyState icon={Printer} title="Nenhuma cartela para imprimir" description="Gere cartelas para este evento ou selecione outro lote." />
          ) : (
            <div className="max-h-[72vh] overflow-auto rounded-md bg-[#0a0d12] p-3">
              <div className="print-area space-y-4">
                {paginas.map((grupo, indice) => (
                  <Fragment key={indice}>
                    {porPagina === 5 ? (
                      <FolhaCartelas
                        cartelas={grupo}
                        evento={eventoAtual}
                        premios={premios}
                        modelo={modelo}
                        sequencia={indice + 1}
                      />
                    ) : (
                    <div
                      className="print-sheet mx-auto bg-white shadow-lg"
                      style={{ width: "210mm", height: "297mm", padding: "8mm" }}
                    >
                      <div
                        className="grid gap-[4mm]"
                        style={{
                          height: "281mm",
                          gridTemplateColumns: `repeat(${layoutFolha.colunas}, minmax(0, 1fr))`,
                          gridTemplateRows: `repeat(${layoutFolha.linhas}, minmax(0, 1fr))`,
                        }}
                      >
                        {grupo.map((cartela) => (
                          <CartelaPrint key={cartela.id} cartela={cartela} modelo={modelo} />
                        ))}
                      </div>
                    </div>
                    )}
                    {versoAtivo && (
                      <div
                        className="print-sheet mx-auto bg-white shadow-lg"
                        style={{ width: "210mm", minHeight: "297mm", padding: "8mm" }}
                      >
                        <PatrocinadoresPrint
                          modelo={modelo}
                          patrocinadores={patrocinadores}
                          imagens={imagens}
                          anuncios={anunciosPorFolha}
                        />
                      </div>
                    )}
                  </Fragment>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}