import { useCallback, useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { encontrarOuCriarCliente } from "../lib/clientes";
import { diasEntre, hojeISO } from "../lib/helpers";

export function pecaVazia() {
  return {
    cliente: "",
    origemCliente: "",
    indicadoPor: "",
    indicadoPorCpf: "",
    tipoPeca: "Traje",
    quantidade: 1,
    dataPedido: hojeISO(),
    previsaoEntrega: "",
    previsaoManual: false,
    dataLimiteEvento: "",
    dataEntrega: "",
    dataCobranca: "",
    dataProva: "",
    horaProva: "",
    status: "Aguardando Produção",
    tipoSaida: "Venda",
    formaPagamento: "",
    formaPagamentoEntrada: "",
    formaPagamentoRestante: "",
    valorVenda: "",
    valorLiquidoRecebido: "",
    statusPagamentoVenda: "Pendente",
    pagamentoDividido: false,
    valorEntrada: "",
    statusEntrada: "Pendente",
    valorRestante: "",
    statusRestante: "Pendente",
    observacoes: "",
    observacoesProducao: "",
    dataInicioProducao: "",
    dataPausaInicio: "",
    diasPausados: 0,
    pausas: [],
    retrabalho: false,
    retrabalhoObs: "",
    responsavel: "",
    responsaveisSecoes: {},
    prioridade: "Normal",
    situacao: "Aguardando",
    enviadoIcaro: false,
    tecidoChegou: false,
    statusTecido: "aguardando",
    // medidas fica agrupada por seção — { corpo: { label: valor }, calca: {...}, colete: {...} }
    medidas: {},
    caracteristicas: {},
    tecidos: [{ codigo: "", nomenclatura: "", qtd: 1, numero: "", fornecedor: "", comprado: false }],
    medidasNovas: false,
  };
}

function rowParaPeca(row) {
  return {
    id: row.id,
    clienteId: row.cliente_id,
    cliente: row.clientes?.nome || "",
    tipoPeca: row.tipo_peca,
    dataPedido: row.data_pedido,
    previsaoEntrega: row.previsao_entrega || "",
    previsaoManual: !!row.previsao_manual,
    dataLimiteEvento: row.data_limite_evento || "",
    dataEntrega: row.data_entrega || "",
    dataCobranca: row.data_cobranca || "",
    dataProva: row.data_prova || "",
    horaProva: row.hora_prova || "",
    status: row.status,
    tipoSaida: row.tipo_saida || "Venda",
    formaPagamento: row.forma_pagamento || "",
    formaPagamentoEntrada: row.forma_pagamento_entrada || "",
    formaPagamentoRestante: row.forma_pagamento_restante || "",
    valorVenda: row.valor_venda ?? "",
    valorLiquidoRecebido: row.valor_liquido_recebido ?? "",
    statusPagamentoVenda: row.status_pagamento_venda || "Pendente",
    dataRecebimento: row.data_recebimento || "",
    pagamentoDividido: !!row.pagamento_dividido,
    valorEntrada: row.valor_entrada ?? "",
    statusEntrada: row.status_entrada || "Pendente",
    valorRestante: row.valor_restante ?? "",
    statusRestante: row.status_restante || "Pendente",
    observacoes: row.observacoes || "",
    configVisual: row.config_visual || null,
    observacoesProducao: row.observacoes_producao || "",
    dataInicioProducao: row.data_inicio_producao || "",
    dataPausaInicio: row.data_pausa_inicio || "",
    diasPausados: row.dias_pausados || 0,
    pausas: (row.pedidos_alfaiataria_pausas || []).map((pa) => ({
      id: pa.id,
      motivo: pa.motivo,
      dataInicio: pa.data_inicio,
      dataFim: pa.data_fim || "",
      observacao: pa.observacao || "",
    })),
    retrabalho: !!row.retrabalho,
    retrabalhoObs: row.retrabalho_obs || "",
    responsavel: row.responsavel || "",
    responsaveisSecoes: row.responsaveis_secoes || {},
    prioridade: row.prioridade || "Normal",
    situacao: row.situacao || "Aguardando",
    ordemProducao: row.ordem_producao ?? null,
    enviadoIcaro: row.enviado_icaro === undefined ? true : !!row.enviado_icaro,
    tecidoChegou: !!row.tecido_chegou,
    statusTecido: row.status_tecido || "aguardando",
    medidas: row.medidas || {},
    caracteristicas: row.caracteristicas || {},
    tecidos: (row.tecidos || [])
      .slice()
      .sort((a, b) => a.ordem - b.ordem)
      .map((t) => ({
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
      })),
    medidasNovas: !!row.medidas_novas,
  };
}

const SELECT = "*, clientes(nome), tecidos(*), pedidos_alfaiataria_pausas(*)";

const CAMPO_PARA_COLUNA = {
  tipoPeca: "tipo_peca",
  dataPedido: "data_pedido",
  previsaoEntrega: "previsao_entrega",
  previsaoManual: "previsao_manual",
  dataLimiteEvento: "data_limite_evento",
  dataEntrega: "data_entrega",
  dataCobranca: "data_cobranca",
  dataProva: "data_prova",
  horaProva: "hora_prova",
  retrabalho: "retrabalho",
  retrabalhoObs: "retrabalho_obs",
  status: "status",
  tipoSaida: "tipo_saida",
  formaPagamento: "forma_pagamento",
  formaPagamentoEntrada: "forma_pagamento_entrada",
  formaPagamentoRestante: "forma_pagamento_restante",
  valorVenda: "valor_venda",
  valorLiquidoRecebido: "valor_liquido_recebido",
  statusPagamentoVenda: "status_pagamento_venda",
  dataRecebimento: "data_recebimento",
  pagamentoDividido: "pagamento_dividido",
  valorEntrada: "valor_entrada",
  statusEntrada: "status_entrada",
  valorRestante: "valor_restante",
  statusRestante: "status_restante",
  observacoes: "observacoes",
  configVisual: "config_visual",
  enviadoIcaro: "enviado_icaro",
  tecidoChegou: "tecido_chegou",
  statusTecido: "status_tecido",
  medidas: "medidas",
  caracteristicas: "caracteristicas",
  medidasNovas: "medidas_novas",
  observacoesProducao: "observacoes_producao",
  dataInicioProducao: "data_inicio_producao",
  dataPausaInicio: "data_pausa_inicio",
  diasPausados: "dias_pausados",
  responsavel: "responsavel",
  responsaveisSecoes: "responsaveis_secoes",
  prioridade: "prioridade",
  situacao: "situacao",
  ordemProducao: "ordem_producao",
};

export function usePedidosAlfaiataria() {
  const [pecas, setPecas] = useState([]);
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
    const { data, error } = await supabase.from("pedidos_alfaiataria").select(SELECT).order("data_pedido", { ascending: false });
    if (error) {
      setErro(error.message);
    } else {
      setErro(null);
      setPecas(data.map(rowParaPeca));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    recarregar();
  }, [recarregar]);

  // quantidade > 1 cria N peças idênticas (mesmo tipo/cliente/medidas/valor
  // cada), uma por linha no banco — pedido do Tales (26/12/2026): até aqui
  // "2 blazer" virava 1 registro só, então só aparecia 1 peça na fila de
  // produção (em vez de 2) e só contava 1 na entrega do mês (distorcendo a
  // contagem que alimenta a avaliação de premiação).
  async function criarPeca(p) {
    return comIndicador(async () => {
      const clienteId = await encontrarOuCriarCliente(p.cliente, { origem: p.origemCliente, indicadoPor: p.indicadoPor, indicadoPorCpf: p.indicadoPorCpf });
      const quantidade = Math.max(1, parseInt(p.quantidade, 10) || 1);
      const idsNovos = [];

      for (let i = 0; i < quantidade; i++) {
        const { data: pecaRow, error } = await supabase
          .from("pedidos_alfaiataria")
          .insert({
            cliente_id: clienteId,
            tipo_peca: p.tipoPeca,
            data_pedido: p.dataPedido,
            previsao_entrega: p.previsaoEntrega || null,
            data_limite_evento: p.dataLimiteEvento || null,
            data_cobranca: p.dataCobranca || null,
            status: p.status,
            tipo_saida: p.tipoSaida || "Venda",
            forma_pagamento: p.formaPagamento || null,
            forma_pagamento_entrada: p.formaPagamentoEntrada || null,
            forma_pagamento_restante: p.formaPagamentoRestante || null,
            valor_venda: p.valorVenda === "" ? null : Number(p.valorVenda),
            valor_liquido_recebido: p.valorLiquidoRecebido === "" || p.valorLiquidoRecebido == null ? null : Number(p.valorLiquidoRecebido),
            status_pagamento_venda: p.statusPagamentoVenda || null,
            pagamento_dividido: !!p.pagamentoDividido,
            valor_entrada: p.valorEntrada === "" ? null : Number(p.valorEntrada),
            status_entrada: p.statusEntrada || null,
            valor_restante: p.valorRestante === "" ? null : Number(p.valorRestante),
            status_restante: p.statusRestante || null,
            medidas: p.medidas,
            caracteristicas: p.caracteristicas,
            observacoes: p.observacoes || null,
            enviado_icaro: false,
            medidas_novas: !!p.medidasNovas,
            tecido_chegou: false,
            status_tecido: "aguardando",
          })
          .select("id")
          .single();
        if (error) throw error;
        idsNovos.push(pecaRow.id);

        const tecidosParaInserir = (p.tecidos || [])
          .filter((t) => t.codigo || t.fornecedor || t.numero || t.nomenclatura || t.metragem || t.valorMetro)
          .map((t, i2) => ({
            pedido_alfaiataria_id: pecaRow.id,
            codigo: t.codigo || null,
            nomenclatura: t.nomenclatura || null,
            qtd: Number(t.qtd) || 1,
            numero: t.numero || null,
            fornecedor: t.fornecedor || null,
            metragem: t.metragem || null,
            valor_metro: t.valorMetro === "" || t.valorMetro == null ? null : Number(t.valorMetro),
            comprado: !!t.comprado,
            ordem: i2,
          }));
        if (tecidosParaInserir.length) {
          const { error: errTec } = await supabase.from("tecidos").insert(tecidosParaInserir);
          if (errTec) throw errTec;
        }
      }

      await recarregar();
      return { id: idsNovos[0], ids: idsNovos, clienteId };
    });
  }

  // Duplica uma peça já lançada — pra corrigir pedidos antigos que
  // entraram como 1 registro só quando eram 2+ unidades (ex.: "2 blazer"
  // virou 1 linha antes do campo Quantidade existir). Mantém cliente,
  // tipo, data do pedido, medidas/características e os valores de venda,
  // mas volta a cópia pro início da fila de produção (sem data de
  // início/entrega, sem retrabalho) e SEM tecido — o consumo de tecido da
  // peça original pode já valer pras duas juntas, então duplicar o
  // tecido arriscaria contar metragem/baixa de estoque em dobro; melhor
  // o Tales lançar o tecido da cópia manualmente.
  async function duplicarPeca(pecaId) {
    return comIndicador(async () => {
      const original = pecas.find((p) => p.id === pecaId);
      if (!original) throw new Error("Peça não encontrada.");
      const { data: pecaRow, error } = await supabase
        .from("pedidos_alfaiataria")
        .insert({
          cliente_id: original.clienteId,
          tipo_peca: original.tipoPeca,
          data_pedido: original.dataPedido,
          previsao_entrega: null,
          data_limite_evento: original.dataLimiteEvento || null,
          data_cobranca: null,
          status: "Aguardando Produção",
          tipo_saida: original.tipoSaida || "Venda",
          forma_pagamento: original.formaPagamento || null,
          forma_pagamento_entrada: original.formaPagamentoEntrada || null,
          forma_pagamento_restante: original.formaPagamentoRestante || null,
          valor_venda: original.valorVenda === "" || original.valorVenda == null ? null : Number(original.valorVenda),
          valor_liquido_recebido: null,
          status_pagamento_venda: original.statusPagamentoVenda || null,
          pagamento_dividido: !!original.pagamentoDividido,
          valor_entrada: original.valorEntrada === "" || original.valorEntrada == null ? null : Number(original.valorEntrada),
          status_entrada: original.statusEntrada || null,
          valor_restante: original.valorRestante === "" || original.valorRestante == null ? null : Number(original.valorRestante),
          status_restante: original.statusRestante || null,
          medidas: original.medidas,
          caracteristicas: original.caracteristicas,
          observacoes: original.observacoes ? `${original.observacoes} (cópia — peça duplicada)` : "Peça duplicada",
          responsavel: original.responsavel || null,
          prioridade: original.prioridade || "Normal",
          enviado_icaro: false,
          medidas_novas: !!original.medidasNovas,
          tecido_chegou: false,
          status_tecido: "aguardando",
        })
        .select("id")
        .single();
      if (error) throw error;
      await recarregar();
      return { id: pecaRow.id };
    });
  }

  async function atualizarCampo(pecaId, campo, valor) {
    const pecaAtual = pecas.find((p) => p.id === pecaId);
    const marcarEntrega = campo === "status" && valor === "Entregue" && pecaAtual && !pecaAtual.dataEntrega;
    // Marcar (ou corrigir) a data de início já deixa a situação como "Em
    // Produção" — senão a peça fica com início lançado mas ainda
    // aparecendo como "Aguardando", o que não faz sentido.
    const marcarEmProducao = campo === "dataInicioProducao" && valor && pecaAtual && pecaAtual.situacao === "Aguardando";
    // Mesmo carimbo de "quando entrou" que já existe pro pagamento da
    // Fabiana e pra despesa paga — aqui do lado da venda pro cliente.
    const marcarRecebimento = campo === "statusPagamentoVenda" && valor === "Recebido" && pecaAtual?.statusPagamentoVenda !== "Recebido";
    const desmarcarRecebimento = campo === "statusPagamentoVenda" && valor !== "Recebido" && pecaAtual?.statusPagamentoVenda === "Recebido";
    // Mesmo problema do lado da camisaria: pagamento dividido (entrada +
    // restante) nunca carimbava dataRecebimento, então um "marcar
    // recebido" acidental sumia da lista de Contas a Receber sem deixar
    // rastro de quando aconteceu. Carimba quando a segunda metade
    // confirma e a outra já estava recebida.
    const outroCampoDividido = campo === "statusEntrada" ? "statusRestante" : campo === "statusRestante" ? "statusEntrada" : null;
    const marcarRecebimentoDividido =
      outroCampoDividido && valor === "Recebido" && pecaAtual?.[outroCampoDividido] === "Recebido" && !pecaAtual?.dataRecebimento;
    const desmarcarRecebimentoDividido =
      outroCampoDividido && valor !== "Recebido" && pecaAtual?.[outroCampoDividido] === "Recebido" && !!pecaAtual?.dataRecebimento;
    // Editar a previsão de entrega diretamente é um ato deliberado — a
    // partir daqui ela vira "manual" (trava, não acompanha mais a fila/
    // equipe sozinha). Limpar o campo devolve pro automático.
    const patch = {
      [campo]: valor,
      ...(marcarEntrega ? { dataEntrega: hojeISO() } : {}),
      ...(marcarEmProducao ? { situacao: "Em Produção" } : {}),
      ...(campo === "previsaoEntrega" ? { previsaoManual: !!valor } : {}),
      ...(marcarRecebimento ? { dataRecebimento: hojeISO() } : desmarcarRecebimento ? { dataRecebimento: "" } : {}),
      ...(marcarRecebimentoDividido ? { dataRecebimento: hojeISO() } : desmarcarRecebimentoDividido ? { dataRecebimento: "" } : {}),
    };

    setPecas((prev) => prev.map((p) => (p.id === pecaId ? { ...p, ...patch } : p)));
    const coluna = CAMPO_PARA_COLUNA[campo];
    if (!coluna) return;
    const CAMPOS_NUMERICOS = ["valorVenda", "valorLiquidoRecebido", "valorEntrada", "valorRestante"];
    // Colunas de data no Postgres não aceitam string vazia (só data
    // válida ou nulo) — um input de data pode disparar onChange com ""
    // no meio da digitação, antes de completar a data, então isso
    // precisa virar null igual já fazíamos pros campos numéricos.
    const CAMPOS_DATA = ["dataPedido", "previsaoEntrega", "dataLimiteEvento", "dataEntrega", "dataInicioProducao", "dataPausaInicio", "dataCobranca", "dataProva"];
    const valorFinal = CAMPOS_NUMERICOS.includes(campo)
      ? (valor === "" ? null : Number(valor))
      : CAMPOS_DATA.includes(campo)
        ? (valor === "" ? null : valor)
        : valor;
    await comIndicador(async () => {
      const update = { [coluna]: valorFinal };
      if (campo === "previsaoEntrega") update.previsao_manual = !!valor;
      if (marcarEntrega) update.data_entrega = patch.dataEntrega;
      if (marcarRecebimento) update.data_recebimento = patch.dataRecebimento;
      if (desmarcarRecebimento) update.data_recebimento = null;
      if (marcarRecebimentoDividido) update.data_recebimento = patch.dataRecebimento;
      if (desmarcarRecebimentoDividido) update.data_recebimento = null;
      if (marcarEmProducao) update.situacao = "Em Produção";
      const { error } = await supabase.from("pedidos_alfaiataria").update(update).eq("id", pecaId);
      if (error) setErro(error.message);
    });
  }

  // Pausa/retoma a produção — pra quando o cliente viaja ou some por um
  // tempo, ou fica esperando pra vir fazer uma prova, e a peça fica
  // parada sem culpa do Ícaro. Os dias pausados não contam no tempo de
  // produção real (diasProducaoReal, em helpers.js) — isso já valia
  // antes e continua valendo igual, motivo-agnóstico. O registro em
  // pedidos_alfaiataria_pausas é um log paralelo só pra categorizar por
  // motivo (cliente_prova vs outro) e poder reportar o gargalo do
  // cliente separado — não substitui a conta acima.
  async function pausarPeca(pecaId, motivo = "outro", observacao = "") {
    const dataInicio = hojeISO();
    const patch = { situacao: "Pausado", dataPausaInicio: dataInicio };
    setPecas((prev) =>
      prev.map((p) =>
        p.id === pecaId
          ? { ...p, ...patch, pausas: [...(p.pausas || []), { id: null, motivo, dataInicio, dataFim: "", observacao }] }
          : p
      )
    );
    await comIndicador(async () => {
      const { error } = await supabase.from("pedidos_alfaiataria").update({ situacao: "Pausado", data_pausa_inicio: dataInicio }).eq("id", pecaId);
      if (error) setErro(error.message);
      const { data: pausaRow, error: errPausa } = await supabase
        .from("pedidos_alfaiataria_pausas")
        .insert({ peca_id: pecaId, motivo, data_inicio: dataInicio, observacao: observacao || null })
        .select("id")
        .single();
      if (errPausa) setErro(errPausa.message);
      else setPecas((prev) => prev.map((p) => (p.id === pecaId ? { ...p, pausas: p.pausas.map((pa) => (pa.id === null && !pa.dataFim ? { ...pa, id: pausaRow.id } : pa)) } : p)));
    });
  }

  async function retomarPeca(pecaId) {
    const pecaAtual = pecas.find((p) => p.id === pecaId);
    if (!pecaAtual) return;
    const dias = pecaAtual.dataPausaInicio ? diasEntre(pecaAtual.dataPausaInicio, hojeISO()) || 0 : 0;
    const diasPausados = (pecaAtual.diasPausados || 0) + dias;
    const dataFim = hojeISO();
    const pausaAberta = (pecaAtual.pausas || []).find((pa) => !pa.dataFim);
    const patch = { situacao: "Em Produção", dataPausaInicio: "", diasPausados };
    setPecas((prev) =>
      prev.map((p) =>
        p.id === pecaId
          ? { ...p, ...patch, pausas: (p.pausas || []).map((pa) => (pa === pausaAberta ? { ...pa, dataFim } : pa)) }
          : p
      )
    );
    await comIndicador(async () => {
      const { error } = await supabase
        .from("pedidos_alfaiataria")
        .update({ situacao: "Em Produção", data_pausa_inicio: null, dias_pausados: diasPausados })
        .eq("id", pecaId);
      if (error) setErro(error.message);
      if (pausaAberta?.id) {
        const { error: errPausa } = await supabase.from("pedidos_alfaiataria_pausas").update({ data_fim: dataFim }).eq("id", pausaAberta.id);
        if (errPausa) setErro(errPausa.message);
      }
    });
  }

  // Desfaz o início de produção — pra quando foi clicado por engano.
  // Zera início, pausa e dias pausados e volta a peça pra "Aguardando".
  async function desfazerInicioPeca(pecaId) {
    const patch = { dataInicioProducao: "", dataPausaInicio: "", diasPausados: 0, situacao: "Aguardando" };
    setPecas((prev) => prev.map((p) => (p.id === pecaId ? { ...p, ...patch } : p)));
    await comIndicador(async () => {
      const { error } = await supabase
        .from("pedidos_alfaiataria")
        .update({ data_inicio_producao: null, data_pausa_inicio: null, dias_pausados: 0, situacao: "Aguardando" })
        .eq("id", pecaId);
      if (error) setErro(error.message);
    });
  }

  async function removerPeca(pecaId) {
    setPecas((prev) => prev.filter((p) => p.id !== pecaId));
    await comIndicador(async () => {
      const { error } = await supabase.from("pedidos_alfaiataria").delete().eq("id", pecaId);
      if (error) setErro(error.message);
    });
  }

  // Ordem manual da fila de produção — recebe os ids na ordem final
  // desejada (depois de mover uma peça pra cima/baixo) e regrava a
  // posição (0, 1, 2...) de todas de uma vez, pra não deixar buraco/
  // conflito de número. Fica salvo no banco — vale igual pra quem olha
  // como dono e pro login do Ícaro, independente de qualquer ordenação
  // por coluna que cada um clicar na hora.
  async function reordenarProducao(idsEmOrdem) {
    const ordemPorId = new Map(idsEmOrdem.map((id, i) => [id, i]));
    setPecas((prev) => prev.map((p) => (ordemPorId.has(p.id) ? { ...p, ordemProducao: ordemPorId.get(p.id) } : p)));
    await comIndicador(async () => {
      const resultados = await Promise.all(
        idsEmOrdem.map((id, i) => supabase.from("pedidos_alfaiataria").update({ ordem_producao: i }).eq("id", id))
      );
      const erro = resultados.find((r) => r.error);
      if (erro) setErro(erro.error.message);
    });
  }

  async function adicionarTecido(pecaId) {
    const peca = pecas.find((p) => p.id === pecaId);
    const ordem = peca ? peca.tecidos.length : 0;
    return comIndicador(async () => {
      const { data, error } = await supabase
        .from("tecidos")
        .insert({ pedido_alfaiataria_id: pecaId, qtd: 1, comprado: false, ordem })
        .select()
        .single();
      if (error) {
        setErro(error.message);
        return null;
      }
      setPecas((prev) =>
        prev.map((p) =>
          p.id === pecaId
            ? { ...p, tecidos: [...p.tecidos, { id: data.id, codigo: "", nomenclatura: "", qtd: 1, numero: "", fornecedor: "", comprado: false }] }
            : p
        )
      );
      return data.id;
    });
  }

  async function atualizarTecido(pecaId, tecidoId, campo, valor) {
    setPecas((prev) =>
      prev.map((p) =>
        p.id === pecaId ? { ...p, tecidos: p.tecidos.map((t) => (t.id === tecidoId ? { ...t, [campo]: valor } : t)) } : p
      )
    );
    // valorMetro/compradoEm têm nome de coluna diferente do campo em JS —
    // string vazia em valorMetro (numeric) também dá erro, tem que virar null.
    const coluna = campo === "valorMetro" ? "valor_metro" : campo === "compradoEm" ? "comprado_em" : campo;
    const valorFinal = campo === "qtd" ? Number(valor) || 1 : campo === "valorMetro" ? (valor === "" ? null : Number(valor)) : valor;
    await comIndicador(async () => {
      const { error } = await supabase.from("tecidos").update({ [coluna]: valorFinal }).eq("id", tecidoId);
      if (error) setErro(error.message);
    });
  }

  return {
    pecas,
    loading,
    erro,
    limparErro: () => setErro(null),
    saving: emAndamento > 0,
    recarregar,
    criarPeca,
    duplicarPeca,
    atualizarCampo,
    pausarPeca,
    retomarPeca,
    desfazerInicioPeca,
    removerPeca,
    reordenarProducao,
    adicionarTecido,
    atualizarTecido,
  };
}
