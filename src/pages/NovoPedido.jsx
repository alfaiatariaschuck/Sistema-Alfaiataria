import React, { useEffect, useMemo, useState } from "react";
import { Card, Field, PageTitle } from "../components/ui";
import { CampoDescricao } from "../components/CampoComOpcoes";
import { CampoPagamento } from "../components/CampoPagamento";
import CampoDadosPessoais, { dadosPessoaisVazio } from "../components/CampoDadosPessoais";
import { ControleVozMedidas } from "../components/ControleVozMedidas";
import SeletorNomenclaturaTecido from "../components/SeletorNomenclaturaTecido";
import EstimativaCustoPedido from "../components/EstimativaCustoPedido";
import CampoAutocomplete from "../components/CampoAutocomplete";
import AvisoClienteParecido from "../components/AvisoClienteParecido";
import TaxaCartaoRecebido from "../components/TaxaCartaoRecebido";
import { BRASS, BRASS_SOFT, COSTUREIRAS, DESC_CAMPOS, FORMAS_PAGAMENTO, FORNECEDORES_TECIDO, INK, INK_SOFT, LINE, MEDIDA_LABELS, ORIGENS_CLIENTE, TEXT_MUTED, inputStyle, rotuloMedida } from "../lib/constants";
import { finalDaMedida, hojeISO, somarDias, statusDividido, temposMediosProducao, totalDividido, valorMetroDoEstoque } from "../lib/helpers";
import AvisoMetaCostureira from "../components/AvisoMetaCostureira";
import { pedidoVazio } from "../hooks/usePedidos";
import { buscarDadosPessoaisCliente } from "../lib/clientes";
import { useConfigPrecoCamisa } from "../hooks/useConfigPrecoCamisa";

