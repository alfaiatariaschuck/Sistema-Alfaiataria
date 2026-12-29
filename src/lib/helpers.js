import {
  COMPOSICAO_AVIAMENTOS,
  DIAS_ALERTA_EVENTO,
  DIAS_REFERENCIA_TIPO_PECA,
  ETAPAS_ACOMPANHAMENTO_ALFAIATARIA,
  ETAPAS_ACOMPANHAMENTO_CAMISARIA,
  HORAS_PRODUTIVAS_POR_DIA_PADRAO,
  HORAS_REFERENCIA_TIPO_PECA,
  MEDIDA_REGRAS,
} from "./constants";

// Status de pedido de camisaria que já foi entregue mas não gerou
// receita (doação ou uso pessoal do dono) — centralizado aqui porque
// muitas telas/relatórios excluem esses pedidos do faturamento/
// quantidade vendida, e não podem divergir sobre o que conta como
// "sem venda". "Doação" sozinho é o valor legado (pedidos antigos);
// os outros dois são as opções atuais, selecionáveis no status.
export function statusPedidoSemVenda(status) {
  return status === "Doação" || status === "Entregue Doação" || status === "Entregue Uso Pessoal";
}

// Quantas camisas o Tales já VENDEU e atribuiu pra uma costureira num mês
// — soma a quantidade de todo pedido com data de venda (dataPedido)
// naquele mês, exceto doação/uso pessoal (não é venda de verdade). Não é
// o que ela já produziu/entregou — é o que entrou pra fila dela, que é o
// que gera backlog se passar da capacidade (pedido do Tales, 29/12/2026:
// "não é camisas produzidas por ela, e sim camisas vendidas por mim").
export function comprometidoCostureiraNoMes(pedidos, costureira, mes) {
  return (pedidos || [])
    .filter((p) => (p.costureira || "Fabiana") === costureira && !statusPedidoSemVenda(p.status) && (p.dataPedido || "").slice(0, 7) === mes)
    .reduce((s, p) => s + (parseFloat(p.quantidade) || 0), 0);
}

// Quanto ainda falta entregar pra uma costureira, somando TODO pedido
// aberto dela (não só o mês atual) — mesma conta que o próprio painel
// dela (ShellCostureira) já faz pra ela mesma, só que aqui é por
// costureira específica, pro controle do Tales.
export function saldoPendenteCostureira(pedidos, costureira) {
  return (pedidos || [])
    .filter((p) => (p.costureira || "Fabiana") === costureira && !statusPedidoSemVenda(p.status))
    .reduce((s, p) => s + Math.max(0, (parseFloat(p.quantidade) || 0) - (parseFloat(p.qtEntregue) || 0)), 0);
}

// Prazo médio pra zerar a fila dela no ritmo da meta mensal (capacidade
// ÷ 30 dias) — pedido do Tales (29/12/2026): "quanto tem pendente pra
// entregar, e isso vai me gerar um prazo médio pra entrega de tudo".
// Não é o tempo médio histórico de 1 peça (isso já existe em
// temposMediosProducao) — é a fila inteira dividida pela capacidade dela,
// pra saber até quando o que já está pendente demora pra sair.
export function prazoMedioEntregaCostureira(pedidos, costureira, meta) {
  if (!(meta > 0)) return null;
  const saldo = saldoPendenteCostureira(pedidos, costureira);
  const capacidadeDiaria = meta / 30;
  const dias = capacidadeDiaria > 0 ? Math.ceil(saldo / capacidadeDiaria) : null;
  return { saldo, dias };
}

// 🟢 até 80% da meta, 🟡 80–100%, 🔴 acima de 100% — mesma lógica de cor
// usada na rotina semanal de caixa, reaproveitada aqui pro aviso de
// capacidade por costureira.
export function nivelMetaProducao(comprometido, meta) {
  if (!(meta > 0)) return "sem-meta";
  const percentual = (comprometido / meta) * 100;
  if (percentual > 100) return "estourado";
  if (percentual >= 80) return "atencao";
  return "tranquilo";
}

// Rótulo "Doação"/"Uso Pessoal" pra mostrar sempre, mesmo durante a
// produção — não só quando o pedido já chegou no status terminal. O
// campo semVendaTipo é marcado na hora (sem travar o status na etapa
// "Entregue"), pra esse tipo de pedido seguir o mesmo fluxo normal de
// produção (Pedidos Fabi, ficha, etc.) até o dono realmente entregar.
// Pedido antigo (de antes desse campo existir, já com o status terminal
// direto) continua rotulado também, só pelo status.
export function tipoSemVendaDoPedido(p) {
  if (p.semVendaTipo) return p.semVendaTipo;
  if (p.status === "Entregue Doação" || p.status === "Doação") return "Doação";
  if (p.status === "Entregue Uso Pessoal") return "Uso Pessoal";
  return "";
}

