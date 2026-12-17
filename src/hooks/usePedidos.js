import { useCallback, useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { DESC_LABELS, MEDIDA_LABELS } from "../lib/constants";
import { encontrarOuCriarCliente } from "../lib/clientes";
import { diasEntre, hojeISO } from "../lib/helpers";

function medidasVazias() {
  return Object.fromEntries(MEDIDA_LABELS.map((l) => [l, ""]));
}
function descricaoVazia() {
  return Object.fromEntries(DESC_LABELS.map((l) => [l, ""]));
}

export function pedidoVazio() {
  return {
    cliente: "",
    origemCliente: "",
    indicadoPor: "",
    indicadoPorCpf: "",
    vendedor: "Tales",
    dataPedido: new Date().toISOString().slice(0, 10),
    previsaoEntrega: "",
    dataEntrega: "",
    dataCobranca: "",
    quantidade: 1,
    status: "Aguardando Produção",
    qtEntregue: 0,
    aReceber: { valor: "", statusPagamento: "Pendente" },
    valorLiquidoRecebido: "",
    pagamentoDividido: false,
    valorEntrada: "",
    statusEntrada: "Pendente",
    valorRestante: "",
    statusRestante: "Pendente",
    formaPagamento: "",
    formaPagamentoEntrada: "",
    formaPagamentoRestante: "",
    recompra: false,
    assinatura: false,
    costureira: "Fabiana",
    pagoFabiana: { valor: "", statusPagamento: "Pendente", qtdCamisas: "" },
    valorPorCamisaFabiana: "",
    pagamentoFabianaDividido: false,
    valorEntradaFabiana: "",
    statusEntradaFabiana: "Pendente",
    valorRestanteFabiana: "",
    statusRestanteFabiana: "Pendente",
    medidas: medidasVazias(),
    descricao: descricaoVazia(),
    tecidos: [
      {
        codigo: "",
        nomenclatura: "",
        qtd: 1,
        numero: "",
        fornecedor: "",
        comprado: false,
        pesponto: "",
        colarinho: "",
        colarinhoObs: "",
        punho: "",
        monograma: "",
        manga: "Longa", // raramente é curta — já vem marcado, mas dá pra trocar
        vista: "",
      },
    ],
    observacoes: "",
    observacoesCostureira: "",
    semVendaTipo: "",
    liberadoProducao: false,
    urgente: false,
    enviadoFabi: false,
    medidasNovas: false,
    tecidoChegou: false,
    statusTecido: "aguardando",
    pausado: false,
    dataPausaInicio: "",
    diasPausados: 0,
    pausas: [],
  };
}

function rowParaPedido(row) {
  return {
    id: row.id,
    clienteId: row.cliente_id,
    criadoPor: row.criado_por || null,
    vendedorAtribuidoId: row.vendedor_atribuido_id || null,
    origemPlanoId: row.origem_plano_id || null,
    cliente: row.clientes?.nome || "",
    vendedor: row.vendedor || "",
    dataPedido: row.data_pedido,
    previsaoEntrega: row.previsao_entrega || "",
    dataEntrega: row.data_entrega || "",
    dataCobranca: row.data_cobranca || "",
    quantidade: row.quantidade,
    status: row.status,
    qtEntregue: row.qt_entregue,
    aReceber: { valor: row.valor_receber ?? "", statusPagamento: row.status_pagamento_receber },
    dataRecebimento: row.data_recebimento || "",
    valorLiquidoRecebido: row.valor_liquido_recebido ?? "",
    pagamentoDividido: !!row.pagamento_dividido,
    valorEntrada: row.valor_entrada ?? "",
    statusEntrada: row.status_entrada || "Pendente",
    valorRestante: row.valor_restante ?? "",
    statusRestante: row.status_restante || "Pendente",
    formaPagamento: row.forma_pagamento || "",
    formaPagamentoEntrada: row.forma_pagamento_entrada || "",
    formaPagamentoRestante: row.forma_pagamento_restante || "",
    recompra: row.recompra,
    assinatura: row.plano_assinatura,
    costureira: row.costureira || "Fabiana",
    pagoFabiana: { valor: row.valor_pago_fabiana ?? "", statusPagamento: row.status_pagamento_fabiana, qtdCamisas: row.qtd_camisas_fabiana ?? "" },
    valorPorCamisaFabiana: row.valor_por_camisa_fabiana ?? "",
    pagamentoFabianaDividido: !!row.pagamento_fabiana_dividido,
    valorEntradaFabiana: row.valor_entrada_fabiana ?? "",
    statusEntradaFabiana: row.status_entrada_fabiana || "Pendente",
    valorRestanteFabiana: row.valor_restante_fabiana ?? "",
    statusRestanteFabiana: row.status_restante_fabiana || "Pendente",
    medidas: { ...medidasVazias(), ...(row.medidas || {}) },
    descricao: { ...descricaoVazia(), ...(row.descricao || {}) },
    tecidos: (row.tecidos || [])
      .slice()
      .sort((a, b) => a.ordem - b.ordem)
      .map((t) => {
        // Pedidos de antes da mudança pra "característica por camisa"
        // (14/11/2026) guardavam tudo num bloco único em
        // pedidos.descricao, compartilhado por todas as camisas do
        // pedido — não existe coluna por item pra eles. Em vez de
        // aparecer em branco na ficha (perdendo a informação), cai de
        // volta pro valor antigo quando o campo novo dessa camisa ainda
        // está vazio. Os rótulos antigos (pré-renomeação) são
        // diferentes dos de hoje: "Colarinho (estilo)" → colarinho,
        // "Frente" → vista.
        const antigo = row.descricao || {};
        return {
          id: t.id,
          codigo: t.codigo || "",
          nomenclatura: t.nomenclatura || "",
          qtd: t.qtd ?? 1,
          numero: t.numero || "",
          fornecedor: t.fornecedor || "",
          metragem: t.metragem || "",
          valorMetro: t.valor_metro ?? "",
          comprado: !!t.comprado,
          compradoEm: t.comprado_em || null,
          metrosBaixados: t.metros_baixados ?? null,
          pesponto: t.pesponto || antigo["Pesponto"] || "",
          colarinho: t.colarinho || antigo["Colarinho (estilo)"] || "",
          colarinhoObs: t.colarinho_obs || antigo["Colarinho - Observação"] || "",
          punho: t.punho || antigo["Punho"] || "",
          monograma: t.monograma || antigo["Monograma"] || "",
          manga: t.manga || antigo["Manga"] || "",
          vista: t.vista || antigo["Frente"] || "",
        };
      }),
    observacoes: row.observacoes || "",
    observacoesCostureira: row.observacoes_costureira || "",
    semVendaTipo: row.sem_venda_tipo || "",
    liberadoProducao: !!row.liberado_producao,
    urgente: !!row.urgente,
    statusAtualizadoCostureiraEm: row.status_atualizado_costureira_em || null,
    configVisual: row.config_visual || null,
    enviadoFabi: row.enviado_fabi === undefined ? true : !!row.enviado_fabi,
    medidasNovas: !!row.medidas_novas,
    tecidoChegou: !!row.tecido_chegou,
    statusTecido: row.status_tecido || "aguardando",
    pausado: !!row.pausado,
    dataPausaInicio: row.data_pausa_inicio || "",
    diasPausados: row.dias_pausados || 0,
    pausas: (row.pedidos_pausas || []).map((pa) => ({
      id: pa.id,
      motivo: pa.motivo,
      dataInicio: pa.data_inicio,
      dataFim: pa.data_fim || "",
      observacao: pa.observacao || "",
    })),
  };
}

const SELECT = "*, clientes(nome), tecidos(*), pedidos_pausas(*)";

const CAMPO_PARA_COLUNA = {
  vendedor: "vendedor",
  vendedorAtribuidoId: "vendedor_atribuido_id",
  dataPedido: "data_pedido",
  previsaoEntrega: "previsao_entrega",
  dataEntrega: "data_entrega",
  dataCobranca: "data_cobranca",
  dataRecebimento: "data_recebimento",
  quantidade: "quantidade",
  status: "status",
  qtEntregue: "qt_entregue",
  valorLiquidoRecebido: "valor_liquido_recebido",
  pagamentoDividido: "pagamento_dividido",
  valorEntrada: "valor_entrada",
  statusEntrada: "status_entrada",
  valorRestante: "valor_restante",
  statusRestante: "status_restante",
  formaPagamento: "forma_pagamento",
  formaPagamentoEntrada: "forma_pagamento_entrada",
  formaPagamentoRestante: "forma_pagamento_restante",
  valorPorCamisaFabiana: "valor_por_camisa_fabiana",
  pagamentoFabianaDividido: "pagamento_fabiana_dividido",
  valorEntradaFabiana: "valor_entrada_fabiana",
  statusEntradaFabiana: "status_entrada_fabiana",
  valorRestanteFabiana: "valor_restante_fabiana",
  statusRestanteFabiana: "status_restante_fabiana",
  recompra: "recompra",
  assinatura: "plano_assinatura",
  costureira: "costureira",
  medidas: "medidas",
  descricao: "descricao",
  observacoes: "observacoes",
  observacoesCostureira: "observacoes_costureira",
  semVendaTipo: "sem_venda_tipo",
  liberadoProducao: "liberado_producao",
  urgente: "urgente",
  statusAtualizadoCostureiraEm: "status_atualizado_costureira_em",
  configVisual: "config_visual",
  enviadoFabi: "enviado_fabi",
  medidasNovas: "medidas_novas",
  tecidoChegou: "tecido_chegou",
  statusTecido: "status_tecido",
};

export function usePedidos() {
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);
  const [emAndamento, setEmAndamento] = useState(0);

  async function comIndicador(fn) {
    setEmAndamento((n) => n + 1);
    try {
      return await fn();
    } finally {
      setEmAndamento((n) => n - 1);
    }
  }

  const recarregar = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from("pedidos").select(SELECT).order("data_pedido", { ascending: false });
    if (error) {
      setErro(error.message);
    } else {
      setErro(null);
      setPedidos(data.map(rowParaPedido));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    recarregar();
  }, [recarregar]);

  async function criarPedido(p) {
    return comIndicador(async () => {
      const clienteId = await encontrarOuCriarCliente(p.cliente, { origem: p.origemCliente, indicadoPor: p.indicadoPor, indicadoPorCpf: p.indicadoPorCpf });
      const { data: pedidoRow, error } = await supabase
        .from("pedidos")
        .insert({
          cliente_id: clienteId,
          vendedor: p.vendedor || null,
          data_pedido: p.dataPedido,
          previsao_entrega: p.previsaoEntrega || null,
          data_cobranca: p.dataCobranca || null,
          quantidade: Number(p.quantidade) || 1,
          status: p.status,
          qt_entregue: Number(p.qtEntregue) || 0,
          valor_receber: p.aReceber.valor === "" ? null : Number(p.aReceber.valor),
          status_pagamento_receber: p.aReceber.statusPagamento,
          valor_liquido_recebido: p.valorLiquidoRecebido === "" || p.valorLiquidoRecebido == null ? null : Number(p.valorLiquidoRecebido),
          pagamento_dividido: !!p.pagamentoDividido,
          valor_entrada: p.valorEntrada === "" ? null : Number(p.valorEntrada),
          status_entrada: p.statusEntrada || null,
          valor_restante: p.valorRestante === "" ? null : Number(p.valorRestante),
          status_restante: p.statusRestante || null,
          forma_pagamento: p.formaPagamento || null,
          forma_pagamento_entrada: p.formaPagamentoEntrada || null,
          forma_pagamento_restante: p.formaPagamentoRestante || null,
          recompra: !!p.recompra,
          plano_assinatura: !!p.assinatura,
          origem_plano_id: p.origemPlanoId || null,
          costureira: p.costureira || "Fabiana",
          valor_pago_fabiana: p.pagoFabiana.valor === "" ? null : Number(p.pagoFabiana.valor),
          status_pagamento_fabiana: p.pagoFabiana.statusPagamento,
          qtd_camisas_fabiana: p.pagoFabiana.qtdCamisas === "" || p.pagoFabiana.qtdCamisas == null ? null : Number(p.pagoFabiana.qtdCamisas),
          valor_por_camisa_fabiana: p.valorPorCamisaFabiana === "" || p.valorPorCamisaFabiana == null ? null : Number(p.valorPorCamisaFabiana),
          pagamento_fabiana_dividido: !!p.pagamentoFabianaDividido,
          valor_entrada_fabiana: p.valorEntradaFabiana === "" ? null : Number(p.valorEntradaFabiana),
          status_entrada_fabiana: p.statusEntradaFabiana || null,
          valor_restante_fabiana: p.valorRestanteFabiana === "" ? null : Number(p.valorRestanteFabiana),
          status_restante_fabiana: p.statusRestanteFabiana || null,
          medidas: p.medidas,
          descricao: p.descricao,
          observacoes: p.observacoes || null,
          sem_venda_tipo: p.semVendaTipo || null,
          enviado_fabi: false,
          medidas_novas: !!p.medidasNovas,
          tecido_chegou: false,
          status_tecido: "aguardando",
        })
        .select("id")
        .single();
      if (error) throw error;

      const tecidosParaInserir = (p.tecidos || [])
        .filter((t) => t.codigo || t.fornecedor || t.numero || t.nomenclatura || t.metragem || t.valorMetro)
        .map((t, i) => ({
          pedido_id: pedidoRow.id,
          codigo: t.codigo || null,
          nomenclatura: t.nomenclatura || null,
          qtd: Number(t.qtd) || 1,
          numero: t.numero || null,
          fornecedor: t.fornecedor || null,
          metragem: t.metragem || null,
          valor_metro: t.valorMetro === "" || t.valorMetro == null ? null : Number(t.valorMetro),
          comprado: !!t.comprado,
          ordem: i,
          pesponto: t.pesponto || null,
          colarinho: t.colarinho || null,
          colarinho_obs: t.colarinhoObs || null,
          punho: t.punho || null,
          monograma: t.monograma || null,
          manga: t.manga || null,
          vista: t.vista || null,
        }));
      if (tecidosParaInserir.length) {
        const { error: errTec } = await supabase.from("tecidos").insert(tecidosParaInserir);
        if (errTec) throw errTec;
      }
      await recarregar();
      return { id: pedidoRow.id, clienteId };
    });
  }

  async function atualizarCampo(pedidoId, campo, valor) {
    // Ao marcar como Entregue, grava a data automaticamente (se ainda não
    // tiver uma) — é o que alimenta o cálculo de tempo médio de produção.
    const pedidoAtual = pedidos.find((p) => p.id === pedidoId);
    const marcarEntrega = campo === "status" && valor === "Entregue" && pedidoAtual && !pedidoAtual.dataEntrega;
    // Se ainda estava pausado quando marcou Entregue (esqueceu de
    // retomar), fecha a pausa sozinho — senão diasProducaoRealPedido
    // ficaria contando pausa pra sempre a partir de hoje.
    const diasDaPausaAberta = marcarEntrega && pedidoAtual.pausado && pedidoAtual.dataPausaInicio ? diasEntre(pedidoAtual.dataPausaInicio, hojeISO()) || 0 : 0;
    const retomarAoEntregar = marcarEntrega && pedidoAtual.pausado;
    // Pagamento dividido (entrada + restante) não passava por
    // atualizarSubcampo (só o "Recebido" único passa) — então nunca
    // carimbava dataRecebimento, e um "marcar recebido" acidental virava
    // impossível de achar depois (some da lista de Contas a Receber sem
    // deixar rastro de quando). Carimba aqui também, quando a segunda
    // metade confirma e a outra já estava recebida.
    const outroCampoDividido = campo === "statusEntrada" ? "statusRestante" : campo === "statusRestante" ? "statusEntrada" : null;
    const marcarRecebimentoDividido =
      outroCampoDividido && valor === "Recebido" && pedidoAtual?.[outroCampoDividido] === "Recebido" && !pedidoAtual?.dataRecebimento;
    const desmarcarRecebimentoDividido =
      outroCampoDividido && valor !== "Recebido" && pedidoAtual?.[outroCampoDividido] === "Recebido" && !!pedidoAtual?.dataRecebimento;
    const patch = {
      [campo]: valor,
      ...(marcarEntrega ? { dataEntrega: hojeISO() } : {}),
      ...(retomarAoEntregar ? { pausado: false, dataPausaInicio: "", diasPausados: (pedidoAtual.diasPausados || 0) + diasDaPausaAberta } : {}),
      ...(marcarRecebimentoDividido ? { dataRecebimento: hojeISO() } : desmarcarRecebimentoDividido ? { dataRecebimento: "" } : {}),
    };

    setPedidos((prev) => prev.map((p) => (p.id === pedidoId ? { ...p, ...patch } : p)));
    const coluna = CAMPO_PARA_COLUNA[campo];
    if (!coluna) return;
    await comIndicador(async () => {
      const update = { [coluna]: valor === "" ? null : valor };
      if (marcarEntrega) update.data_entrega = patch.dataEntrega;
      if (marcarRecebimentoDividido) update.data_recebimento = patch.dataRecebimento;
      if (desmarcarRecebimentoDividido) update.data_recebimento = null;
      if (retomarAoEntregar) {
        update.pausado = false;
        update.data_pausa_inicio = null;
        update.dias_pausados = patch.diasPausados;
      }
      const { error } = await supabase.from("pedidos").update(update).eq("id", pedidoId);
      if (error) setErro(error.message);
      const pausaAberta = retomarAoEntregar ? (pedidoAtual.pausas || []).find((pa) => !pa.dataFim) : null;
      if (pausaAberta?.id) {
        const { error: errPausa } = await supabase.from("pedidos_pausas").update({ data_fim: hojeISO() }).eq("id", pausaAberta.id);
        if (errPausa) setErro(errPausa.message);
      }
    });
  }

  // Pausa/retoma a produção do pedido — pra quando o cliente some e não
  // dá pra marcar a prova (não responde, viajou etc.), e o pedido fica
  // parado sem culpa da Fabi. Os dias pausados não contam no prazo médio
  // de produção (diasProducaoRealPedido, em helpers.js). O registro em
  // pedidos_pausas é um log paralelo só pra categorizar por motivo e
  // poder reportar o gargalo do cliente separado.
  async function pausarPedido(pedidoId, motivo = "cliente_prova", observacao = "") {
    const dataInicio = hojeISO();
    const patch = { pausado: true, dataPausaInicio: dataInicio };
    setPedidos((prev) =>
      prev.map((p) =>
        p.id === pedidoId ? { ...p, ...patch, pausas: [...(p.pausas || []), { id: null, motivo, dataInicio, dataFim: "", observacao }] } : p
      )
    );
    await comIndicador(async () => {
      const { error } = await supabase.from("pedidos").update({ pausado: true, data_pausa_inicio: dataInicio }).eq("id", pedidoId);
      if (error) setErro(error.message);
      const { data: pausaRow, error: errPausa } = await supabase
        .from("pedidos_pausas")
        .insert({ pedido_id: pedidoId, motivo, data_inicio: dataInicio, observacao: observacao || null })
        .select("id")
        .single();
      if (errPausa) setErro(errPausa.message);
      else setPedidos((prev) => prev.map((p) => (p.id === pedidoId ? { ...p, pausas: p.pausas.map((pa) => (pa.id === null && !pa.dataFim ? { ...pa, id: pausaRow.id } : pa)) } : p)));
    });
  }

  async function retomarPedido(pedidoId) {
    const pedidoAtual = pedidos.find((p) => p.id === pedidoId);
    if (!pedidoAtual) return;
    const dias = pedidoAtual.dataPausaInicio ? diasEntre(pedidoAtual.dataPausaInicio, hojeISO()) || 0 : 0;
    const diasPausados = (pedidoAtual.diasPausados || 0) + dias;
    const dataFim = hojeISO();
    const pausaAberta = (pedidoAtual.pausas || []).find((pa) => !pa.dataFim);
    const patch = { pausado: false, dataPausaInicio: "", diasPausados };
    setPedidos((prev) =>
      prev.map((p) =>
        p.id === pedidoId ? { ...p, ...patch, pausas: (p.pausas || []).map((pa) => (pa === pausaAberta ? { ...pa, dataFim } : pa)) } : p
      )
    );
    await comIndicador(async () => {
      const { error } = await supabase.from("pedidos").update({ pausado: false, data_pausa_inicio: null, dias_pausados: diasPausados }).eq("id", pedidoId);
      if (error) setErro(error.message);
      if (pausaAberta?.id) {
        const { error: errPausa } = await supabase.from("pedidos_pausas").update({ data_fim: dataFim }).eq("id", pausaAberta.id);
        if (errPausa) setErro(errPausa.message);
      }
    });
  }

  // Carimba (ou limpa) data_recebimento quando o pagamento do cliente vira
  // "Recebido" — mesma ideia da data_pagamento das despesas, mas do lado
  // da receita. É o que permite montar um livro-caixa por mês de verdade
  // (antes só existia data do pedido/vencimento, nunca "quando entrou").
  async function atualizarSubcampo(pedidoId, grupo, sub, valor) {
    const pedidoAtual = pedidos.find((p) => p.id === pedidoId);
    const jaEraRecebido = pedidoAtual?.aReceber?.statusPagamento === "Recebido";
    const marcarRecebimento = grupo === "aReceber" && sub === "statusPagamento" && valor === "Recebido" && !jaEraRecebido;
    const desmarcarRecebimento = grupo === "aReceber" && sub === "statusPagamento" && valor !== "Recebido" && jaEraRecebido;
    const patchRecebimento = marcarRecebimento ? { dataRecebimento: hojeISO() } : desmarcarRecebimento ? { dataRecebimento: "" } : {};

    setPedidos((prev) => prev.map((p) => (p.id === pedidoId ? { ...p, [grupo]: { ...p[grupo], [sub]: valor }, ...patchRecebimento } : p)));
    const MAPA_COLUNA = {
      aReceber: { valor: "valor_receber", statusPagamento: "status_pagamento_receber" },
      pagoFabiana: { valor: "valor_pago_fabiana", statusPagamento: "status_pagamento_fabiana", qtdCamisas: "qtd_camisas_fabiana" },
    };
    const coluna = MAPA_COLUNA[grupo]?.[sub];
    const ehNumerico = sub === "valor" || sub === "qtdCamisas";
    const valorFinal = ehNumerico ? (valor === "" ? null : Number(valor)) : valor;
    await comIndicador(async () => {
      if (!coluna) return;
      const update = { [coluna]: valorFinal };
      if (marcarRecebimento) update.data_recebimento = hojeISO();
      if (desmarcarRecebimento) update.data_recebimento = null;
      const { error } = await supabase.from("pedidos").update(update).eq("id", pedidoId);
      if (error) setErro(error.message);
    });
  }

  async function removerPedido(pedidoId) {
    setPedidos((prev) => prev.filter((p) => p.id !== pedidoId));
    await comIndicador(async () => {
      const { error } = await supabase.from("pedidos").delete().eq("id", pedidoId);
      if (error) setErro(error.message);
    });
  }

  async function adicionarTecido(pedidoId) {
    const pedido = pedidos.find((p) => p.id === pedidoId);
    const ordem = pedido ? pedido.tecidos.length : 0;
    return comIndicador(async () => {
      const { data, error } = await supabase
        .from("tecidos")
        .insert({ pedido_id: pedidoId, qtd: 1, comprado: false, ordem, manga: "Longa" })
        .select()
        .single();
      if (error) {
        setErro(error.message);
        return null;
      }
      setPedidos((prev) =>
        prev.map((p) =>
          p.id === pedidoId
            ? {
                ...p,
                tecidos: [
                  ...p.tecidos,
                  {
                    id: data.id,
                    codigo: "",
                    nomenclatura: "",
                    qtd: 1,
                    numero: "",
                    fornecedor: "",
                    comprado: false,
                    metrosBaixados: null,
                    pesponto: "",
                    colarinho: "",
                    colarinhoObs: "",
                    punho: "",
                    monograma: "",
                    manga: "Longa",
                    vista: "",
                  },
                ],
              }
            : p
        )
      );
      return data.id;
    });
  }

  async function atualizarTecido(pedidoId, tecidoId, campo, valor) {
    setPedidos((prev) =>
      prev.map((p) =>
        p.id === pedidoId ? { ...p, tecidos: p.tecidos.map((t) => (t.id === tecidoId ? { ...t, [campo]: valor } : t)) } : p
      )
    );
    // valorMetro/colarinhoObs/compradoEm têm nome de coluna diferente do
    // campo em JS — string vazia em valorMetro (numeric) também dá erro,
    // tem que virar null.
    const coluna =
      campo === "valorMetro" ? "valor_metro" : campo === "colarinhoObs" ? "colarinho_obs" : campo === "compradoEm" ? "comprado_em" : campo;
    const valorFinal = campo === "qtd" ? Number(valor) || 1 : campo === "valorMetro" ? (valor === "" ? null : Number(valor)) : valor;
    await comIndicador(async () => {
      const { error } = await supabase.from("tecidos").update({ [coluna]: valorFinal }).eq("id", tecidoId);
      if (error) setErro(error.message);
    });
  }

  return {
    pedidos,
    loading,
    erro,
    limparErro: () => setErro(null),
    saving: emAndamento > 0,
    recarregar,
    criarPedido,
    atualizarCampo,
    atualizarSubcampo,
    pausarPedido,
    retomarPedido,
    removerPedido,
    adicionarTecido,
    atualizarTecido,
  };
}
