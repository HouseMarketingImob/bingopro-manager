import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { exigirEscrita, gerarNumerosCartela, registrarAuditoria } from "@/lib/bingo.server";

const LOTE_MAX = 2000;

export const gerarCartelas = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      evento_id: z.string(),
      quantidade: z.number().int().min(1).max(LOTE_MAX),
      prefixo: z.string().max(6).optional(),
      centro_livre: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    exigirEscrita(context.user);
    const base44 = context.getBase44();
    const evento = await base44.entities.Evento.get(data.evento_id);
    const centroLivre = data.centro_livre ?? false;
    const prefixo = (data.prefixo ?? "C").trim().toUpperCase().slice(0, 6);

    const ultimaPagina = await base44.entities.Cartela.filter(
      { evento_id: data.evento_id },
      { sort: "-numero", limit: 1 },
    );
    const proximoNumero = (ultimaPagina.items[0]?.numero || 0) + 1;

    const usadas = new Set();
    const cartelas = [];
    let tentativas = 0;
    while (cartelas.length < data.quantidade && tentativas < data.quantidade * 40) {
      tentativas += 1;
      const gerada = gerarNumerosCartela(centroLivre);
      if (usadas.has(gerada.assinatura)) continue;
      usadas.add(gerada.assinatura);
      cartelas.push(gerada);
    }

    // Remove combinações que já existem no evento (evita cartelas duplicadas).
    for (let volta = 0; volta < 3; volta += 1) {
      const assinaturas = cartelas.map((c) => c.assinatura);
      const colisoes = new Set();
      for (let i = 0; i < assinaturas.length; i += 100) {
        const bloco = assinaturas.slice(i, i + 100);
        const existentes = await base44.entities.Cartela.filter(
          { evento_id: data.evento_id, assinatura: { $in: bloco } },
          { limit: 100 },
        );
        existentes.items.forEach((item) => colisoes.add(item.assinatura));
      }
      if (colisoes.size === 0) break;
      for (let i = 0; i < cartelas.length; i += 1) {
        let seguranca = 0;
        while (colisoes.has(cartelas[i].assinatura) && seguranca < 50) {
          seguranca += 1;
          const nova = gerarNumerosCartela(centroLivre);
          if (usadas.has(nova.assinatura)) continue;
          usadas.add(nova.assinatura);
          cartelas[i] = nova;
        }
      }
    }

    const lote = await base44.entities.LoteCartela.create({
      evento_id: data.evento_id,
      evento_nome: evento.nome,
      prefixo,
      quantidade: cartelas.length,
      primeiro_numero: proximoNumero,
      ultimo_numero: proximoNumero + cartelas.length - 1,
      centro_livre: centroLivre,
      criado_por_nome: context.user.full_name || context.user.email,
    });

    const registros = cartelas.map((cartela, indice) => {
      const numero = proximoNumero + indice;
      return {
        evento_id: data.evento_id,
        lote_id: lote.id,
        numero,
        identificador: `${prefixo}${String(numero).padStart(4, "0")}`,
        b: cartela.b,
        i: cartela.i,
        n: cartela.n,
        g: cartela.g,
        o: cartela.o,
        centro_livre: centroLivre,
        assinatura: cartela.assinatura,
        impressa: false,
      };
    });

    for (let i = 0; i < registros.length; i += 200) {
      await base44.entities.Cartela.bulkCreate(registros.slice(i, i + 200));
    }

    await registrarAuditoria(base44, context.user, {
      acao: "Lote de cartelas gerado",
      entidade: "LoteCartela",
      entidade_id: lote.id,
      evento_id: data.evento_id,
      detalhes: `${cartelas.length} cartelas · ${prefixo}${String(proximoNumero).padStart(4, "0")} a ${prefixo}${String(proximoNumero + cartelas.length - 1).padStart(4, "0")}`,
    });

    return {
      lote,
      quantidade: cartelas.length,
      primeiro: registros[0]?.identificador,
      ultimo: registros[registros.length - 1]?.identificador,
    };
  });

