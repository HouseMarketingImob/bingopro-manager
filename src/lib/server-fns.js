import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { exigirAdmin, exigirEscrita, perfilDe, registrarAuditoria } from "@/lib/bingo.server";

const eventoBase = {
  nome: z.string().min(2).max(120),
  data: z.string().min(4).max(20),
  horario: z.string().max(10).optional(),
  descricao: z.string().max(1500).optional(),
  organizador: z.string().max(140).optional(),
  local: z.string().max(180).optional(),
  logo_url: z.string().max(600).optional(),
  status: z.enum(["planejado", "ativo", "encerrado"]).optional(),
};

export const obterDashboard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const [eventos, partidasRealizadas, cartelas, emAndamento, ultimaPagina, ativasPagina, eventoPagina, premiacoesPagina] =
      await Promise.all([
        base44.entities.Evento.count({}),
        base44.entities.Partida.count({ status: "encerrada" }),
        base44.entities.Cartela.count({}),
        base44.entities.Partida.count({ status: { $in: ["em_andamento", "pausada"] } }),
        base44.entities.Partida.filter({}, { sort: "-created_date", limit: 1 }),
        base44.entities.Partida.filter(
          { status: { $in: ["em_andamento", "pausada"] } },
          { sort: "-created_date", limit: 5 },
        ),
        base44.entities.Evento.filter({ status: "ativo" }, { sort: "-data", limit: 1 }),
        base44.entities.Premiacao.filter({ status: "ativa" }, { sort: "ordem", limit: 6 }),
      ]);

    const partidasAtivas = ativasPagina.items;
    const destaque = partidasAtivas[0] || ultimaPagina.items[0] || null;
    let bolas = [];
    if (destaque) {
      const pagina = await base44.entities.BolaSorteada.filter(
        { partida_id: destaque.id, desfeita: false },
        { sort: "ordem", limit: 100 },
      );
      bolas = pagina.items.map((b) => b.numero);
    }

    return {
      perfil: perfilDe(context.user),
      totais: { eventos, partidasRealizadas, cartelas, emAndamento },
      ultimaPartida: ultimaPagina.items[0] || null,
      partidasAtivas,
      eventoAtivo: eventoPagina.items[0] || null,
      premiacoes: premiacoesPagina.items,
      destaque,
      bolas,
    };
  });

export const listarEventos = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const [eventosPagina, partidasAgg, cartelasAgg] = await Promise.all([
      base44.entities.Evento.filter({}, { sort: "-data", limit: 200 }),
      base44.entities.Partida.aggregate({ query: {}, groupBy: "evento_id" }),
      base44.entities.Cartela.aggregate({ query: {}, groupBy: "evento_id" }),
    ]);
    const partidas = Object.fromEntries(partidasAgg.rows.map((r) => [r.evento_id, r.count]));
    const cartelas = Object.fromEntries(cartelasAgg.rows.map((r) => [r.evento_id, r.count]));
    return eventosPagina.items.map((evento) => ({
      ...evento,
      total_partidas: partidas[evento.id] || 0,
      total_cartelas: cartelas[evento.id] || 0,
    }));
  });

export const obterEvento = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const evento = await base44.entities.Evento.get(data.id);
    const [partidas, premiacoes, lotes, totalCartelas] = await Promise.all([
      base44.entities.Partida.filter({ evento_id: data.id }, { sort: "numero", limit: 100 }),
      base44.entities.Premiacao.filter({ evento_id: data.id }, { sort: "ordem", limit: 100 }),
      base44.entities.LoteCartela.filter({ evento_id: data.id }, { sort: "-created_date", limit: 50 }),
      base44.entities.Cartela.count({ evento_id: data.id }),
    ]);
    return {
      evento,
      partidas: partidas.items,
      premiacoes: premiacoes.items,
      lotes: lotes.items,
      totalCartelas,
    };
  });

export const criarEvento = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object(eventoBase))
  .handler(async ({ data, context }) => {
    exigirEscrita(context.user);
    const base44 = context.getBase44();
    const evento = await base44.entities.Evento.create({
      ...data,
      status: data.status || "planejado",
    });
    await registrarAuditoria(base44, context.user, {
      acao: "Evento criado",
      entidade: "Evento",
      entidade_id: evento.id,
      evento_id: evento.id,
      detalhes: evento.nome,
    });
    return evento;
  });

export const atualizarEvento = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string(),
      nome: eventoBase.nome.optional(),
      data: eventoBase.data.optional(),
      horario: eventoBase.horario,
      descricao: eventoBase.descricao,
      organizador: eventoBase.organizador,
      local: eventoBase.local,
      logo_url: eventoBase.logo_url,
      status: eventoBase.status,
    }),
  )
  .handler(async ({ data, context }) => {
    exigirEscrita(context.user);
    const base44 = context.getBase44();
    const { id, ...patch } = data;
    const evento = await base44.entities.Evento.update(id, patch);
    await registrarAuditoria(base44, context.user, {
      acao: "Evento atualizado",
      entidade: "Evento",
      entidade_id: id,
      evento_id: id,
      detalhes: evento.nome,
    });
    return evento;
  });