// Faturamento de Plano de Assinatura "realizado" num mês — por
// COMPETÊNCIA (campoData = "dataVenda", o padrão) ou por CAIXA
// (campoData = "dataRecebimento", pro livro-caixa) — decisão do Tales
// (26/12/2026): o valor cheio entra no mês da venda/recebimento, nunca
// repartido pelos meses de entrega. Não conta como "camisa vendida" em
// nenhum lugar — só as unidades que forem de fato emitidas mês a mês
// (ver emitirPedidoDoPlano em Shell.jsx) contam na quantidade, uma de
// cada vez, pra não distorcer a meta/ticket médio de camisa.
export function receitaPlanosDoMes(planos, chaveMes, campoData = "dataVenda") {
  return (planos || [])
    .filter((pl) => pl[campoData] && pl[campoData].slice(0, 7) === chaveMes)
    .reduce((s, pl) => s + (parseFloat(pl.valorReceber) || 0), 0);
}

// Pedido "fechado" pra fins de fila ativa: saiu da produção de vez,
// seja porque foi vendido e entregue, seja porque foi doado/uso
// pessoal (que também já foi entregue, só não virou venda).
export function pedidoFechado(status) {
  return status === "Entregue" || statusPedidoSemVenda(status);
}

export function finalDaMedida(label, mp) {
  const r = MEDIDA_REGRAS[label];
  const n = parseFloat(mp);
  if (!r || isNaN(n)) return null;
  let v = n + (r.ajuste || 0);
  if (r.divisor) v = v / r.divisor;
  v = v + (r.extra || 0);
  return Math.round(v * 100) / 100;
}

export function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function hojeISO() {
  return new Date().toISOString().slice(0, 10);
}

export function fmtData(iso) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function diasAte(iso) {
  if (!iso) return null;
  const alvo = new Date(iso + "T00:00:00");
  const hoje = new Date(hojeISO() + "T00:00:00");
  return Math.round((alvo - hoje) / 86400000);
}

// Risco em relação à data limite de um evento do cliente (casamento,
// formatura etc.) — separado da previsão de entrega normal, porque é
// um compromisso rígido do cliente, não uma estimativa de produção.
// "atrasado": a previsão atual (ou a falta dela) já aponta pra depois
// do evento, ou o evento já passou sem entrega — precisa de atenção
// AGORA. "risco": o evento está chegando perto (dentro de
// DIAS_ALERTA_EVENTO), mesmo que a previsão hoje pareça tranquila —
// produção sob medida sempre pode atrasar.
export function statusEvento(peca) {
  if (!peca.dataLimiteEvento || peca.status === "Entregue") return null;
  const diasParaEvento = diasAte(peca.dataLimiteEvento);
  if (diasParaEvento === null) return null;
  if (diasParaEvento < 0) return "atrasado";
  if (peca.previsaoEfetiva && peca.previsaoEfetiva > peca.dataLimiteEvento) return "atrasado";
  if (diasParaEvento <= DIAS_ALERTA_EVENTO) return "risco";
  return null;
}

// Previsão "de verdade" pra mostrar/comparar: se o Tales digitou uma
// data de propósito (previsaoManual), essa data manda — senão a
// estimativa viva sempre ganha, mesmo que exista um valor antigo salvo
// em previsaoEntrega (ex: uma sugestão automática de quando o pedido
// foi criado). Isso garante que mudar a equipe/fila atualiza a
// previsão sozinho, sem precisar reabrir cada pedido e clicar em nada.
export function previsaoEfetivaDe(peca, estimativa) {
  if (peca.previsaoManual && peca.previsaoEntrega) return peca.previsaoEntrega;
  return estimativa || peca.previsaoEntrega || null;
}

export function diasEntre(isoInicio, isoFim) {
  if (!isoInicio || !isoFim) return null;
  const a = new Date(isoInicio + "T00:00:00");
  const b = new Date(isoFim + "T00:00:00");
  return Math.round((b - a) / 86400000);
}

export function mesesDesde(iso) {
  if (!iso) return null;
  const alvo = new Date(iso + "T00:00:00");
  const hoje = new Date(hojeISO() + "T00:00:00");
  return (hoje.getFullYear() - alvo.getFullYear()) * 12 + (hoje.getMonth() - alvo.getMonth());
}

