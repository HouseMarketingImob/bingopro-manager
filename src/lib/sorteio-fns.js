import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { exigirEscrita, inteiroAleatorio, perfilDe, registrarAuditoria } from "@/lib/bingo.server";
import { TODAS_AS_BOLAS, conferirCartela, letraDaBola } from "@/lib/bingo";

const conflito = (mensagem) => Object.assign(new Error(mensagem), { status: 409 });

async function bolasAtivas(base44, partidaId) {
  const pagina = await base44.entities.BolaSorteada.filter(
    { partida_id: partidaId, desfeita: false },
    { sort: "ordem", limit: 100 },
  );
  return pagina.items;
}

// Situação das cartelas do evento em relação ao padrão da partida.
async function resumoDaPartida(base44, partida, sorteados) {
  const padrao = partida.padrao_principal || "cartela_cheia";
  const [premiacoesPagina, total] = await Promise.all([
    base44.entities.Premiacao.filter({ evento_id: partida.evento_id, padrao, status: "ativa" }, { limit: 1 }),
    base44.entities.Cartela.count({ evento_id: partida.evento_id }),
  ]);
  const celulas = premiacoesPagina.items[0]?.celulas || [];

  const cartelas = [];
  let cursor;
  for (let pagina = 0; pagina < 4; pagina += 1) {
    const lote = await base44.entities.Cartela.filter({ evento_id: partida.evento_id }, { limit: 500, cursor });
    cartelas.push(...lote.items);
    if (!lote.has_more) break;
    cursor = lote.next_cursor;
  }

  const faixas = { zero: 0, um: 0, dois: 0, tres: 0, mais: 0 };
  const paraBater = [];
  const proximas = [];
  let minimo = null;
  cartelas.forEach((cartela) => {
    const resultado = conferirCartela(cartela, sorteados, padrao, celulas);
    const faltam = resultado.vencedor ? 0 : resultado.faltantesPadrao.length;
    if (minimo === null || faltam < minimo) minimo = faltam;
    if (faltam <= 3) proximas.push({ identificador: cartela.identificador, faltam });
    if (faltam === 0) faixas.zero += 1;
    else if (faltam === 1) {
      faixas.um += 1;
      if (paraBater.length < 12) paraBater.push(cartela.identificador);
    } else if (faltam === 2) faixas.dois += 1;
    else if (faltam === 3) faixas.tres += 1;
    else faixas.mais += 1;
  });

  return {
    padrao,
    total,
    analisadas: cartelas.length,
    parcial: cartelas.length < total,
    faixas,
    paraBater,
    minimo,
    proximas: proximas.sort((a, b) => a.faltam - b.faltam || a.identificador.localeCompare(b.identificador)).slice(0, 8),
  };
}

export const resumoCartelas = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ partida_id: z.string() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const partida = await base44.entities.Partida.get(data.partida_id);
    const bolas = await bolasAtivas(base44, data.partida_id);
    return resumoDaPartida(
      base44,
      partida,
      bolas.map((bola) => bola.numero),
    );
  });

export const obterOperacao = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ partida_id: z.string() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const partida = await base44.entities.Partida.get(data.partida_id);
    const [bolas, premiacoes, ganhadores, totalCartelas] = await Promise.all([
      bolasAtivas(base44, data.partida_id),
      base44.entities.Premiacao.filter({ evento_id: partida.evento_id }, { sort: "ordem", limit: 50 }),
      base44.entities.Ganhador.filter({ partida_id: data.partida_id }, { sort: "-created_date", limit: 50 }),
      base44.entities.Cartela.count({ evento_id: partida.evento_id }),
    ]);
    return {
      partida,
      bolas,
      premiacoes: premiacoes.items,
      ganhadores: ganhadores.items,
      totalCartelas,
      resumo: await resumoDaPartida(
        base44,
        partida,
        bolas.map((bola) => bola.numero),
      ),
      perfil: perfilDe(context.user),
    };
  });

// Estado enxuto para a tela de projeção (telão): sem histórico, só as bolas ativas.
export const obterProjecao = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ partida_id: z.string() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const partida = await base44.entities.Partida.get(data.partida_id);
    const bolas = await bolasAtivas(base44, data.partida_id);
    const numeros = bolas.map((bola) => bola.numero);
    return {
      partida,
      bolas: bolas.map((bola) => ({ numero: bola.numero, letra: letraDaBola(bola.numero), ordem: bola.ordem })),
      resumo: await resumoDaPartida(base44, partida, numeros),
    };
  });