export const excluirEvento = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    exigirAdmin(context.user);
    const base44 = context.getBase44();
    const evento = await base44.entities.Evento.get(data.id);
    const partidas = await base44.entities.Partida.filter({ evento_id: data.id }, { limit: 500 });
    for (const partida of partidas.items) {
      await base44.entities.BolaSorteada.deleteMany({ partida_id: partida.id });
      await base44.entities.Ganhador.deleteMany({ partida_id: partida.id });
    }
    await Promise.all([
      base44.entities.Partida.deleteMany({ evento_id: data.id }),
      base44.entities.Cartela.deleteMany({ evento_id: data.id }),
      base44.entities.LoteCartela.deleteMany({ evento_id: data.id }),
      base44.entities.Premiacao.deleteMany({ evento_id: data.id }),
    ]);
    await base44.entities.Evento.delete(data.id);
    await registrarAuditoria(base44, context.user, {
      acao: "Evento excluído",
      entidade: "Evento",
      entidade_id: data.id,
      detalhes: evento.nome,
    });
    return { ok: true };
  });

export const criarPartida = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      evento_id: z.string(),
      nome: z.string().min(2).max(120),
      data_inicio: z.string().optional(),
      padrao_principal: z.string().max(40).optional(),
      observacoes: z.string().max(1000).optional(),
      total_cartelas: z.number().int().min(0).max(500000).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    exigirEscrita(context.user);
    const base44 = context.getBase44();
    const evento = await base44.entities.Evento.get(data.evento_id);
    const existentes = await base44.entities.Partida.count({ evento_id: data.evento_id });
    const cartelas = await base44.entities.Cartela.count({ evento_id: data.evento_id });
    const partida = await base44.entities.Partida.create({
      evento_id: data.evento_id,
      evento_nome: evento.nome,
      nome: data.nome,
      numero: existentes + 1,
      data_inicio: data.data_inicio || new Date().toISOString(),
      status: "aguardando",
      padrao_principal: data.padrao_principal || "cartela_cheia",
      total_cartelas: data.total_cartelas ?? cartelas,
      bolas_sorteadas: 0,
      observacoes: data.observacoes || "",
    });
    await registrarAuditoria(base44, context.user, {
      acao: "Partida criada",
      entidade: "Partida",
      entidade_id: partida.id,
      evento_id: data.evento_id,
      partida_id: partida.id,
      detalhes: `${evento.nome} · ${partida.nome}`,
    });
    return partida;
  });

export const atualizarPartida = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string(),
      nome: z.string().min(2).max(120).optional(),
      padrao_principal: z.string().max(40).optional(),
      observacoes: z.string().max(1000).optional(),
      total_cartelas: z.number().int().min(0).max(500000).optional(),
      data_inicio: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    exigirEscrita(context.user);
    const base44 = context.getBase44();
    const { id, ...patch } = data;
    const partida = await base44.entities.Partida.get(id);
    if (partida.status === "encerrada") {
      throw Object.assign(new Error("Partidas encerradas não podem ser alteradas."), { status: 409 });
    }
    const atualizada = await base44.entities.Partida.update(id, patch);
    await registrarAuditoria(base44, context.user, {
      acao: "Partida atualizada",
      entidade: "Partida",
      entidade_id: id,
      evento_id: partida.evento_id,
      partida_id: id,
      detalhes: atualizada.nome,
    });
    return atualizada;
  });

export const excluirPartida = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    exigirAdmin(context.user);
    const base44 = context.getBase44();
    const partida = await base44.entities.Partida.get(data.id);
    if (partida.status === "em_andamento" || partida.status === "pausada") {
      throw Object.assign(new Error("Encerre a partida antes de excluí-la."), { status: 409 });
    }
    await Promise.all([
      base44.entities.BolaSorteada.deleteMany({ partida_id: data.id }),
      base44.entities.Ganhador.deleteMany({ partida_id: data.id }),
      base44.entities.Conferencia.deleteMany({ partida_id: data.id }),
    ]);
    await base44.entities.Partida.delete(data.id);
    await registrarAuditoria(base44, context.user, {
      acao: "Partida excluída",
      entidade: "Partida",
      entidade_id: data.id,
      evento_id: partida.evento_id,
      detalhes: partida.nome,
    });
    return { ok: true };
  });

export const listarPartidas = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ evento_id: z.string().optional(), status: z.string().optional() }).optional())
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const query = {};
    if (data?.evento_id) query.evento_id = data.evento_id;
    if (data?.status) query.status = data.status;
    const pagina = await base44.entities.Partida.filter(query, { sort: "-created_date", limit: 200 });
    return pagina.items;
  });