export function brl(v) {
  return (v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Junta camisas + peças de alfaiataria + histórico da planilha antiga
// de um cliente (já agrupado por Shell.jsx) pra saber total comprado,
// se já recomprou, e há quanto tempo não compra — usado em Clientes.jsx
// (campanha de reativação) e no Agente Resumo do Dia (mesmo critério,
// não duplicado, pra "sumido" nunca divergir entre as duas telas).
export function enriquecerCliente(c, limiteMeses) {
  const pecas = c.pecas || [];
  const historico = c.historico || [];
  const totalCamisas = (c.pedidos || []).reduce((s, p) => s + (parseFloat(p.quantidade) || 0), 0);
  const totalHistorico = historico.reduce((s, h) => s + (parseFloat(h.quantidade) || 0), 0);
  const totalComprado = totalCamisas + pecas.length + totalHistorico;
  const todosItens = [
    ...(c.pedidos || []).map((p) => ({ tipo: "camisa", item: p, data: p.dataPedido })),
    ...pecas.map((p) => ({ tipo: "peca", item: p, data: p.dataPedido })),
  ].sort((a, b) => (b.data || "").localeCompare(a.data || ""));
  const maisRecente = todosItens[0];
  const anoPedidos = maisRecente?.data ? maisRecente.data.slice(0, 4) : null;
  const anoHistorico = historico.length ? String(Math.max(...historico.map((h) => h.ano))) : null;
  const anoUltimaCompra = [anoPedidos, anoHistorico].filter(Boolean).sort().reverse()[0] || null;
  const recompra = (c.pedidos || []).length + pecas.length + historico.length > 1 || historico.some((h) => h.recompra);
  // Pra saber se um cliente "sumiu" mesmo quando a última compra dele só
  // existe na planilha antiga (sem data exata) — usa 31/dez do ano como
  // referência aproximada.
  const dataReferencia = maisRecente?.data || (anoHistorico ? `${anoHistorico}-12-31` : null);
  const mesesSemComprar = dataReferencia ? mesesDesde(dataReferencia) : null;
  const sumido = mesesSemComprar !== null && mesesSemComprar >= limiteMeses;
  const anosComCompra = new Set([...todosItens.map((i) => (i.data ? i.data.slice(0, 4) : null)).filter(Boolean), ...historico.map((h) => String(h.ano))]);
  return { ...c, historico, totalHistorico, totalComprado, anoUltimaCompra, anosComCompra, recompra, todosItens, maisRecente, mesesSemComprar, sumido };
}

// Extrai o número da metragem em texto livre (ex: "3,5m" -> 3.5) — usado
// pra multiplicar pelo valor/metro em Compras e no custo de tecido do mês.
export function metragemParaNumero(str) {
  const match = (str || "").replace(",", ".").match(/[\d.]+/);
  return match ? parseFloat(match[0]) : null;
}

// Custo de tecido de um pedido/peça — soma metragem × valor/metro de
// cada item de tecido lançado (pelo valor cadastrado em Compras). Só
// entra quando os dois campos estão preenchidos. Usado em Custos do
// Ateliê, Custos da Camisaria, Resultado do Mês e Consolidado — todos
// calculavam isso do mesmo jeito, então ficou centralizado aqui.
export function custoTecidoDe(tecidos) {
  return (tecidos || []).reduce((s, t) => {
    const metros = metragemParaNumero(t.metragem);
    const valorMetro = parseFloat(t.valorMetro);
    if (metros === null || !valorMetro) return s;
    return s + metros * valorMetro;
  }, 0);
}

// Custo de aviamentos de uma peça de alfaiataria — soma as peças-base
// que compõem o tipo vendido (ex: Traje = Paletó+Calça+Colete), pelo
// mapeamento em COMPOSICAO_AVIAMENTOS. "Outro" não tem composição
// conhecida e o custo fica 0.
export function custoAviamentoComposicao(tipoPeca, custoAviamentosPorPecaBase) {
  const composicao = COMPOSICAO_AVIAMENTOS[tipoPeca] || [];
  return composicao.reduce((s, base) => s + ((custoAviamentosPorPecaBase || {})[base] || 0), 0);
}

// Estimativa de custo/preço sugerido de um pedido de camisa, pra mostrar
// já na hora de lançar. Prioriza o dado REAL já digitado na linha
// (Medida + R$/metro, os mesmos campos que antes só existiam em
// Compras) — isso vira o custo de tecido exato daquela linha. Quando a
// medida ainda não foi digitada, cai pra uma estimativa: valor de
// referência do tecido (da Tabela de preço de venda) × metragem padrão
// configurada, por camisa. Em qualquer um dos casos soma aviamento da
// camisa + mão de obra padrão, por camisa. Só entra no cálculo linha
// com dado suficiente (medida+valor reais, ou nomenclatura com valor de
// referência); se nenhuma linha tiver isso, volta "sem dados" (não
// mostra zero, que enganaria).
// margemPadrao (%) é usada como fallback pra sugerir preço quando o
// tecido daquela linha ainda não tem "Preço de venda" próprio cadastrado
// em Tecidos de Camisa — sugestão = custo da linha × (1 + margem/100).
// Sem isso, pedido com tecido novo/ainda não precificado ficava sem
// nenhuma sugestão de preço.
export function estimativaCustoPedidoCamisa(tecidos, modelosCamisa, { metragemPadrao, maoDeObraPadrao, margemPadrao, custoAviamentoCamisa }) {
  const metragemPadraoNum = parseFloat(String(metragemPadrao).replace(",", ".")) || 0;
  const maoDeObraNum = parseFloat(maoDeObraPadrao) || 0;
  const margemNum = parseFloat(margemPadrao) || 0;
  let custoEstimado = 0;
  let precoSugerido = 0;
  let temDados = false;
  let usouMargemPadrao = false;
  (tecidos || []).forEach((t) => {
    const qtd = parseFloat(t.qtd) || 0;
    if (qtd <= 0) return;
    const modelo = (modelosCamisa || []).find((m) => m.nome === t.nomenclatura);
    const metrosReais = metragemParaNumero(t.metragem);
    const valorMetroLinha = parseFloat(t.valorMetro) || 0;

    let custoTecidoLinha;
    if (metrosReais !== null && valorMetroLinha > 0) {
      // dado real já lançado nessa linha do pedido — mais preciso que a estimativa
      custoTecidoLinha = metrosReais * valorMetroLinha;
    } else {
      const temRef = modelo && modelo.valorReferenciaMetro !== "" && modelo.valorReferenciaMetro != null;
      const valorRef = temRef ? parseFloat(modelo.valorReferenciaMetro) : valorMetroLinha;
      if (!valorRef) return;
      custoTecidoLinha = valorRef * metragemPadraoNum * qtd;
    }
    temDados = true;
    const custoLinhaTotal = custoTecidoLinha + ((custoAviamentoCamisa || 0) + maoDeObraNum) * qtd;
    custoEstimado += custoLinhaTotal;
    if (modelo && modelo.precoVenda !== "" && modelo.precoVenda != null) {
      precoSugerido += parseFloat(modelo.precoVenda) * qtd;
    } else {
      precoSugerido += custoLinhaTotal * (1 + margemNum / 100);
      usouMargemPadrao = true;
    }
  });
  return { custoEstimado, precoSugerido: temDados ? precoSugerido : null, temDados, usouMargemPadrao };
}

export function totalDividido(valorEntrada, valorRestante) {
  return (parseFloat(valorEntrada) || 0) + (parseFloat(valorRestante) || 0);
}

export function statusDividido(statusEntrada, statusRestante, labelPago) {
  return statusEntrada === labelPago && statusRestante === labelPago ? labelPago : "Pendente";
}

// Quanto já entrou de verdade — statusDividido() só diz "Recebido" quando
// as DUAS parcelas estão pagas, então um pedido com entrada recebida e
// restante pendente aparece como 100% pendente se a gente olhar só pro
// status combinado. Aqui a gente soma parcela por parcela o que já foi
// efetivamente marcado como recebido/pago.
export function valorRecebidoEfetivo({ pagamentoDividido, valorEntrada, statusEntrada, valorRestante, statusRestante, valorTotal, statusTotal, labelPago = "Recebido" }) {
  if (pagamentoDividido) {
    const entrada = statusEntrada === labelPago ? parseFloat(valorEntrada) || 0 : 0;
    const restante = statusRestante === labelPago ? parseFloat(valorRestante) || 0 : 0;
    return entrada + restante;
  }
  return statusTotal === labelPago ? parseFloat(valorTotal) || 0 : 0;
}

// Preço de referência (R$/metro) de um código já cadastrado no Estoque
// de Tecido — usado pra pré-preencher o "valor por metro" na ficha do
// pedido sozinho, sem precisar redigitar o mesmo valor toda vez que o
// mesmo rolo é usado em pedidos diferentes.
export function valorMetroDoEstoque(codigo, estoqueTecidos) {
  const chave = (codigo || "").trim().toLowerCase();
  if (!chave) return null;
  const item = (estoqueTecidos || []).find((e) => (e.codigo || "").trim().toLowerCase() === chave);
  return item && item.valorMetro ? item.valorMetro : null;
}

export function somarDias(iso, dias) {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
}

// Segunda-feira da semana de uma data (ISO) — base pra agrupar qualquer
// lista por semana (Funil de Vendas, projeção de fluxo de caixa).
export function segundaFeiraDe(dataISO) {
  const d = new Date(dataISO + "T00:00:00");
  const diaSemana = d.getDay();
  const diff = diaSemana === 0 ? -6 : 1 - diaSemana;
  d.setDate(d.getDate() + diff);
  return d.toISOString().slice(0, 10);
}
export function domingoDe(segundaISO) {
  const d = new Date(segundaISO + "T00:00:00");
  d.setDate(d.getDate() + 6);
  return d.toISOString().slice(0, 10);
}
export function semanaSeguinteDe(segundaISO) {
  const d = new Date(segundaISO + "T00:00:00");
  d.setDate(d.getDate() + 7);
  return d.toISOString().slice(0, 10);
}

function mediaDiasEntrega(lista) {
  return lista.length ? Math.round(lista.reduce((s, p) => s + (diasProducaoRealPedido(p) || 0), 0) / lista.length) : null;
}

// Tempo de produção "de verdade" de um pedido de camisa: do pedido até a
// entrega, descontando os dias em que ficou pausado (ex: cliente sem
// contato pra vir fazer a prova) — senão essas pausas distorcem o prazo
// médio (mesma lógica que já vale pra Alfaiataria, em diasProducaoReal).
// Enquanto não tem data de entrega, calcula "até hoje" (em andamento).
export function diasProducaoRealPedido(pedido) {
  const emAndamento = !pedido.dataEntrega;
  const fim = pedido.dataEntrega || hojeISO();
  const bruto = diasEntre(pedido.dataPedido, fim);
  if (bruto === null) return null;
  const pausadoAgora = emAndamento && pedido.pausado && pedido.dataPausaInicio ? diasEntre(pedido.dataPausaInicio, hojeISO()) || 0 : 0;
  return Math.max(0, bruto - (pedido.diasPausados || 0) - pausadoAgora);
}

// Tempo médio de produção separado por tipo de cliente (novo x recompra) —
// só considera pedidos já entregues com data_entrega registrada, fora
// Plano de Assinatura (ritmo diferente, distorceria a média).
export function temposMediosProducao(pedidos) {
  const entreguesComData = pedidos.filter((p) => p.status === "Entregue" && p.dataEntrega && !p.assinatura);
  return {
    novos: mediaDiasEntrega(entreguesComData.filter((p) => !p.recompra)),
    recompra: mediaDiasEntrega(entreguesComData.filter((p) => p.recompra)),
  };
}

// Igual acima, mas sem separar por novo/recompra — usado na Alfaiataria,
// que ainda não tem esse controle no cadastro do cliente.
export function tempoMedioProducaoGenerico(lista) {
  return mediaDiasEntrega(lista.filter((p) => p.status === "Entregue" && p.dataEntrega));
}

// Preço médio de venda por camisa já praticado com um código de tecido
// específico — olha todo pedido (fora Doação) que tem uma linha de
// tecido com esse código e pondera o preço unitário do pedido (valor a
// receber ÷ quantidade total do pedido) pela quantidade daquela linha.
// Serve pra projetar o estoque pelo preço REAL de venda em vez de
// depender de alguém digitar um preço fixo — só cai pra margem padrão
// quando o código nunca foi vendido ainda (tecido novo, sem histórico).
export function precoVendaMedioPorTecido(pedidos, codigo) {
  const chave = (codigo || "").trim().toLowerCase();
  if (!chave) return null;
  let somaValor = 0;
  let somaQtd = 0;
  (pedidos || []).forEach((p) => {
    if (statusPedidoSemVenda(p.status)) return;
    const qtdPedido = parseInt(p.quantidade, 10) || 0;
    const valorPedido = parseFloat(p.aReceber?.valor) || 0;
    if (qtdPedido <= 0 || valorPedido <= 0) return;
    const precoUnitario = valorPedido / qtdPedido;
    (p.tecidos || []).forEach((t) => {
      if ((t.codigo || "").trim().toLowerCase() !== chave) return;
      const qtdLinha = parseFloat(t.qtd) || 0;
      if (qtdLinha <= 0) return;
      somaValor += precoUnitario * qtdLinha;
      somaQtd += qtdLinha;
    });
  });
  return somaQtd > 0 ? somaValor / somaQtd : null;
}

// Média de camisas vendidas por mês, olhando os últimos `meses` meses JÁ
// FECHADOS (não conta o mês corrente, que ainda está incompleto e
// puxaria a média pra baixo) — pela data do pedido, exclui Doação (não é
// venda de verdade). Base pra projetar quanto tempo um estoque de tecido
// dura no ritmo real de vendas, em vez de assumir tudo vendido de uma vez.
export function mediaCamisasVendidasPorMes(pedidos, meses = 3) {
  const hoje = new Date(hojeISO() + "T00:00:00");
  let total = 0;
  for (let i = 1; i <= meses; i++) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    const chaveMes = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    total += (pedidos || [])
      .filter((p) => !statusPedidoSemVenda(p.status) && (p.dataPedido || "").slice(0, 7) === chaveMes)
      .reduce((s, p) => s + (parseInt(p.quantidade, 10) || 0), 0);
  }
  return meses > 0 ? total / meses : 0;
}

// Tempo de produção "de verdade" de uma peça: do início real (não da
// venda) até a entrega, descontando os dias em que ficou pausada (ex:
// cliente viajou e não deu pra fazer prova) — senão essas pausas
// distorcem a média de quanto tempo o Ícaro realmente leva pra produzir.
// Enquanto não tem data de entrega, calcula "até hoje" (em andamento).
export function diasProducaoReal(peca) {
  if (!peca.dataInicioProducao) return null;
  const fim = peca.dataEntrega || hojeISO();
  const bruto = diasEntre(peca.dataInicioProducao, fim);
  if (bruto === null) return null;
  const pausadoAgora = peca.situacao === "Pausado" && peca.dataPausaInicio ? diasEntre(peca.dataPausaInicio, hojeISO()) || 0 : 0;
  return Math.max(0, bruto - (peca.diasPausados || 0) - pausadoAgora);
}

// Dos dias pausados de um pedido/peça, quanto foi especificamente
// esperando o cliente vir fazer uma prova (motivo "cliente_prova" no
// registro de pausas) — separado dos outros motivos (falta de tecido,
// viagem etc.), pra medir o gargalo do cliente isolado da produção em
// si. Funciona tanto pra pedido de camisa quanto peça de alfaiataria —
// os dois guardam `pausas` no mesmo formato (pedidos_pausas /
// pedidos_alfaiataria_pausas). Só existe pra pausas registradas depois
// que esse controle foi criado; pedidos/peças antigos sem `pausas`
// simplesmente não entram na conta.
export function diasEsperaCliente(pedidoOuPeca) {
  if (!pedidoOuPeca.pausas || !pedidoOuPeca.pausas.length) return 0;
  return pedidoOuPeca.pausas
    .filter((p) => p.motivo === "cliente_prova")
    .reduce((soma, p) => soma + (diasEntre(p.dataInicio, p.dataFim || hojeISO()) || 0), 0);
}

// Tempo médio de espera de prova (motivo "cliente_prova") entre uma lista
// de pedidos/peças já entregues — dá o embasamento de "quanto tempo
// demora uma prova" quando um cliente perguntar, sem depender do
// gargalo de um caso isolado. null quando não há nenhuma pausa desse
// tipo já encerrada pra calcular em cima.
export function mediaEsperaCliente(lista) {
  const comEspera = (lista || []).map((item) => diasEsperaCliente(item)).filter((d) => d > 0);
  return comEspera.length ? Math.round(comEspera.reduce((s, v) => s + v, 0) / comEspera.length) : null;
}

// Média real de dias de produção (início -> entrega, já sem pausas) das
// peças já entregues — base pra sugerir uma previsão de entrega pra quem
// ainda não tem uma data calculada, sem precisar de um simulador de fila.
export function mediaDiasProducaoReal(pecas) {
  const validos = pecas
    .filter((p) => p.status === "Entregue" && p.dataInicioProducao && p.dataEntrega)
    .map((p) => diasProducaoReal(p))
    .filter((d) => d !== null && d >= 0);
  if (!validos.length) return null;
  return Math.round(validos.reduce((a, b) => a + b, 0) / validos.length);
}

// Sugestão de previsão de entrega pra peças já iniciadas mas sem previsão
// manual. Trabalho que ainda falta = tempo total do tipo (parâmetros de
// horas ÷ capacidade, ou média real do tipo — ver
// mediaDiasProducaoPorTipo) vezes o quanto ainda NÃO foi concluído
// (100% - etapa atual), projetado a partir de HOJE — não do início.
// Deliberadamente não olha pra quanto tempo já se passou desde o
// início: imprevisto, pausa e espera de prova distorceriam o cálculo;
// a régua é só "quanto trabalho ainda falta pra essa etapa", que é
// exatamente a lógica da planilha de progresso por peça.
export function previsaoEstimada(peca, diasTotaisTipo) {
  if (!peca.dataInicioProducao || peca.status === "Entregue" || !diasTotaisTipo) return null;

  const { percentual } = statusParaEtapa("alfaiataria", peca.status);
  if (percentual >= 100) return hojeISO();
  const diasRestantes = Math.max(0, Math.round(diasTotaisTipo * (1 - percentual / 100)));
  return somarDias(hojeISO(), diasRestantes);
}

// Média "com fallback": usa a produção real (início -> entrega) assim
// que já tem histórico suficiente; enquanto isso não acumula (início é
// recente), cai pro cálculo antigo (data do pedido -> entrega) pra não
// deixar a sugestão sem nenhuma base.
export function mediaDiasProducaoComFallback(pecas) {
  return mediaDiasProducaoReal(pecas) ?? tempoMedioProducaoGenerico(pecas);
}

// Média de dias de produção POR TIPO DE PEÇA. Ordem de prioridade:
// 1) Média REAL do próprio tipo, assim que acumular 3+ entregas com
//    início e entrega registrados — migração automática, sem precisar
//    mexer em nada.
// 2) Número de dias corridos confirmado diretamente pelo Tales
//    (DIAS_REFERENCIA_TIPO_PECA — ex: calça ~2 dias).
// 3) Horas de desenvolvimento da planilha de parâmetros
//    (HORAS_REFERENCIA_TIPO_PECA) divididas pela capacidade de
//    produção (HORAS_PRODUTIVAS_POR_DIA_PADRAO) — parâmetros x
//    capacidade, não uma média genérica puxada por outros tipos.
// 4) Só na falta de tudo isso, cai pra média geral de produção.
export function mediaDiasProducaoPorTipo(pecas, tipoPeca) {
  const doTipo = pecas.filter((p) => p.tipoPeca === tipoPeca);
  const entreguesDoTipo = doTipo.filter((p) => p.status === "Entregue" && p.dataInicioProducao && p.dataEntrega);
  if (entreguesDoTipo.length >= 3) {
    const real = mediaDiasProducaoReal(doTipo);
    if (real !== null) return real;
  }

  if (DIAS_REFERENCIA_TIPO_PECA[tipoPeca] != null) return DIAS_REFERENCIA_TIPO_PECA[tipoPeca];
  if (HORAS_REFERENCIA_TIPO_PECA[tipoPeca] != null) {
    return Math.max(1, Math.round(HORAS_REFERENCIA_TIPO_PECA[tipoPeca] / HORAS_PRODUTIVAS_POR_DIA_PADRAO));
  }
  return mediaDiasProducaoComFallback(pecas);
}

// Simulador de fila por "lanes": cada peça já em produção ocupa uma lane
// até o fim estimado dela (início + média do tipo dela); peças ainda
// aguardando entram, em ordem de prioridade e depois de data do pedido,
// na lane que libera mais cedo. Assim dá pra projetar a entrega de quem
// ainda nem começou, considerando o que já está represado na fila — sem
// precisar simular horas por freelancer. "mediaDiasFn" recebe a peça e
// devolve a média de dias daquele tipo específico (ver
// mediaDiasProducaoPorTipo), não um número fixo pra todo mundo.
//
// Número de lanes: pelo menos uma por peça já em produção (cada uma
// ocupada até o fim estimado dela), mas nunca menos que "capacidadeMinima"
// (quantas pessoas estão trabalhando hoje, ver useEquipeProducao) — senão,
// quando ninguém ainda marcou início em nada, o modelo empilharia todo
// mundo numa fila única de uma pessoa só, o que superestima muito o
// prazo já que várias peças podem começar em paralelo por pessoas
// diferentes.
export function projetarPrevisoesFila(pecasAbertas, mediaDiasFn, capacidadeMinima = 1) {
  const previsoes = new Map();

  const emProducao = pecasAbertas.filter((p) => p.dataInicioProducao);
  const aguardando = pecasAbertas
    .filter((p) => !p.dataInicioProducao)
    .slice()
    .sort((a, b) => {
      if (a.prioridade === "Alta" && b.prioridade !== "Alta") return -1;
      if (b.prioridade === "Alta" && a.prioridade !== "Alta") return 1;
      return (a.dataPedido || "").localeCompare(b.dataPedido || "");
    });

  const numLanes = Math.max(capacidadeMinima || 1, emProducao.length, 1);
  const lanes = Array.from({ length: numLanes }, (_, i) => {
    if (i >= emProducao.length) return 0;
    const media = mediaDiasFn(emProducao[i]);
    return media ? Math.max(0, diasAte(somarDias(emProducao[i].dataInicioProducao, media)) || 0) : 0;
  });

  aguardando.forEach((p) => {
    const media = mediaDiasFn(p);
    if (!media) return;
    let idx = 0;
    for (let i = 1; i < lanes.length; i++) if (lanes[i] < lanes[idx]) idx = i;
    const entregaOffset = lanes[idx] + media;
    previsoes.set(p.id, somarDias(hojeISO(), entregaOffset));
    lanes[idx] = entregaOffset;
  });

  return previsoes;
}

// Junta os tipos de peça presentes num pedido em "grupos" — tipos que
// compartilham pelo menos uma pessoa da equipe caem no mesmo grupo (ex:
// se Ícaro e Zonzo fazem Traje e Costume, os dois viram um grupo só; se
// só o Felipe faz Calça, Calça vira um grupo à parte). Cada grupo roda
// sua própria fila (projetarPrevisoesFila) com a capacidade de quem
// realmente pode produzir aquele grupo — assim uma calça não compete
// por vaga com um traje, nem o contrário.
function agruparTiposPorEquipe(tiposPresentes, membrosAtivos) {
  const pai = new Map(tiposPresentes.map((t) => [t, t]));
  function acha(t) {
    while (pai.get(t) !== t) t = pai.get(t);
    return t;
  }
  function uniao(a, b) {
    const ra = acha(a);
    const rb = acha(b);
    if (ra !== rb) pai.set(ra, rb);
  }
  function tiposDoMembro(m) {
    return m.tiposPeca && m.tiposPeca.length ? tiposPresentes.filter((t) => m.tiposPeca.includes(t)) : tiposPresentes;
  }

  membrosAtivos.forEach((m) => {
    const seus = tiposDoMembro(m);
    for (let i = 1; i < seus.length; i++) uniao(seus[0], seus[i]);
  });

  const grupos = new Map();
  tiposPresentes.forEach((t) => {
    const raiz = acha(t);
    if (!grupos.has(raiz)) grupos.set(raiz, new Set());
    grupos.get(raiz).add(t);
  });

  return [...grupos.values()].map((tiposDoGrupo) => ({
    tipos: tiposDoGrupo,
    membros: membrosAtivos.filter((m) => tiposDoMembro(m).some((t) => tiposDoGrupo.has(t))),
  }));
}

// Versão do simulador de fila ciente de QUEM faz o quê: separa as peças
// em grupos por especialidade (ver agruparTiposPorEquipe) e roda uma
// fila independente em cada grupo, com capacidade baseada em quantos
// dias/semana e horas/dia cada pessoa daquele grupo trabalha (ancorado
// em 5 dias e 8h como "tempo integral" — ex: freelancer 3x/semana conta
// como 0,6 de uma vaga). Sem ninguém cadastrado, cai pro simulador
// simples com 1 vaga só.
export function projetarPrevisoesFilaPorEquipe(pecasAbertas, mediaDiasFn, equipe) {
  const membrosAtivos = (equipe || []).filter((m) => m.ativo && m.trabalhandoHoje);
  if (!membrosAtivos.length) return projetarPrevisoesFila(pecasAbertas, mediaDiasFn, 1);

  const tiposPresentes = [...new Set(pecasAbertas.map((p) => p.tipoPeca))];
  const grupos = agruparTiposPorEquipe(tiposPresentes, membrosAtivos);

  const previsoes = new Map();
  grupos.forEach(({ tipos, membros }) => {
    // Grupo sem ninguém ativo cobrindo esses tipos (ex: só o Felipe faz
    // calça e ele está inativo) — de propósito NÃO cai num "1 vaga"
    // fictício aqui: isso ficava indistinguível de um freelancer parcial
    // (ex: 3 dias/semana arredonda pra 1 vaga também), escondendo que na
    // real ninguém está fazendo aquele tipo agora. Fica sem previsão
    // (a peça mostra "sem previsão" em vez de uma data enganosa).
    if (!membros.length) return;
    const capacidade = Math.max(1, Math.round(membros.reduce((s, m) => s + ((m.diasPorSemana ?? 5) / 5) * ((m.horasPorDia ?? 8) / 8), 0)));
    const pecasDoGrupo = pecasAbertas.filter((p) => tipos.has(p.tipoPeca));
    const resultado = projetarPrevisoesFila(pecasDoGrupo, mediaDiasFn, capacidade);
    resultado.forEach((data, id) => previsoes.set(id, data));
  });

  return previsoes;
}

// Previsão pra um pedido que ainda nem foi salvo — usada no formulário de
// novo pedido pra já mostrar um prazo assim que o cliente fecha, levando
// em conta a fila de quem já está esperando, o tipo da peça nova e quem
// na equipe realmente produz esse tipo.
export function previsaoParaNovaPeca(pecasAbertas, mediaDiasFn, prioridade, dataPedido, tipoPeca, equipe) {
  const stub = { id: "__novo__", dataInicioProducao: "", dataPedido: dataPedido || hojeISO(), prioridade: prioridade || "Normal", tipoPeca };
  return projetarPrevisoesFilaPorEquipe([...pecasAbertas, stub], mediaDiasFn, equipe).get("__novo__") || null;
}

// Traduz o status bruto do pedido/peça pra uma etapa do acompanhamento
// público — cobre status antigos da Alfaiataria (de antes de ter etapas
// próprias) mapeando pro equivalente mais próximo, pra nenhum pedido
// antigo ficar sem aparecer certo no link do cliente.
export function statusParaEtapa(tipo, status) {
  if (status === "Entregue" || status === "Entregue Parcial") {
    return { label: "Entregue", percentual: 100, finalizado: true };
  }
  const lista = tipo === "alfaiataria" ? ETAPAS_ACOMPANHAMENTO_ALFAIATARIA : ETAPAS_ACOMPANHAMENTO_CAMISARIA;
  const direta = lista.find((e) => e.status === status);
  if (direta) return { label: direta.label, percentual: direta.percentual, finalizado: false };

  const sinonimos = {
    "Em Produção": "Corte",
    Prova: "Prova na Tela",
    "1ª Prova": "Prova na Tela",
    Ajustes: "Ajuste 1",
    "2ª Prova": "Prova na Caixa",
    Acabamento: "Finalização",
    Pronto: "Finalização",
  };
  const equivalente = sinonimos[status] && lista.find((e) => e.status === sinonimos[status]);
  if (equivalente) return { label: equivalente.label, percentual: equivalente.percentual, finalizado: false };

  return { label: status || "Em andamento", percentual: 100, finalizado: false };
}

export function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}