export const sortearBola = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      partida_id: z.string(),
      numero: z.number().int().min(1).max(75).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    exigirEscrita(context.user);
    const base44 = context.getBase44();
    const partida = await base44.entities.Partida.get(data.partida_id);
    if (partida.status === "encerrada") throw conflito("Esta partida já foi encerrada.");
    if (partida.status === "pausada") throw conflito("A partida está pausada.");

    const ativas = await bolasAtivas(base44, data.partida_id);
    const usados = new Set(ativas.map((b) => b.numero));
    if (usados.size >= 75) throw conflito("Todas as 75 bolas já foram sorteadas.");

    let numero = data.numero;
    if (numero) {
      if (usados.has(numero)) throw conflito(`A bola ${numero} já foi sorteada nesta partida.`);
    } else {
      const disponiveis = TODAS_AS_BOLAS.filter((n) => !usados.has(n));
      numero = disponiveis[inteiroAleatorio(disponiveis.length)];
    }

    const letra = letraDaBola(numero);
    const registro = await base44.entities.BolaSorteada.create({
      partida_id: data.partida_id,
      numero,
      letra,
      ordem: usados.size + 1,
      manual: Boolean(data.numero),
      desfeita: false,
      sorteado_em: new Date().toISOString(),
      operador_nome: context.user.full_name || context.user.email,
    });

    // Integridade sob operação simultânea: apenas o primeiro registro da bola permanece.
    const concorrentes = await base44.entities.BolaSorteada.filter(
      { partida_id: data.partida_id, numero, desfeita: false },
      { sort: "created_date", limit: 10 },
    );
    if (concorrentes.items.length > 1) {
      const ordenados = [...concorrentes.items].sort(
        (a, b) => String(a.created_date).localeCompare(String(b.created_date)) || String(a.id).localeCompare(String(b.id)),
      );
      const vencedor = ordenados[0];
      if (vencedor.id !== registro.id) {
        await base44.entities.BolaSorteada.delete(registro.id);
        throw conflito("Outro operador sorteou esta bola ao mesmo tempo. Tente novamente.");
      }
      for (const duplicada of ordenados.slice(1)) {
        await base44.entities.BolaSorteada.delete(duplicada.id);
      }
    }

    const total = usados.size + 1;
    await base44.entities.Partida.update(data.partida_id, {
      status: partida.status === "aguardando" ? "em_andamento" : partida.status,
      bolas_sorteadas: total,
      ultima_bola: numero,
      ultima_bola_letra: letra,
      iniciada_em: partida.iniciada_em || new Date().toISOString(),
    });

    await registrarAuditoria(base44, context.user, {
      acao: "Bola sorteada",
      entidade: "BolaSorteada",
      entidade_id: registro.id,
      evento_id: partida.evento_id,
      partida_id: data.partida_id,
      detalhes: `${letra}-${numero} (${data.numero ? "manual" : "automático"}) · ${partida.nome}`,
    });

    return { numero, letra, ordem: total, sorteado_em: registro.sorteado_em };
  });

export const desfazerSorteio = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ partida_id: z.string(), numero: z.number().int().min(1).max(75).optional() }))
  .handler(async ({ data, context }) => {
    exigirEscrita(context.user);
    const base44 = context.getBase44();
    const partida = await base44.entities.Partida.get(data.partida_id);
    if (partida.status === "encerrada") throw conflito("Partidas encerradas não podem ser alteradas.");

    const ativas = await bolasAtivas(base44, data.partida_id);
    const ultima = data.numero ? ativas.find((bola) => bola.numero === data.numero) : ativas[ativas.length - 1];
    if (!ultima) {
      throw conflito(data.numero ? `A bola ${data.numero} não está entre as sorteadas.` : "Nenhuma bola sorteada para desfazer.");
    }

    await base44.entities.BolaSorteada.update(ultima.id, { desfeita: true });
    const restantes = ativas.filter((b) => b.id !== ultima.id);
    if (data.numero) {
      await base44.entities.BolaSorteada.bulkUpdate(
        restantes.map((bola, indice) => ({ id: bola.id, ordem: indice + 1 })),
      );
    }
    const novaUltima = restantes[restantes.length - 1];

    await base44.entities.Partida.update(data.partida_id, {
      bolas_sorteadas: restantes.length,
      ultima_bola: novaUltima?.numero ?? 0,
      ultima_bola_letra: novaUltima?.letra ?? "",
    });

    await registrarAuditoria(base44, context.user, {
      acao: "Sorteio desfeito",
      entidade: "BolaSorteada",
      entidade_id: ultima.id,
      evento_id: partida.evento_id,
      partida_id: data.partida_id,
      detalhes: `Bola ${ultima.letra}-${ultima.numero} removida${data.numero ? " (correção manual)" : ""} · ${partida.nome}`,
    });

    return { numero: ultima.numero, letra: ultima.letra, restantes: restantes.length };
  });