export default function NovoPedido({
  onSalvar,
  onSalvarPlano,
  nomesClientes,
  clientesBase = [],
  pedidos,
  estoqueTecidos,
  modelosCamisa = [],
  onCriarModeloCamisa,
  custoAviamentosPorPecaBase = {},
  modoApresentacao = false,
}) {
  const { metragemPadrao, maoDeObraPadrao, margemPadrao } = useConfigPrecoCamisa();
  const [p, setP] = useState(pedidoVazio());
  const [dadosPessoais, setDadosPessoais] = useState(dadosPessoaisVazio());
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);
  const [previsaoAuto, setPrevisaoAuto] = useState(null);
  const [valorFabianaAuto, setValorFabianaAuto] = useState(null);
  const [costureiraAuto, setCostureiraAuto] = useState(null);
  const temposMedios = useMemo(() => temposMediosProducao(pedidos || []), [pedidos]);
  // Se o nome digitado em "Indicado por" já bate com um cliente
  // cadastrado, não precisa pedir CPF de novo — só pede quando é
  // alguém novo que ainda não existe no sistema.
  const indicadorJaCadastrado = (nomesClientes || []).some((n) => n.trim().toLowerCase() === p.indicadoPor.trim().toLowerCase());

  function set(campo, valor) {
    setP((prev) => ({ ...prev, [campo]: valor }));
  }
  function setMedida(label, valor) {
    setP((prev) => ({ ...prev, medidas: { ...prev.medidas, [label]: valor } }));
  }
  // Recompra, mas o cliente mudou de corpo (emagreceu, engordou etc.) —
  // limpa as medidas pré-preenchidas do pedido anterior e marca o pedido,
  // pra ficha destacar isso pra Fabi (senão ela pode usar a medida antiga
  // sem saber que mudou).
  function marcarMedidasNovas() {
    setP((prev) => ({ ...prev, medidasNovas: !prev.medidasNovas }));
  }
  function setTecido(i, campo, valor) {
    setP((prev) => {
      const t = [...prev.tecidos];
      t[i] = { ...t[i], [campo]: valor };
      return { ...prev, tecidos: t };
    });
  }
  // Pedido com várias camisas iguais (mesmo pesponto/colarinho/etc.) —
  // em vez de preencher característica por característica em cada item,
  // copia tudo do item logo acima de uma vez (pedido do Tales,
  // 01/12/2026).
  function copiarCaracteristicasAcima(i) {
    if (i === 0) return;
    setP((prev) => {
      const t = [...prev.tecidos];
      const anterior = t[i - 1];
      const copiados = Object.fromEntries(DESC_CAMPOS.map((c) => [c.campo, anterior[c.campo] || ""]));
      t[i] = { ...t[i], ...copiados };
      return { ...prev, tecidos: t };
    });
  }
  function addTecido() {
    setP((prev) => ({
      ...prev,
      tecidos: [
        ...prev.tecidos,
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
          manga: "Longa",
          vista: "",
        },
      ],
    }));
  }
  function setPagamento(patch) {
    setP((prev) => {
      const next = { ...prev, ...patch };
      if (next.pagamentoDividido) {
        next.aReceber = {
          valor: totalDividido(next.valorEntrada, next.valorRestante),
          statusPagamento: statusDividido(next.statusEntrada, next.statusRestante, "Recebido"),
        };
      }
      return next;
    });
  }
  // Doação/uso pessoal: marca que esse pedido não cobra do cliente, mas
  // SEM travar o status em "já entregue" — ele segue o mesmo fluxo normal
  // de produção (Pedidos Fabi, ficha, etc.) até o dono realmente marcar
  // como entregue. Só nesse momento (DetalhePedido.jsx) o status vira
  // "Entregue Doação"/"Entregue Uso Pessoal" sozinho, que é o que o resto
  // do sistema (telas financeiras, metas, comissão etc.) já sabe tratar
  // como "sem venda" (ver statusPedidoSemVenda em lib/helpers.js). Limpa
  // forma de pagamento/valor a receber pra não ficar lixo de uma troca de
  // ideia.
  function marcarSemVenda(tipo) {
    setP((prev) => ({
      ...prev,
      semVendaTipo: tipo,
      formaPagamento: "",
      aReceber: { valor: "", statusPagamento: "Pendente" },
    }));
  }
  function setPagamentoFabiana(patch) {
    setP((prev) => {
      const next = { ...prev, ...patch };
      if (next.pagamentoFabianaDividido) {
        next.pagoFabiana = {
          valor: totalDividido(next.valorEntradaFabiana, next.valorRestanteFabiana),
          statusPagamento: statusDividido(next.statusEntradaFabiana, next.statusRestanteFabiana, "Pago"),
        };
      }
      return next;
    });
  }

  useEffect(() => {
    const key = p.cliente.trim().toLowerCase();
    const detectado = nomesClientes.some((n) => n.toLowerCase() === key);

    // Sugere a previsão de entrega com base no tempo médio de produção
    // (novo x recompra) — só mexe se o campo ainda estiver vazio ou com o
    // valor que a própria sugestão colocou (ou seja, se você já digitou uma
    // data na mão, a sugestão não sobrescreve mais).
    const media = detectado ? temposMedios.recompra : temposMedios.novos;
    const sugestao = media != null && p.dataPedido ? somarDias(p.dataPedido, media) : null;
    setP((prev) => {
      const aindaEhSugestao = prev.previsaoEntrega === "" || prev.previsaoEntrega === previsaoAuto;
      return {
        ...prev,
        recompra: detectado,
        previsaoEntrega: aindaEhSugestao && sugestao ? sugestao : prev.previsaoEntrega,
      };
    });
    setPrevisaoAuto(sugestao);

    if (!detectado || !pedidos) return;

    const doCliente = pedidos.filter((ped) => ped.cliente.trim().toLowerCase() === key).sort((a, b) => (b.dataPedido || "").localeCompare(a.dataPedido || ""));
    const ultimo = doCliente[0];
    if (!ultimo) return;
    setP((prev) => {
      const medidasVazias = Object.values(prev.medidas).every((v) => v === "");
      if (!medidasVazias) return prev;
      return { ...prev, medidas: { ...prev.medidas, ...ultimo.medidas } };
    });

    // Quem já fez a primeira camisa desse cliente já tem o molde pronto
    // — lançar a recompra pra outra costureira significaria refazer o
    // molde do zero à toa. Sugere a mesma de antes, mas sem travar: se
    // você trocar na mão (ex.: ela não vai conseguir pegar dessa vez),
    // a troca manual tem prioridade e a sugestão para de mexer.
    if (ultimo.costureira) {
      setP((prev) => {
        const aindaEhSugestao = prev.costureira === "Fabiana" || prev.costureira === costureiraAuto;
        return aindaEhSugestao ? { ...prev, costureira: ultimo.costureira } : prev;
      });
      setCostureiraAuto(ultimo.costureira);
    }
    // eslint-disable-next-line
  }, [p.cliente]);

  // Cliente já cadastrado (mesmo nome, letra por letra, ignorando
  // maiúscula/espaço) → puxa os dados pessoais já salvos, pra não
  // precisar digitar CPF/endereço de novo — e principalmente pra você
  // PERCEBER na hora se o nome bate com o cliente certo (se os dados não
  // aparecerem onde deveriam, é sinal de nome digitado diferente demais,
  // virando cadastro duplicado). Só preenche se a ficha ainda estiver
  // vazia — não sobrescreve o que você já tiver digitado na mão.
  useEffect(() => {
    const key = p.cliente.trim().toLowerCase();
    const clienteExistente = clientesBase.find((c) => c.nome.trim().toLowerCase() === key);
    if (!clienteExistente) return;
    let cancelado = false;
    buscarDadosPessoaisCliente(clienteExistente.id).then((dados) => {
      if (cancelado || !dados) return;
      setDadosPessoais((prev) => {
        const aindaVazio = !prev.telefone && !prev.email && !prev.endereco && !prev.cep && !prev.cpf && !prev.cnpj && !prev.razaoSocial;
        return aindaVazio ? { ...prev, ...dados } : prev;
      });
    });
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line
  }, [p.cliente, clientesBase]);

  // Sugere o "Valor a pagar à Fabiana" sozinho (mão de obra padrão ×
  // quantidade) — só mexe se o campo ainda estiver vazio ou com o valor
  // que a própria sugestão colocou; se você já digitou um valor na mão,
  // a sugestão não sobrescreve mais.
  useEffect(() => {
    const maoDeObraNum = parseFloat(maoDeObraPadrao) || 0;
    const qtd = parseFloat(p.quantidade) || 0;
    const sugestao = maoDeObraNum > 0 && qtd > 0 ? (maoDeObraNum * qtd).toFixed(2) : null;
    if (!sugestao) return;
    setP((prev) => {
      const aindaEhSugestao = prev.pagoFabiana.valor === "" || prev.pagoFabiana.valor === valorFabianaAuto;
      if (!aindaEhSugestao) return prev;
      return { ...prev, pagoFabiana: { ...prev.pagoFabiana, valor: sugestao } };
    });
    setValorFabianaAuto(sugestao);
    // eslint-disable-next-line
  }, [p.quantidade, maoDeObraPadrao]);

  // Preenchendo "Valor por camisa", o total ("Valor Fabiana") passa a
  // ser sempre calculado sozinho a partir dele — evita o caso clássico
  // de digitar um total pensando numa quantidade e a quantidade do
  // pedido mudar depois sem o total acompanhar (a despesa saía com
  // valor errado, calculada com a quantidade nova sobre o total velho).
  useEffect(() => {
    const unit = parseFloat(p.valorPorCamisaFabiana);
    if (!(unit > 0)) return;
    const qtd = parseFloat(p.quantidade) || 0;
    const totalCorreto = (unit * qtd).toFixed(2);
    setP((prev) => (String(prev.pagoFabiana.valor) === totalCorreto ? prev : { ...prev, pagoFabiana: { ...prev.pagoFabiana, valor: totalCorreto } }));
    // eslint-disable-next-line
  }, [p.valorPorCamisaFabiana, p.quantidade]);

  async function submeter(e) {
    e.preventDefault();
    if (!p.cliente.trim()) return;
    setSalvando(true);
    setErro(null);
    try {
      if (p.assinatura) {
        await onSalvarPlano(p);
      } else {
        await onSalvar({ ...p, dadosPessoais });
      }
    } catch (e) {
      setErro("Não consegui salvar (" + e.message + "). Tente novamente.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div>
      <PageTitle eyebrow="Novo lançamento" title="Pedido Camisas" />
      <form onSubmit={submeter}>
        <Card style={{ padding: 20 }} className="mb-5">
          <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
            <Field label="Cliente">
              <CampoAutocomplete value={p.cliente} onChange={(v) => set("cliente", v)} opcoes={nomesClientes} placeholder="Nome do cliente" required />
              <AvisoClienteParecido nome={p.cliente} nomesClientes={nomesClientes} onEscolher={(nome) => set("cliente", nome)} />
            </Field>
            <Field label="Tipo de cliente">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => set("recompra", false)}
                  className="flex-1"
                  style={{
                    padding: "8px 10px",
                    borderRadius: 6,
                    fontSize: 13,
                    fontWeight: 600,
                    background: !p.recompra ? INK : "#EDEAE0",
                    color: !p.recompra ? "#FFF" : INK_SOFT,
                    border: `1px solid ${!p.recompra ? INK : LINE}`,
                  }}
                >
                  Novo
                </button>
                <button
                  type="button"
                  onClick={() => set("recompra", true)}
                  className="flex-1"
                  style={{
                    padding: "8px 10px",
                    borderRadius: 6,
                    fontSize: 13,
                    fontWeight: 600,
                    background: p.recompra ? BRASS : "#EDEAE0",
                    color: p.recompra ? "#FFF" : INK_SOFT,
                    border: `1px solid ${p.recompra ? BRASS : LINE}`,
                  }}
                >
                  ↻ Recompra
                </button>
              </div>
              <span style={{ fontSize: 10, color: TEXT_MUTED }}>
                Detectado automaticamente pelo nome — toque pra corrigir se precisar. Vai marcado na ficha impressa. Na
                recompra as medidas e características do último pedido já vêm pré-preenchidas.
              </span>
            </Field>
            {!p.recompra && (
              <Field label="Como chegou até a Schuck">
                <select style={inputStyle} value={p.origemCliente} onChange={(e) => set("origemCliente", e.target.value)}>
                  <option value="">Selecione</option>
                  {ORIGENS_CLIENTE.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </Field>
            )}
            {!p.recompra && p.origemCliente === "Indicação" && (
              <Field label="Indicado por">
                <CampoAutocomplete value={p.indicadoPor} onChange={(v) => set("indicadoPor", v)} opcoes={nomesClientes} placeholder="Nome de quem indicou" />
              </Field>
            )}
            {!p.recompra && p.origemCliente === "Indicação" && p.indicadoPor.trim() && !indicadorJaCadastrado && (
              <Field label="CPF de quem indicou (pra cadastrar e valer no Ranking de Indicação)">
                <input
                  style={inputStyle}
                  value={p.indicadoPorCpf}
                  onChange={(e) => set("indicadoPorCpf", e.target.value)}
                  placeholder="000.000.000-00"
                />
                <span style={{ fontSize: 10, color: TEXT_MUTED }}>
                  Esse nome ainda não é um cliente cadastrado — preenchendo o CPF, ele já entra no sistema (sem
                  pedido nenhum) e passa a contar no Ranking de Indicação.
                </span>
              </Field>
            )}
            <Field label="Vendedor">
              <input style={inputStyle} value={p.vendedor} onChange={(e) => set("vendedor", e.target.value)} />
            </Field>
            <Field label="Data do pedido">
              <input type="date" style={inputStyle} value={p.dataPedido} onChange={(e) => set("dataPedido", e.target.value)} />
            </Field>
            <Field label="Previsão de entrega">
              <input type="date" style={inputStyle} value={p.previsaoEntrega} onChange={(e) => set("previsaoEntrega", e.target.value)} />
              {p.previsaoEntrega && p.previsaoEntrega === previsaoAuto && (
                <span style={{ fontSize: 10, color: TEXT_MUTED }}>sugerido com base no tempo médio de produção</span>
              )}
            </Field>
            <Field label="Quantidade">
              <input type="number" min="1" style={inputStyle} value={p.quantidade} onChange={(e) => set("quantidade", e.target.value)} />
            </Field>
            {!p.semVendaTipo ? (
              <Field label="Forma de pagamento">
                <select style={inputStyle} value={p.formaPagamento} onChange={(e) => set("formaPagamento", e.target.value)}>
                  <option value="">Selecione</option>
                  {FORMAS_PAGAMENTO.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </Field>
            ) : (
              <Field label="Forma de pagamento">
                <div style={{ fontSize: 12, color: TEXT_MUTED, paddingTop: 8 }}>Não se aplica — pedido sem venda.</div>
              </Field>
            )}
          </div>

          <div className="mt-3">
            <Field label="Doação / uso pessoal">
              <div className="flex gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => marcarSemVenda("")}
                  style={{
                    padding: "7px 12px",
                    borderRadius: 6,
                    fontSize: 12.5,
                    fontWeight: 600,
                    background: !p.semVendaTipo ? INK : "#EDEAE0",
                    color: !p.semVendaTipo ? "#FFF" : INK_SOFT,
                    border: `1px solid ${!p.semVendaTipo ? INK : LINE}`,
                  }}
                >
                  Venda normal
                </button>
                <button
                  type="button"
                  onClick={() => marcarSemVenda("Doação")}
                  style={{
                    padding: "7px 12px",
                    borderRadius: 6,
                    fontSize: 12.5,
                    fontWeight: 600,
                    background: p.semVendaTipo === "Doação" ? "#9C4A1E" : "#EDEAE0",
                    color: p.semVendaTipo === "Doação" ? "#FFF" : INK_SOFT,
                    border: `1px solid ${p.semVendaTipo === "Doação" ? "#9C4A1E" : LINE}`,
                  }}
                >
                  🎁 Doação
                </button>
                <button
                  type="button"
                  onClick={() => marcarSemVenda("Uso Pessoal")}
                  style={{
                    padding: "7px 12px",
                    borderRadius: 6,
                    fontSize: 12.5,
                    fontWeight: 600,
                    background: p.semVendaTipo === "Uso Pessoal" ? "#9C4A1E" : "#EDEAE0",
                    color: p.semVendaTipo === "Uso Pessoal" ? "#FFF" : INK_SOFT,
                    border: `1px solid ${p.semVendaTipo === "Uso Pessoal" ? "#9C4A1E" : LINE}`,
                  }}
                >
                  Uso pessoal
                </button>
              </div>
              {p.semVendaTipo && (
                <span style={{ fontSize: 10, color: TEXT_MUTED }}>
                  Pedido segue a produção normal (Pedidos Fabi, ficha, etc.), sem cobrança do cliente — não conta
                  como faturamento em nenhum relatório, mas o custo de produção continua contando normal. Só vira
                  "entregue" de verdade quando você marcar a entrega depois, na tela do pedido.
                </span>
              )}
            </Field>
          </div>

          <div className="mt-4 pt-4" style={{ borderTop: `1px solid ${LINE}` }}>
            <Field label="Costureira">
              <select style={{ ...inputStyle, maxWidth: 200 }} value={p.costureira} onChange={(e) => set("costureira", e.target.value)}>
                {COSTUREIRAS.map((nome) => (
                  <option key={nome} value={nome}>
                    {nome}
                  </option>
                ))}
              </select>
              {p.recompra && p.costureira === costureiraAuto && (
                <span style={{ fontSize: 10, color: TEXT_MUTED }}>
                  Mesma de quando o cliente comprou antes — já tem o molde pronto. Troque se precisar.
                </span>
              )}
              <div className="mt-1.5">
                <AvisoMetaCostureira
                  pedidos={pedidos}
                  costureira={p.costureira}
                  mes={hojeISO().slice(0, 7)}
                  quantidadeExtra={p.quantidade}
                />
              </div>
            </Field>
            <div className="fx-serif mb-2" style={{ fontSize: 14, fontWeight: 600 }}>
              Valor a pagar à {p.costureira}
            </div>
            <div style={{ fontSize: 11, color: TEXT_MUTED, marginBottom: 8 }}>
              Coloque aqui o valor total do pedido inteiro (todas as {p.quantidade || 1} camisas) — já vem
              preenchido sozinho (mão de obra padrão × quantidade); edite se o combinado com a {p.costureira} for diferente.
              Se só parte for pra produção agora (ex: 1 pra prova), preencha "Qtd. camisas já em produção" abaixo —
              o Contas a Pagar recebe só a fração proporcional; o resto entra sozinho quando você aumentar essa
              quantidade.
            </div>
            <Field label="Valor por camisa (R$) — preenchendo aqui, o total abaixo é calculado sozinho e acompanha a quantidade automaticamente">
              <input
                type="number"
                step="0.01"
                min="0"
                style={{ ...inputStyle, maxWidth: 160 }}
                placeholder="ex: 120"
                value={p.valorPorCamisaFabiana}
                onChange={(e) => set("valorPorCamisaFabiana", e.target.value)}
              />
            </Field>
            <Field label="Qtd. camisas já em produção (deixe em branco = todas)">
              <input
                type="number"
                min="0"
                style={{ ...inputStyle, maxWidth: 160 }}
                placeholder={String(p.quantidade || 1)}
                value={p.pagoFabiana.qtdCamisas}
                onChange={(e) => set("pagoFabiana", { ...p.pagoFabiana, qtdCamisas: e.target.value })}
              />
            </Field>
            {p.valorPorCamisaFabiana && (
              <div className="mb-3" style={{ fontSize: 11, color: TEXT_MUTED }}>
                Total calculado sozinho: R$ {p.valorPorCamisaFabiana} × {p.quantidade || 1} camisas — não precisa
                editar o campo abaixo, ele já acompanha a quantidade do pedido.
              </div>
            )}
            <CampoPagamento
              labelValor={`Valor ${p.costureira} (R$)`}
              labelPago="Pago"
              valor={p.pagoFabiana.valor}
              statusPagamento={p.pagoFabiana.statusPagamento}
              onValor={(v) => set("pagoFabiana", { ...p.pagoFabiana, valor: v })}
              onStatus={(v) => set("pagoFabiana", { ...p.pagoFabiana, statusPagamento: v })}
              dividido={p.pagamentoFabianaDividido}
              onToggleDividido={(v) => setPagamentoFabiana({ pagamentoFabianaDividido: v })}
              labelDividido="Pagamento dividido (ex: uma camisa de cada vez)"
              valorEntrada={p.valorEntradaFabiana}
              statusEntrada={p.statusEntradaFabiana}
              onValorEntrada={(v) => setPagamentoFabiana({ valorEntradaFabiana: v })}
              onStatusEntrada={(v) => setPagamentoFabiana({ statusEntradaFabiana: v })}
              labelEntrada="1ª parte (R$)"
              labelStatusEntrada="Status da 1ª parte"
              valorRestante={p.valorRestanteFabiana}
              statusRestante={p.statusRestanteFabiana}
              onValorRestante={(v) => setPagamentoFabiana({ valorRestanteFabiana: v })}
              onStatusRestante={(v) => setPagamentoFabiana({ statusRestanteFabiana: v })}
              labelRestante="2ª parte (R$)"
              labelStatusRestante="Status da 2ª parte"
              labelFalta="Falta pagar"
            />
          </div>

          <div className="mt-4 pt-4" style={{ borderTop: `1px solid ${LINE}` }}>
            <div className="fx-serif mb-2" style={{ fontSize: 14, fontWeight: 600 }}>
              Valor a receber do cliente
            </div>
            {p.semVendaTipo && (
              <div className="mb-3 p-3" style={{ background: "#F6E3D9", borderRadius: 8, fontSize: 12, color: "#9C4A1E" }}>
                Marcado como {p.semVendaTipo === "Doação" ? "doação" : "uso pessoal"} — sem cobrança do cliente,
                não precisa preencher nada aqui.
              </div>
            )}
            {!p.semVendaTipo && (
            <CampoPagamento
              labelValor="Valor a receber (R$)"
              labelPago="Recebido"
              valor={p.aReceber.valor}
              statusPagamento={p.aReceber.statusPagamento}
              onValor={(v) => set("aReceber", { ...p.aReceber, valor: v })}
              onStatus={(v) => set("aReceber", { ...p.aReceber, statusPagamento: v })}
              dividido={p.pagamentoDividido}
              onToggleDividido={(v) => setPagamento({ pagamentoDividido: v })}
              valorEntrada={p.valorEntrada}
              statusEntrada={p.statusEntrada}
              onValorEntrada={(v) => setPagamento({ valorEntrada: v })}
              onStatusEntrada={(v) => setPagamento({ statusEntrada: v })}
              valorRestante={p.valorRestante}
              statusRestante={p.statusRestante}
              onValorRestante={(v) => setPagamento({ valorRestante: v })}
              onStatusRestante={(v) => setPagamento({ statusRestante: v })}
              formasPagamento={FORMAS_PAGAMENTO}
              formaPagamentoEntrada={p.formaPagamentoEntrada}
              onFormaPagamentoEntrada={(v) => setPagamento({ formaPagamentoEntrada: v })}
              formaPagamentoRestante={p.formaPagamentoRestante}
              onFormaPagamentoRestante={(v) => setPagamento({ formaPagamentoRestante: v })}
              labelDividido="Pagamento em duas formas (ex: parte Pix, parte cartão — mesmo dia ou não)"
              labelEntrada="1ª forma — valor (R$)"
              labelFormaEntrada="1ª forma de pagamento"
              labelRestante="2ª forma — valor (R$)"
              labelFormaRestante="2ª forma de pagamento"
            />
            )}
            {!p.semVendaTipo && (
              <TaxaCartaoRecebido valorVenda={p.aReceber.valor} valorLiquidoRecebido={p.valorLiquidoRecebido} onChange={(v) => set("valorLiquidoRecebido", v)} />
            )}
          </div>

          <label className="flex items-center gap-2 mt-4" style={{ cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={!!p.assinatura}
              onChange={(e) => set("assinatura", e.target.checked)}
              style={{ width: 16, height: 16, accentColor: BRASS }}
            />
            <span style={{ fontSize: 13, fontWeight: 600 }}>📦 Este pedido é de um Plano de Assinatura (recorrente)</span>
          </label>
          {p.assinatura && (
            <div className="mt-2 p-3" style={{ background: BRASS_SOFT, borderRadius: 8, fontSize: 12, color: INK_SOFT }}>
              Ao salvar, isso não vira um pedido — cria um <strong>Plano de Assinatura</strong> novo (fica guardado
              na aba Planos de Assinatura, sem entrar no painel geral). Depois, todo mês, você entra lá e clica em
              "Emitir pedido do mês" pra gerar o pedido de verdade pra produção.
            </div>
          )}
        </Card>

        <Card style={{ padding: 20 }} className="mb-5">
          <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
            <div className="fx-serif" style={{ fontSize: 16, fontWeight: 600 }}>
              Medidas (cm)
            </div>
            {p.recompra && (
              <button
                type="button"
                onClick={marcarMedidasNovas}
                style={{
                  background: p.medidasNovas ? "#9C4A1E" : "#EDEAE0",
                  color: p.medidasNovas ? "#FFF" : INK_SOFT,
                  padding: "6px 12px",
                  borderRadius: 6,
                  fontWeight: 600,
                  fontSize: 12,
                }}
              >
                {p.medidasNovas ? "⚠ Medidas novas — tirando de novo" : "Medidas Novas"}
              </button>
            )}
          </div>
          {p.medidasNovas && (
            <div className="mb-3 px-3 py-2" style={{ background: "#F6E3D9", color: "#9C4A1E", borderRadius: 6, fontSize: 12 }}>
              As medidas do pedido anterior continuam preenchidas — corrija abaixo só o que mudou. Isso vai aparecer
              em destaque na ficha impressa.
            </div>
          )}
          <ControleVozMedidas onMedida={setMedida} />
          <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
            {MEDIDA_LABELS.map((label) => {
              const fin = finalDaMedida(label, p.medidas[label]);
              return (
                <Field key={label} label={rotuloMedida(label)}>
                  <input
                    type="number"
                    step="0.5"
                    style={inputStyle}
                    value={p.medidas[label]}
                    onChange={(e) => setMedida(label, e.target.value)}
                    placeholder="medido"
                  />
                  {fin !== null && (
                    <span className="fx-mono" style={{ fontSize: 11, color: BRASS }}>
                      final: {fin} cm
                    </span>
                  )}
                </Field>
              );
            })}
          </div>
        </Card>

        <Card style={{ padding: 20 }} className="mb-5">
          <div className="flex items-center justify-between mb-1">
            <div className="fx-serif" style={{ fontSize: 16, fontWeight: 600 }}>
              Tecido
            </div>
            <button type="button" onClick={addTecido} style={{ color: BRASS, fontSize: 13, fontWeight: 600 }}>
              + adicionar item
            </button>
          </div>
          <div style={{ fontSize: 11, color: TEXT_MUTED }} className="mb-3">
            O campo "Fornecedor" é só de uso interno — nunca aparece na ficha impressa.
          </div>
          <datalist id="lista-fornecedores">
            {FORNECEDORES_TECIDO.map((f) => (
              <option key={f} value={f} />
            ))}
          </datalist>
          {p.tecidos.map((t, i) => (
            <div key={i} className="mb-2 pb-2" style={{ borderBottom: `1px solid ${LINE}` }}>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <input
                  style={inputStyle}
                  placeholder="Código"
                  value={t.codigo}
                  onChange={(e) => {
                    const novoCodigo = e.target.value;
                    setTecido(i, "codigo", novoCodigo);
                    if (t.valorMetro === "" || t.valorMetro == null) {
                      const preco = valorMetroDoEstoque(novoCodigo, estoqueTecidos);
                      if (preco) setTecido(i, "valorMetro", preco);
                    }
                  }}
                />
                <input
                  style={{ ...inputStyle, background: BRASS_SOFT }}
                  list="lista-fornecedores"
                  placeholder="Fornecedor (interno)"
                  value={t.fornecedor}
                  onChange={(e) => setTecido(i, "fornecedor", e.target.value)}
                />
                <input type="number" style={inputStyle} placeholder="Qtd" value={t.qtd} onChange={(e) => setTecido(i, "qtd", e.target.value)} />
                <input
                  style={inputStyle}
                  placeholder="Observação (ex: colarinho windsor)"
                  value={t.numero}
                  onChange={(e) => setTecido(i, "numero", e.target.value)}
                />
              </div>
              <div className="mt-2">
                <SeletorNomenclaturaTecido
                  value={t.nomenclatura}
                  onChange={(nome) => setTecido(i, "nomenclatura", nome)}
                  modelos={modelosCamisa}
                  onCriarModelo={onCriarModeloCamisa}
                  onValorReferencia={(valor) => {
                    if (t.valorMetro === "" || t.valorMetro == null) setTecido(i, "valorMetro", valor);
                  }}
                />
              </div>
              <div className="mt-2 flex items-center gap-2">
                <input
                  style={{ ...inputStyle, maxWidth: 110 }}
                  placeholder="Medida (ex: 3,5m)"
                  value={t.metragem || ""}
                  onChange={(e) => setTecido(i, "metragem", e.target.value)}
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  style={{ ...inputStyle, maxWidth: 110 }}
                  placeholder="R$/metro"
                  value={t.valorMetro || ""}
                  onChange={(e) => setTecido(i, "valorMetro", e.target.value)}
                />
                <span style={{ fontSize: 10, color: TEXT_MUTED }}>já vai preenchido pra Compras — não precisa repetir lá.</span>
              </div>
              {estoqueTecidos && estoqueTecidos.some((e) => e.codigo.trim().toLowerCase() === (t.codigo || "").trim().toLowerCase()) && (
                <div className="mt-2 p-2" style={{ background: "#F3EEDF", borderRadius: 6, fontSize: 11, color: TEXT_MUTED }}>
                  Esse código tem estoque cadastrado — depois de salvar o pedido, abra o detalhe dele pra dar baixa nos metros usados.
                </div>
              )}
              <div className="mt-3 pt-2" style={{ borderTop: `1px dashed ${LINE}` }}>
                <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                  <div className="fx-serif" style={{ fontSize: 12, fontWeight: 600 }}>
                    Características desta camisa
                  </div>
                  {i > 0 && (
                    <button
                      type="button"
                      onClick={() => copiarCaracteristicasAcima(i)}
                      style={{ color: BRASS, fontSize: 11, fontWeight: 600 }}
                      title="Copia pesponto, colarinho, punho, manga, vista e monograma da camisa logo acima"
                    >
                      ↑ Idem características acima
                    </button>
                  )}
                </div>
                <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
                  {DESC_CAMPOS.map((campo) => (
                    <CampoDescricao key={campo.campo} campo={campo} valor={t[campo.campo] || ""} onChange={(v) => setTecido(i, campo.campo, v)} />
                  ))}
                </div>
              </div>
            </div>
          ))}
          <EstimativaCustoPedido
            tecidos={p.tecidos}
            modelosCamisa={modelosCamisa}
            custoAviamentosPorPecaBase={custoAviamentosPorPecaBase}
            metragemPadrao={metragemPadrao}
            maoDeObraPadrao={maoDeObraPadrao}
            margemPadrao={margemPadrao}
            valorVenda={p.aReceber.valor}
            onUsarSugestao={(valor) => set("aReceber", { ...p.aReceber, valor })}
            modoApresentacao={modoApresentacao}
          />
        </Card>

        <Card style={{ padding: 20 }} className="mb-5">
          <Field label="Observações">
            <textarea style={{ ...inputStyle, minHeight: 70 }} value={p.observacoes} onChange={(e) => set("observacoes", e.target.value)} />
          </Field>
        </Card>

        <Card style={{ padding: 20 }} className="mb-5">
          <CampoDadosPessoais value={dadosPessoais} onChange={setDadosPessoais} />
        </Card>

        {erro && (
          <div className="mb-4 px-4 py-3 rounded" style={{ background: "#F6E3D9", color: "#9C4A1E", fontSize: 13 }}>
            {erro}
          </div>
        )}

        <button
          type="submit"
          disabled={salvando}
          style={{ background: INK, color: "#FFF", padding: "10px 22px", borderRadius: 8, fontWeight: 600, fontSize: 14, opacity: salvando ? 0.7 : 1 }}
        >
          {salvando ? "Salvando…" : p.assinatura ? "Salvar Plano de Assinatura" : "Salvar Pedido"}
        </button>
      </form>
    </div>
  );
}
