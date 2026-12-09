import { useCallback, useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

// Consulta separada da do dono — só as colunas que a costureira pode
// ver. Sem valor_receber, status_pagamento_receber, valor_entrada,
// valor_restante, forma_pagamento, vendedor, valor_pago_fabiana nem
// nada de dinheiro: mesmo que o RLS já restrinja o resto (ela só
// enxerga os próprios pedidos liberados), essa tela nem pede esses
// campos, então eles nunca chegam a trafegar até o navegador dela.
const SELECT_COSTUREIRA =
  "id, cliente_id, vendedor, data_pedido, previsao_entrega, quantidade, qt_entregue, status, recompra, medidas_novas, medidas, observacoes, observacoes_costureira, status_tecido, sem_venda_tipo, clientes(nome), tecidos(codigo, qtd, numero, pesponto, colarinho, colarinho_obs, punho, monograma, manga, vista)";

function rowParaPedidoCostureira(row) {
  return {
    id: row.id,
    clienteId: row.cliente_id,
    cliente: row.clientes?.nome || "",
    vendedor: row.vendedor || "",
    dataPedido: row.data_pedido,
    previsaoEntrega: row.previsao_entrega || "",
    quantidade: row.quantidade,
    qtEntregue: row.qt_entregue,
    status: row.status,
    recompra: !!row.recompra,
    medidasNovas: !!row.medidas_novas,
    medidas: row.medidas || {},
    observacoes: row.observacoes || "",
    observacoesCostureira: row.observacoes_costureira || "",
    semVendaTipo: row.sem_venda_tipo || "",
    statusTecido: row.status_tecido || "aguardando",
    tecidos: (row.tecidos || []).map((t) => ({
      codigo: t.codigo || "",
      qtd: t.qtd ?? 1,
      numero: t.numero || "",
      pesponto: t.pesponto || "",
      colarinho: t.colarinho || "",
      colarinhoObs: t.colarinho_obs || "",
      punho: t.punho || "",
      monograma: t.monograma || "",
      manga: t.manga || "",
      vista: t.vista || "",
    })),
  };
}

export function usePedidosCostureira() {
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);

  // Erro aqui não pode ficar em silêncio — mesma lição do Ícaro: melhor
  // mostrar o erro de verdade (ex.: migração do banco ainda não rodada)
  // do que uma tela vazia sem explicação.
  const recarregar = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from("pedidos").select(SELECT_COSTUREIRA).order("data_pedido", { ascending: true });
    if (error) {
      setErro(error.message);
    } else {
      setErro(null);
      setPedidos((data || []).map(rowParaPedidoCostureira));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    recarregar();
  }, [recarregar]);

  // Carimba quando ela mexe na etapa — é o que avisa o Tales (ver
  // Pedidos.jsx, badge "Fabi atualizou há...") que precisa ir conferir
  // e, se for o caso, lançar manualmente a despesa certa em Contas a
  // Pagar (pedido com várias camisas às vezes produz aos poucos).
  async function atualizarStatus(id, status) {
    const agora = new Date().toISOString();
    setPedidos((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
    await supabase.from("pedidos").update({ status, status_atualizado_costureira_em: agora }).eq("id", id);
  }

  // Ela confere o tecido na própria mesa de trabalho, faz sentido ser
  // quem marca se já chegou completo, parcial ou se ainda está esperando.
  async function atualizarStatusTecido(id, statusTecido) {
    setPedidos((prev) => prev.map((p) => (p.id === id ? { ...p, statusTecido } : p)));
    await supabase.from("pedidos").update({ status_tecido: statusTecido }).eq("id", id);
  }

  async function atualizarObservacao(id, texto) {
    setPedidos((prev) => prev.map((p) => (p.id === id ? { ...p, observacoesCostureira: texto } : p)));
    await supabase.from("pedidos").update({ observacoes_costureira: texto }).eq("id", id);
  }

  // Corrigir/completar uma medida direto na tela — precisou de um ajuste
  // que só percebeu na hora, sem precisar pedir pro Tales mexer.
  async function atualizarMedida(id, label, valor) {
    const pedidoAtual = pedidos.find((p) => p.id === id);
    const medidas = { ...(pedidoAtual?.medidas || {}), [label]: valor };
    setPedidos((prev) => prev.map((p) => (p.id === id ? { ...p, medidas } : p)));
    await supabase.from("pedidos").update({ medidas }).eq("id", id);
  }

  return {
    pedidos,
    loading,
    erro,
    recarregar,
    atualizarStatus,
    atualizarStatusTecido,
    atualizarObservacao,
    atualizarMedida,
  };
}
