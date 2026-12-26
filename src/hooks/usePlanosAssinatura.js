import { useCallback, useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { encontrarOuCriarCliente } from "../lib/clientes";
import { DESC_LABELS, MEDIDA_LABELS } from "../lib/constants";
import { hojeISO } from "../lib/helpers";

function medidasVazias() {
  return Object.fromEntries(MEDIDA_LABELS.map((l) => [l, ""]));
}
function descricaoVazia() {
  return Object.fromEntries(DESC_LABELS.map((l) => [l, ""]));
}

export function planoVazio() {
  return {
    cliente: "",
    vendedor: "",
    quantidade: 12,
    dataVenda: "",
    valorReceber: "",
    statusPagamentoVenda: "Pendente",
    pagamentoDividido: false,
    valorEntrada: "",
    statusEntrada: "Pendente",
    valorRestante: "",
    statusRestante: "Pendente",
    valorFabiana: "",
    formaPagamento: "",
    valorLiquidoRecebido: "",
    dataCobranca: "",
    dataRecebimento: "",
    medidas: medidasVazias(),
    descricao: descricaoVazia(),
    tecidos: [{ codigo: "", qtd: 1, numero: "", fornecedor: "", comprado: false }],
    observacoes: "",
  };
}

function rowParaPlano(row) {
  return {
    id: row.id,
    clienteId: row.cliente_id,
    cliente: row.clientes?.nome || "",
    vendedor: row.vendedor || "",
    quantidade: row.quantidade,
    qtEntregue: row.qt_entregue,
    dataVenda: row.data_venda || "",
    valorReceber: row.valor_receber ?? "",
    statusPagamentoVenda: row.status_pagamento_venda || "Pendente",
    pagamentoDividido: !!row.pagamento_dividido,
    valorEntrada: row.valor_entrada ?? "",
    statusEntrada: row.status_entrada || "Pendente",
    valorRestante: row.valor_restante ?? "",
    statusRestante: row.status_restante || "Pendente",
    valorFabiana: row.valor_pago_fabiana ?? "",
    formaPagamento: row.forma_pagamento || "",
    valorLiquidoRecebido: row.valor_liquido_recebido ?? "",
    dataCobranca: row.data_cobranca || "",
    dataRecebimento: row.data_recebimento || "",
    medidas: { ...medidasVazias(), ...(row.medidas || {}) },
    descricao: { ...descricaoVazia(), ...(row.descricao || {}) },
    tecidos: row.tecidos || [],
    observacoes: row.observacoes || "",
    ativo: row.ativo,
  };
}

const SELECT = "*, clientes(nome)";

const CAMPO_PARA_COLUNA = {
  vendedor: "vendedor",
  quantidade: "quantidade",
  qtEntregue: "qt_entregue",
  dataVenda: "data_venda",
  valorReceber: "valor_receber",
  statusPagamentoVenda: "status_pagamento_venda",
  pagamentoDividido: "pagamento_dividido",
  valorEntrada: "valor_entrada",
  statusEntrada: "status_entrada",
  valorRestante: "valor_restante",
  statusRestante: "status_restante",
  valorFabiana: "valor_pago_fabiana",
  formaPagamento: "forma_pagamento",
  valorLiquidoRecebido: "valor_liquido_recebido",
  dataCobranca: "data_cobranca",
  dataRecebimento: "data_recebimento",
  medidas: "medidas",
  descricao: "descricao",
  tecidos: "tecidos",
  observacoes: "observacoes",
  ativo: "ativo",
};

export function usePlanosAssinatura() {
  const [planos, setPlanos] = useState([]);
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
    const { data, error } = await supabase.from("planos_assinatura").select(SELECT).order("created_at", { ascending: false });
    if (error) {
      setErro(error.message);
    } else {
      setErro(null);
      setPlanos(data.map(rowParaPlano));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    recarregar();
  }, [recarregar]);

  async function criarPlano(pl) {
    return comIndicador(async () => {
      const clienteId = await encontrarOuCriarCliente(pl.cliente);
      const { error } = await supabase.from("planos_assinatura").insert({
        cliente_id: clienteId,
        vendedor: pl.vendedor || null,
        quantidade: Number(pl.quantidade) || 1,
        qt_entregue: Number(pl.qtEntregue) || 0,
        data_venda: pl.dataVenda || null,
        valor_receber: pl.valorReceber === "" ? null : Number(pl.valorReceber),
        status_pagamento_venda: pl.statusPagamentoVenda || null,
        pagamento_dividido: !!pl.pagamentoDividido,
        valor_entrada: pl.valorEntrada === "" ? null : Number(pl.valorEntrada),
        status_entrada: pl.statusEntrada || null,
        valor_restante: pl.valorRestante === "" ? null : Number(pl.valorRestante),
        status_restante: pl.statusRestante || null,
        valor_pago_fabiana: pl.valorFabiana === "" || pl.valorFabiana == null ? null : Number(pl.valorFabiana),
        forma_pagamento: pl.formaPagamento || null,
        valor_liquido_recebido: pl.valorLiquidoRecebido === "" || pl.valorLiquidoRecebido == null ? null : Number(pl.valorLiquidoRecebido),
        data_cobranca: pl.dataCobranca || null,
        data_recebimento: pl.dataRecebimento || null,
        medidas: pl.medidas,
        descricao: pl.descricao,
        tecidos: pl.tecidos || [],
        observacoes: pl.observacoes || null,
      });
      if (error) throw error;
      await recarregar();
    });
  }

  async function atualizarCampo(planoId, campo, valor) {
    // Mesmo carimbo de "quando foi recebido" que já existe nos pedidos —
    // pro plano de assinatura ele é o que faz o valor total aparecer (e
    // depois sumir, com rastro) em Contas a Receber. Cobre tanto o
    // pagamento único quanto o dividido (entrada + restante).
    const planoAtual = planos.find((pl) => pl.id === planoId);
    const marcarRecebimento = campo === "statusPagamentoVenda" && valor === "Recebido" && planoAtual?.statusPagamentoVenda !== "Recebido";
    const desmarcarRecebimento = campo === "statusPagamentoVenda" && valor !== "Recebido" && planoAtual?.statusPagamentoVenda === "Recebido";
    const outroCampoDividido = campo === "statusEntrada" ? "statusRestante" : campo === "statusRestante" ? "statusEntrada" : null;
    const marcarRecebimentoDividido =
      outroCampoDividido && valor === "Recebido" && planoAtual?.[outroCampoDividido] === "Recebido" && !planoAtual?.dataRecebimento;
    const desmarcarRecebimentoDividido =
      outroCampoDividido && valor !== "Recebido" && planoAtual?.[outroCampoDividido] === "Recebido" && !!planoAtual?.dataRecebimento;
    const patchRecebimento =
      marcarRecebimento || marcarRecebimentoDividido
        ? { dataRecebimento: hojeISO() }
        : desmarcarRecebimento || desmarcarRecebimentoDividido
          ? { dataRecebimento: "" }
          : {};

    setPlanos((prev) => prev.map((pl) => (pl.id === planoId ? { ...pl, [campo]: valor, ...patchRecebimento } : pl)));
    const coluna = CAMPO_PARA_COLUNA[campo];
    if (!coluna) return;
    const CAMPOS_NUMERICOS = ["quantidade", "qtEntregue", "valorReceber", "valorFabiana", "valorEntrada", "valorRestante", "valorLiquidoRecebido"];
    const CAMPOS_DATA = ["dataVenda", "dataCobranca", "dataRecebimento"];
    const valorFinal = CAMPOS_NUMERICOS.includes(campo)
      ? valor === ""
        ? null
        : Number(valor)
      : CAMPOS_DATA.includes(campo)
        ? valor === ""
          ? null
          : valor
        : valor;
    await comIndicador(async () => {
      const update = { [coluna]: valorFinal };
      if (marcarRecebimento || marcarRecebimentoDividido) update.data_recebimento = patchRecebimento.dataRecebimento;
      if (desmarcarRecebimento || desmarcarRecebimentoDividido) update.data_recebimento = null;
      const { error } = await supabase.from("planos_assinatura").update(update).eq("id", planoId);
      if (error) setErro(error.message);
    });
  }

  async function atualizarMedida(planoId, label, valor) {
    const plano = planos.find((pl) => pl.id === planoId);
    const medidas = { ...(plano?.medidas || {}), [label]: valor };
    await atualizarCampo(planoId, "medidas", medidas);
  }

  async function atualizarDescricao(planoId, label, valor) {
    const plano = planos.find((pl) => pl.id === planoId);
    const descricao = { ...(plano?.descricao || {}), [label]: valor };
    await atualizarCampo(planoId, "descricao", descricao);
  }

  async function adicionarTecido(planoId) {
    const plano = planos.find((pl) => pl.id === planoId);
    const tecidos = [...(plano?.tecidos || []), { codigo: "", qtd: 1, numero: "", fornecedor: "", comprado: false }];
    await atualizarCampo(planoId, "tecidos", tecidos);
  }

  async function atualizarTecido(planoId, index, campo, valor) {
    const plano = planos.find((pl) => pl.id === planoId);
    const tecidos = (plano?.tecidos || []).map((t, i) => (i === index ? { ...t, [campo]: valor } : t));
    await atualizarCampo(planoId, "tecidos", tecidos);
  }

  async function removerPlano(planoId) {
    setPlanos((prev) => prev.filter((pl) => pl.id !== planoId));
    await comIndicador(async () => {
      const { error } = await supabase.from("planos_assinatura").delete().eq("id", planoId);
      if (error) setErro(error.message);
    });
  }

  return {
    planos,
    loading,
    erro,
    limparErro: () => setErro(null),
    saving: emAndamento > 0,
    recarregar,
    criarPlano,
    atualizarCampo,
    atualizarMedida,
    atualizarDescricao,
    adicionarTecido,
    atualizarTecido,
    removerPlano,
  };
}