export const listarCartelas = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z
      .object({
        evento_id: z.string().optional(),
        lote_id: z.string().optional(),
        busca: z.string().max(40).optional(),
        cursor: z.string().optional(),
        limit: z.number().int().min(1).max(100).optional(),
      })
      .optional(),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const query = {};
    if (data?.evento_id) query.evento_id = data.evento_id;
    if (data?.lote_id) query.lote_id = data.lote_id;
    const busca = (data?.busca || "").trim().toUpperCase();
    if (busca) {
      query.identificador = { $regex: busca.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") };
    }
    const pagina = await base44.entities.Cartela.filter(query, {
      sort: "numero",
      limit: data?.limit || 50,
      ...(data?.cursor ? { cursor: data.cursor } : {}),
    });
    return pagina;
  });

export const obterCartela = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ identificador: z.string().min(1).max(30), evento_id: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const query = { identificador: data.identificador.trim().toUpperCase() };
    if (data.evento_id) query.evento_id = data.evento_id;
    const pagina = await base44.entities.Cartela.filter(query, { limit: 1 });
    const cartela = pagina.items[0];
    if (!cartela) return null;
    const lote = cartela.lote_id ? await base44.entities.LoteCartela.get(cartela.lote_id).catch(() => null) : null;
    return { cartela, lote };
  });

export const marcarCartelasImpressas = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ ids: z.array(z.string()).min(1).max(500) }))
  .handler(async ({ data, context }) => {
    exigirEscrita(context.user);
    const base44 = context.getBase44();
    const agora = new Date().toISOString();
    await base44.entities.Cartela.bulkUpdate(
      data.ids.map((id) => ({ id, impressa: true, impressa_em: agora })),
    );
    await registrarAuditoria(base44, context.user, {
      acao: "Cartelas impressas",
      entidade: "Cartela",
      detalhes: `${data.ids.length} cartelas`,
    });
    return { ok: true, total: data.ids.length };
  });

export const listarLotes = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ evento_id: z.string().optional() }).optional())
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const query = data?.evento_id ? { evento_id: data.evento_id } : {};
    const pagina = await base44.entities.LoteCartela.filter(query, { sort: "-created_date", limit: 100 });
    return pagina.items;
  });

export const listarModelos = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const pagina = await base44.entities.ModeloImpressao.filter({}, { sort: "-created_date", limit: 50 });
    return pagina.items;
  });

export const salvarModelo = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      nome: z.string().min(2).max(80),
      cartelas_por_pagina: z.number().int().min(1).max(9),
      cabecalho: z.string().max(120).optional(),
      rodape: z.string().max(120).optional(),
      logo_url: z.string().max(600).optional(),
      cor_primaria: z.string().max(20).optional(),
      mostrar_bordas: z.boolean().optional(),
      verso_ativo: z.boolean().optional(),
      patrocinadores: z.string().max(600).optional(),
      patrocinadores_imagens: z.array(z.string().max(600)).max(12).optional(),
      anuncios_por_folha: z.number().int().min(2).max(9).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    exigirEscrita(context.user);
    const base44 = context.getBase44();
    const modelo = await base44.entities.ModeloImpressao.create({ ...data, padrao: false });
    await registrarAuditoria(base44, context.user, {
      acao: "Modelo de impressão salvo",
      entidade: "ModeloImpressao",
      entidade_id: modelo.id,
      detalhes: modelo.nome,
    });
    return modelo;
  });

export const cartelasParaImpressao = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z.object({
      evento_id: z.string().optional(),
      lote_id: z.string().optional(),
      identificador: z.string().max(30).optional(),
      limite: z.number().int().min(1).max(500).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const query = {};
    if (data.evento_id) query.evento_id = data.evento_id;
    if (data.lote_id) query.lote_id = data.lote_id;
    if (data.identificador) query.identificador = data.identificador.trim().toUpperCase();
    const pagina = await base44.entities.Cartela.filter(query, { sort: "numero", limit: data.limite || 120 });
    return pagina.items;
  });