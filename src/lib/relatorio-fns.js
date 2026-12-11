import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { PADRAO_LABEL, STATUS_PARTIDA, letraDaBola } from "@/lib/bingo";

const formatoData = (valor) => {
  if (!valor) return "—";
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return String(valor);
  return data.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
};

export const obterRelatorio = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z.object({
      tipo: z.enum(["cartelas", "partidas", "bolas", "premiacoes", "ganhadores", "eventos"]),
      evento_id: z.string().optional(),
      partida_id: z.string().optional(),
      lote_id: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();

    if (data.tipo === "eventos") {
      const pagina = await base44.entities.Evento.filter({}, { sort: "-data", limit: 500 });
      return {
        titulo: "Eventos realizados",
        colunas: [
          { key: "nome", label: "Evento" },
          { key: "data", label: "Data" },
          { key: "horario", label: "Horário" },
          { key: "organizador", label: "Organizador" },
          { key: "local", label: "Local" },
          { key: "status", label: "Status" },
        ],
        linhas: pagina.items.map((e) => ({
          nome: e.nome,
          data: e.data,
          horario: e.horario || "—",
          organizador: e.organizador || "—",
          local: e.local || "—",
          status: e.status || "—",
        })),
      };
    }

    if (data.tipo === "partidas") {
      const query = data.evento_id ? { evento_id: data.evento_id } : {};
      const pagina = await base44.entities.Partida.filter(query, { sort: "-created_date", limit: 500 });
      return {
        titulo: "Partidas realizadas",
        colunas: [
          { key: "nome", label: "Partida" },
          { key: "evento", label: "Evento" },
          { key: "inicio", label: "Início" },
          { key: "status", label: "Status" },
          { key: "bolas", label: "Bolas" },
          { key: "cartelas", label: "Cartelas" },
        ],
        linhas: pagina.items.map((p) => ({
          nome: p.nome,
          evento: p.evento_nome || "—",
          inicio: formatoData(p.iniciada_em || p.data_inicio),
          status: STATUS_PARTIDA[p.status] || p.status,
          bolas: String(p.bolas_sorteadas || 0),
          cartelas: String(p.total_cartelas || 0),
        })),
      };
    }

    if (data.tipo === "bolas") {
      if (!data.partida_id) throw new Error("Selecione a partida para listar as bolas sorteadas.");
      const partida = await base44.entities.Partida.get(data.partida_id);
      const pagina = await base44.entities.BolaSorteada.filter(
        { partida_id: data.partida_id, desfeita: false },
        { sort: "ordem", limit: 100 },
      );
      return {
        titulo: `Histórico de bolas · ${partida.nome}`,
        colunas: [
          { key: "ordem", label: "Ordem" },
          { key: "bola", label: "Bola" },
          { key: "hora", label: "Horário" },
          { key: "tipo", label: "Tipo" },
          { key: "operador", label: "Operador" },
        ],
        linhas: pagina.items.map((b) => ({
          ordem: String(b.ordem),
          bola: `${letraDaBola(b.numero)}-${String(b.numero).padStart(2, "0")}`,
          hora: formatoData(b.sorteado_em || b.created_date),
          tipo: b.manual ? "Manual" : "Automático",
          operador: b.operador_nome || "—",
        })),
      };
    }

    if (data.tipo === "premiacoes") {
      const query = data.evento_id ? { evento_id: data.evento_id } : {};
      const pagina = await base44.entities.Premiacao.filter(query, { sort: "ordem", limit: 500 });
      return {
        titulo: "Premiações",
        colunas: [
          { key: "nome", label: "Premiação" },
          { key: "padrao", label: "Padrão" },
          { key: "valor", label: "Prêmio" },
          { key: "ganhadores", label: "Ganhadores" },
          { key: "status", label: "Status" },
        ],
        linhas: pagina.items.map((p) => ({
          nome: p.nome,
          padrao: PADRAO_LABEL[p.padrao] || p.padrao,
          valor: p.valor || "—",
          ganhadores: String(p.ganhadores_qtd || 1),
          status: p.status === "ativa" ? "Ativa" : "Inativa",
        })),
      };
    }

    if (data.tipo === "ganhadores") {
      const query = data.evento_id ? { evento_id: data.evento_id } : {};
      const pagina = await base44.entities.Ganhador.filter(query, { sort: "-created_date", limit: 500 });
      return {
        titulo: "Ganhadores",
        colunas: [
          { key: "nome", label: "Ganhador" },
          { key: "cartela", label: "Cartela" },
          { key: "premiacao", label: "Premiação" },
          { key: "padrao", label: "Padrão" },
          { key: "registrado", label: "Registrado em" },
          { key: "operador", label: "Operador" },
        ],
        linhas: pagina.items.map((g) => ({
          nome: g.nome_ganhador,
          cartela: g.cartela_identificador,
          premiacao: g.premiacao_nome || "—",
          padrao: PADRAO_LABEL[g.padrao] || g.padrao || "—",
          registrado: formatoData(g.registrado_em || g.created_date),
          operador: g.registrado_por || "—",
        })),
      };
    }

    const query = {};
    if (data.evento_id) query.evento_id = data.evento_id;
    if (data.lote_id) query.lote_id = data.lote_id;
    const pagina = await base44.entities.Cartela.filter(query, { sort: "numero", limit: 500 });
    return {
      titulo: "Cartelas geradas",
      colunas: [
        { key: "identificador", label: "Identificador" },
        { key: "numero", label: "Número" },
        { key: "centro", label: "Centro" },
        { key: "impressa", label: "Impressa" },
        { key: "criada", label: "Gerada em" },
      ],
      linhas: pagina.items.map((c) => ({
        identificador: c.identificador,
        numero: String(c.numero),
        centro: c.centro_livre ? "Livre" : "Numerado",
        impressa: c.impressa ? "Sim" : "Não",
        criada: formatoData(c.created_date),
      })),
    };
  });