export const criarPremiacao = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      evento_id: z.string(),
      partida_id: z.string().optional(),
      nome: z.string().min(2).max(120),
      descricao: z.string().max(800).optional(),
      valor: z.string().max(80).optional(),
      imagem_url: z.string().max(600).optional(),
      padrao: z.enum(["linha", "coluna", "diagonal", "quatro_cantos", "cartela_cheia", "personalizado"]),
      celulas: z.array(z.string()).max(25).optional(),
      ganhadores_qtd: z.number().int().min(1).max(100).optional(),
      status: z.enum(["ativa", "inativa"]).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    exigirEscrita(context.user);
    const base44 = context.getBase44();
    const existentes = await base44.entities.Premiacao.count({ evento_id: data.evento_id });
    const premiacao = await base44.entities.Premiacao.create({
      ...data,
      celulas: data.celulas || [],
      ganhadores_qtd: data.ganhadores_qtd ?? 1,
      status: data.status || "ativa",
      ordem: existentes + 1,
    });
    await registrarAuditoria(base44, context.user, {
      acao: "Premiação criada",
      entidade: "Premiacao",
      entidade_id: premiacao.id,
      evento_id: data.evento_id,
      detalhes: premiacao.nome,
    });
    return premiacao;
  });

export const atualizarPremiacao = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string(),
      nome: z.string().min(2).max(120).optional(),
      descricao: z.string().max(800).optional(),
      valor: z.string().max(80).optional(),
      imagem_url: z.string().max(600).optional(),
      padrao: z.enum(["linha", "coluna", "diagonal", "quatro_cantos", "cartela_cheia", "personalizado"]).optional(),
      celulas: z.array(z.string()).max(25).optional(),
      ganhadores_qtd: z.number().int().min(1).max(100).optional(),
      status: z.enum(["ativa", "inativa"]).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    exigirEscrita(context.user);
    const base44 = context.getBase44();
    const { id, ...patch } = data;
    const premiacao = await base44.entities.Premiacao.update(id, patch);
    await registrarAuditoria(base44, context.user, {
      acao: "Premiação atualizada",
      entidade: "Premiacao",
      entidade_id: id,
      evento_id: premiacao.evento_id,
      detalhes: premiacao.nome,
    });
    return premiacao;
  });

export const excluirPremiacao = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    exigirEscrita(context.user);
    const base44 = context.getBase44();
    const premiacao = await base44.entities.Premiacao.get(data.id);
    await base44.entities.Premiacao.delete(data.id);
    await registrarAuditoria(base44, context.user, {
      acao: "Premiação excluída",
      entidade: "Premiacao",
      entidade_id: data.id,
      evento_id: premiacao.evento_id,
      detalhes: premiacao.nome,
    });
    return { ok: true };
  });

export const premiacoesDoEvento = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ evento_id: z.string() }))
  .handler(async ({ data, context }) => {
    const pagina = await context.getBase44().entities.Premiacao.filter(
      { evento_id: data.evento_id },
      { sort: "ordem", limit: 50 },
    );
    return pagina.items;
  });

export const listarEquipe = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (perfilDe(context.user) !== "administrador") return { permitido: false, usuarios: [] };
    const base44 = context.getBase44().asServiceRole;
    const usuarios = await base44.entities.User.list();
    return {
      permitido: true,
      usuarios: usuarios.map((u) => ({
        id: u.id,
        full_name: u.full_name,
        email: u.email,
        role: u.role,
        cargo: u.cargo || (u.role === "admin" ? "administrador" : "operador"),
      })),
    };
  });

export const definirCargo = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string(), cargo: z.enum(["administrador", "operador", "consulta"]) }))
  .handler(async ({ data, context }) => {
    exigirAdmin(context.user);
    const base44 = context.getBase44().asServiceRole;
    const usuario = await base44.entities.User.update(data.id, { cargo: data.cargo });
    await registrarAuditoria(context.getBase44(), context.user, {
      acao: "Cargo atualizado",
      entidade: "User",
      entidade_id: data.id,
      detalhes: `${usuario.email} → ${data.cargo}`,
    });
    return { ok: true };
  });

export const convidarUsuario = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ email: z.string().min(5).max(160) }))
  .handler(async ({ data, context }) => {
    exigirAdmin(context.user);
    const base44 = context.getBase44();
    await base44.users.inviteUser(data.email.trim().toLowerCase(), "user");
    await registrarAuditoria(context.getBase44(), context.user, {
      acao: "Convite enviado",
      entidade: "User",
      detalhes: data.email,
    });
    return { ok: true };
  });

export const listarAuditoria = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const pagina = await base44.entities.Auditoria.filter({}, { sort: "-created_date", limit: 200 });
    return pagina.items;
  });