export const alterarStatusPartida = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ partida_id: z.string(), acao: z.enum(["pausar", "retomar", "encerrar"]) }))
  .handler(async ({ data, context }) => {
    exigirEscrita(context.user);
    const base44 = context.getBase44();
    const partida = await base44.entities.Partida.get(data.partida_id);
    if (partida.status === "encerrada") throw conflito("Esta partida já está encerrada.");

    const patch = {};
    if (data.acao === "pausar") patch.status = "pausada";
    if (data.acao === "retomar") patch.status = "em_andamento";
    if (data.acao === "encerrar") {
      patch.status = "encerrada";
      patch.encerrada_em = new Date().toISOString();
    }

    const atualizada = await base44.entities.Partida.update(data.partida_id, patch);
    await registrarAuditoria(base44, context.user, {
      acao: data.acao === "pausar" ? "Partida pausada" : data.acao === "retomar" ? "Partida retomada" : "Partida encerrada",
      entidade: "Partida",
      entidade_id: data.partida_id,
      evento_id: partida.evento_id,
      partida_id: data.partida_id,
      detalhes: partida.nome,
    });
    return atualizada;
  });

export const conferirCartelaOperacao = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      partida_id: z.string(),
      identificador: z.string().min(1).max(30),
      padrao: z.string().max(40).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const partida = await base44.entities.Partida.get(data.partida_id);
    const identificador = data.identificador.trim().toUpperCase();
    const cartelaPagina = await base44.entities.Cartela.filter(
      { evento_id: partida.evento_id, identificador },
      { limit: 1 },
    );
    const cartela = cartelaPagina.items[0];
    if (!cartela) return { encontrada: false, identificador };

    const bolas = await bolasAtivas(base44, data.partida_id);
    const sorteados = bolas.map((b) => b.numero);
    const premiacoesPagina = await base44.entities.Premiacao.filter(
      { evento_id: partida.evento_id, status: "ativa" },
      { sort: "ordem", limit: 50 },
    );

    const padrao = data.padrao || partida.padrao_principal || "cartela_cheia";
    const premiacao = premiacoesPagina.items.find((p) => p.padrao === padrao);
    const resultado = conferirCartela(cartela, sorteados, padrao, premiacao?.celulas || []);

    const conferencia = await base44.entities.Conferencia.create({
      partida_id: data.partida_id,
      cartela_id: cartela.id,
      cartela_identificador: cartela.identificador,
      padrao,
      marcados: resultado.marcados,
      total: resultado.total,
      faltantes: resultado.faltantesGerais.slice(0, 25),
      vencedor: resultado.vencedor,
      operador_nome: context.user.full_name || context.user.email,
      registrado_em: new Date().toISOString(),
      ganhador_registrado: false,
    });

    await registrarAuditoria(base44, context.user, {
      acao: "Conferência de cartela",
      entidade: "Conferencia",
      entidade_id: conferencia.id,
      evento_id: partida.evento_id,
      partida_id: data.partida_id,
      detalhes: `${identificador} · ${resultado.marcados}/${resultado.total} · ${resultado.vencedor ? "padrão completo" : "sem padrão"}`,
    });

    return {
      encontrada: true,
      cartela,
      conferencia_id: conferencia.id,
      padrao,
      ...resultado,
      premiacoes: premiacoesPagina.items,
      sorteados,
    };
  });

export const registrarGanhador = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      partida_id: z.string(),
      cartela_identificador: z.string().min(1).max(30),
      premiacao_id: z.string().optional(),
      nome_ganhador: z.string().min(2).max(120),
      documento: z.string().max(40).optional(),
      padrao: z.string().max(40).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    exigirEscrita(context.user);
    const base44 = context.getBase44();
    const partida = await base44.entities.Partida.get(data.partida_id);
    const identificador = data.cartela_identificador.trim().toUpperCase();
    const cartelaPagina = await base44.entities.Cartela.filter(
      { evento_id: partida.evento_id, identificador },
      { limit: 1 },
    );
    const cartela = cartelaPagina.items[0];
    if (!cartela) throw conflito("Cartela não encontrada neste evento.");

    let premiacao = null;
    if (data.premiacao_id) {
      premiacao = await base44.entities.Premiacao.get(data.premiacao_id).catch(() => null);
    }

    const ganhador = await base44.entities.Ganhador.create({
      partida_id: data.partida_id,
      evento_id: partida.evento_id,
      cartela_id: cartela.id,
      cartela_identificador: cartela.identificador,
      premiacao_id: premiacao?.id || "",
      premiacao_nome: premiacao?.nome || "Premiação da partida",
      nome_ganhador: data.nome_ganhador,
      documento: data.documento || "",
      padrao: data.padrao || premiacao?.padrao || partida.padrao_principal || "",
      registrado_por: context.user.full_name || context.user.email,
      registrado_em: new Date().toISOString(),
      validado: true,
    });

    await registrarAuditoria(base44, context.user, {
      acao: "Ganhador registrado",
      entidade: "Ganhador",
      entidade_id: ganhador.id,
      evento_id: partida.evento_id,
      partida_id: data.partida_id,
      detalhes: `${cartela.identificador} · ${data.nome_ganhador}`,
    });

    return ganhador;
  });

export const listarGanhadores = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ partida_id: z.string().optional() }).optional())
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const query = data?.partida_id ? { partida_id: data.partida_id } : {};
    const pagina = await base44.entities.Ganhador.filter(query, { sort: "-created_date", limit: 200 });
    return pagina.items;
  });