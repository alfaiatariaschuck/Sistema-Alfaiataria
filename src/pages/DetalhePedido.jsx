import React, { useEffect, useState } from "react";
import { CheckCircle2, Clock, Lock, Printer, RefreshCw, Save, Trash2, Undo2, Unlock } from "lucide-react";
import { Card, Field, Pill } from "../components/ui";
import { CampoDescricao } from "../components/CampoComOpcoes";
import { CampoPagamento } from "../components/CampoPagamento";
import { ControleVozMedidas } from "../components/ControleVozMedidas";
import AvisarClienteWhatsapp from "../components/AvisarClienteWhatsapp";
import BaixaEstoqueTecido from "../components/BaixaEstoqueTecido";
import CopiarDadosContabilidade from "../components/CopiarDadosContabilidade";
import LinkAcompanhamento from "../components/LinkAcompanhamento";
import SeletorNomenclaturaTecido from "../components/SeletorNomenclaturaTecido";
import EstimativaCustoPedido from "../components/EstimativaCustoPedido";
import TaxaCartaoRecebido from "../components/TaxaCartaoRecebido";
import DadosPessoaisCliente from "../components/DadosPessoaisCliente";
import HistoricoCliente from "../components/HistoricoCliente";
import VincularIndicador from "../components/VincularIndicador";
import EditarNomeCliente from "../components/EditarNomeCliente";
import { BRASS, BRASS_SOFT, COSTUREIRAS, DESC_CAMPOS, FORMAS_PAGAMENTO, FORNECEDORES_TECIDO, INK_SOFT, LINE, MEDIDA_LABELS, STATUS, STATUS_TECIDO, TEXT_MUTED, inputStyle, rotuloMedida } from "../lib/constants";
import { brl, diasProducaoRealPedido, finalDaMedida, fmtData, statusDividido, statusPedidoSemVenda, tipoSemVendaDoPedido, totalDividido, valorMetroDoEstoque } from "../lib/helpers";
import { useConfigPrecoCamisa } from "../hooks/useConfigPrecoCamisa";
import FichaImprimivel from "./FichaImprimivel";

export default function DetalhePedido({
  pedido: p,
  onVoltar,
  onCampo,
  onSub,
  onMedida,
  onGerarDespesaFabiana,
  despesas = [],
  onPausar,
  onRetomar,
  onRemover,
  onAddTecido,
  onTecido,
  onConverterPlano,
  estoqueTecidos,
  onDarBaixaEstoque,
  onDesfazerBaixaEstoque,
  modelosCamisa = [],
  onCriarModeloCamisa,
  custoAviamentosPorPecaBase = {},
  onReabrirPagamentoFabiana,
  onRenomearCliente,
  clientesBase = [],
  nomesClientes,
  onIndicadorVinculado,
  modoApresentacao = false,
}) {
  const { metragemPadrao, maoDeObraPadrao, margemPadrao } = useConfigPrecoCamisa();
  const [mostrarFicha, setMostrarFicha] = useState(false);
  const [confirmado, setConfirmado] = useState(false);
  const [convertendo, setConvertendo] = useState(false);
  const [notaPausa, setNotaPausa] = useState("");
  const [qtdPagarFabiana, setQtdPagarFabiana] = useState("");
  const [valorPagarFabiana, setValorPagarFabiana] = useState("");
  const [caracAbertas, setCaracAbertas] = useState(() => new Set());

  function alternarCarac(tecidoId) {
    setCaracAbertas((prev) => {
      const next = new Set(prev);
      if (next.has(tecidoId)) next.delete(tecidoId);
      else next.add(tecidoId);
      return next;
    });
  }

  // Pedido com várias camisas iguais (mesmo pesponto/colarinho/etc.) —
  // em vez de preencher característica por característica em cada item,
  // copia tudo do item logo acima de uma vez (pedido do Tales,
  // 01/12/2026).
  function copiarCaracteristicasAcima(i, tecidoId) {
    if (i === 0) return;
    const anterior = p.tecidos[i - 1];
    DESC_CAMPOS.forEach((c) => onTecido(p.id, tecidoId, c.campo, anterior[c.campo] || ""));
    setCaracAbertas((prev) => new Set(prev).add(tecidoId));
  }

  function set(campo, valor) {
    onCampo(p.id, campo, valor);
  }
  function setSub(grupo, sub, valor) {
    onSub(p.id, grupo, sub, valor);
  }

  // Abrir o pedido já conta como "visto" o aviso de que a costureira
  // mexeu na etapa — some o selo da lista de Pedidos.
  useEffect(() => {
    if (p.statusAtualizadoCostureiraEm) set("statusAtualizadoCostureiraEm", null);
    // eslint-disable-next-line
  }, [p.id]);
  // Doação/uso pessoal: marca que não cobra do cliente, SEM travar o
  // status em "já entregue" — segue a produção normal (continua em
  // Pedidos Fabi, ficha, etc.) até você marcar a entrega de verdade no
  // seletor de Status abaixo. Só nesse momento (ver aplicarNovoStatus)
  // o status vira "Entregue Doação"/"Entregue Uso Pessoal" sozinho, que
  // é o que o resto do sistema já trata como "sem venda" (ver
  // statusPedidoSemVenda em lib/helpers.js). Limpa forma de pagamento e
  // valor a receber pra não sobrar lixo de uma troca de ideia.
  function marcarSemVenda(tipo) {
    set("semVendaTipo", tipo);
    set("formaPagamento", "");
    setSub("aReceber", "valor", "");
  }
  // Intercepta a troca de status: se o pedido é doação/uso pessoal e o
  // dono escolhe "Entregue", grava direto o status terminal certo (sem
  // isso, "Entregue" ficaria contando como venda normal em todo relatório).
  function aplicarNovoStatus(novoStatus) {
    if (novoStatus === "Entregue" && p.semVendaTipo === "Doação") {
      set("status", "Entregue Doação");
      return;
    }
    if (novoStatus === "Entregue" && p.semVendaTipo === "Uso Pessoal") {
      set("status", "Entregue Uso Pessoal");
      return;
    }
    set("status", novoStatus);
  }
  async function converter() {
    if (
      !confirm(
        `Converter o pedido de ${p.cliente} num Plano de Assinatura? Ele sai da lista de Pedidos e vira um plano de controle — você emite o pedido de verdade quando quiser, na aba Planos de Assinatura.`
      )
    )
      return;
    setConvertendo(true);
    try {
      await onConverterPlano(p);
    } finally {
      setConvertendo(false);
    }
  }
  function salvar() {
    setConfirmado(true);
    setTimeout(() => setConfirmado(false), 2500);
  }
  function setPagamento(patch) {
    Object.entries(patch).forEach(([k, v]) => set(k, v));
    const next = { ...p, ...patch };
    if (next.pagamentoDividido) {
      setSub("aReceber", "valor", totalDividido(next.valorEntrada, next.valorRestante));
      setSub("aReceber", "statusPagamento", statusDividido(next.statusEntrada, next.statusRestante, "Recebido"));
    }
  }
  // Sugestão de valor pro botão "Gerar no Contas a Pagar" — mão de obra
  // padrão configurada × quantas camisas o dono está escolhendo pagar
  // agora (ou o total do pedido, se ainda não digitou nada).
  const maoDeObraNum = parseFloat(maoDeObraPadrao) || 0;
  const qtdParaSugestao = parseFloat(qtdPagarFabiana) || parseFloat(p.quantidade) || 0;
  const sugestaoValorPagarFabiana = maoDeObraNum > 0 && qtdParaSugestao > 0 ? (maoDeObraNum * qtdParaSugestao).toFixed(2) : null;
  const despesaFabiana = (despesas || []).find((d) => d.pedidoId === p.id);

  return (
    <div>
      <button onClick={onVoltar} className="mb-4 flex items-center gap-1" style={{ color: BRASS, fontSize: 13, fontWeight: 600 }}>
        ← voltar para pedidos
      </button>
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="uppercase" style={{ color: BRASS, fontSize: 11, letterSpacing: 1.5, fontWeight: 600 }}>
            Pedido
          </div>
          <div className="flex items-center gap-2">
            <EditarNomeCliente clienteId={p.clienteId} nome={p.cliente} onRenomear={onRenomearCliente} />
            {tipoSemVendaDoPedido(p) && (
              <Pill
                text={tipoSemVendaDoPedido(p) === "Doação" ? "🎁 Doação" : "Uso pessoal"}
                style={{ bg: "#F6E3D9", fg: "#9C4A1E" }}
              />
            )}
            {p.recompra && <Pill text="↻ Recompra" style={{ bg: BRASS_SOFT, fg: BRASS }} />}
            {p.medidasNovas && <Pill text="⚠ Medidas Novas" style={{ bg: "#F6E3D9", fg: "#9C4A1E" }} />}
            {p.assinatura && <Pill text="📦 Assinatura" style={{ bg: BRASS_SOFT, fg: BRASS }} />}
            {!p.enviadoFabi && <Pill text="📨 Não enviado pra Fabi" style={{ bg: "#DCE4EE", fg: "#2E4A6B" }} />}
          </div>
        </div>
        <button
          onClick={() => {
            if (confirm("Excluir este pedido?")) onRemover(p.id);
          }}
          className="flex items-center gap-1"
          style={{ color: "#9C4A1E", fontSize: 13 }}
        >
          <Trash2 size={14} /> Excluir
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-6">
        <button
          onClick={() => setMostrarFicha(true)}
          className="flex items-center gap-2"
          style={{ background: BRASS, color: "#FFF", padding: "9px 18px", borderRadius: 8, fontWeight: 600, fontSize: 13 }}
        >
          <Printer size={15} /> Gerar ficha em PDF (para a Fabi)
        </button>
        <button
          type="button"
          onClick={() => set("enviadoFabi", !p.enviadoFabi)}
          style={{
            background: p.enviadoFabi ? "transparent" : "#DCE4EE",
            border: `1px solid ${p.enviadoFabi ? LINE : "#2E4A6B"}`,
            color: "#2E4A6B",
            padding: "9px 14px",
            borderRadius: 8,
            fontWeight: 600,
            fontSize: 13,
          }}
        >
          {p.enviadoFabi ? "↺ Marcar como não enviado" : "✓ Marcar como enviado pra Fabi"}
        </button>
        <select
          value={p.statusTecido || "aguardando"}
          onChange={(e) => set("statusTecido", e.target.value)}
          className="flex items-center gap-2"
          style={{
            background: (STATUS_TECIDO.find((s) => s.valor === (p.statusTecido || "aguardando")) || STATUS_TECIDO[0]).bg,
            border: `1px solid ${LINE}`,
            color: (STATUS_TECIDO.find((s) => s.valor === (p.statusTecido || "aguardando")) || STATUS_TECIDO[0]).fg,
            padding: "9px 14px",
            borderRadius: 8,
            fontWeight: 600,
            fontSize: 13,
          }}
        >
          {STATUS_TECIDO.map((s) => (
            <option key={s.valor} value={s.valor}>
              {s.label}
            </option>
          ))}
        </select>
        <CopiarDadosContabilidade
          clienteId={p.clienteId}
          nomeCliente={p.cliente}
          produto={`${p.quantidade || 1}x Camisa`}
          valorVenda={p.aReceber.valor}
          dataVenda={p.dataPedido}
        />
        <LinkAcompanhamento tipo="camisaria" pedidoId={p.id} />
      </div>

      {mostrarFicha && (
        <FichaImprimivel pedido={p} onFechar={() => setMostrarFicha(false)} onMarcarEnviado={() => set("enviadoFabi", true)} />
      )}

      <div className="grid gap-6" style={{ gridTemplateColumns: "1fr 1fr" }}>
        <Card style={{ padding: 20 }}>
          <div className="fx-serif mb-3" style={{ fontSize: 15, fontWeight: 600 }}>
            Status do pedido
          </div>
          <Field label="Status">
            <select style={inputStyle} value={p.status} onChange={(e) => aplicarNovoStatus(e.target.value)}>
              {STATUS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          {p.status === "Pronto" && (
            <div className="mb-4">
              <AvisarClienteWhatsapp
                clienteId={p.clienteId}
                nomeCliente={p.cliente}
                mensagem={`Oi ${p.cliente}! Seu pedido de camisa já está pronto — pode vir buscar quando quiser. 😊`}
              />
            </div>
          )}
          <div className="grid gap-3" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <Field label="Data do pedido">
              <input type="date" style={inputStyle} value={p.dataPedido} onChange={(e) => set("dataPedido", e.target.value)} />
            </Field>
            <Field label="Previsão de entrega">
              <input type="date" style={inputStyle} value={p.previsaoEntrega} onChange={(e) => set("previsaoEntrega", e.target.value)} />
            </Field>
            <Field label="Vendedor">
              <input style={inputStyle} value={p.vendedor || ""} onChange={(e) => set("vendedor", e.target.value)} />
            </Field>
            <Field label="Quantidade (total de camisas do pedido)">
              <input
                type="number"
                min="1"
                style={inputStyle}
                value={p.quantidade}
                onChange={(e) => set("quantidade", e.target.value === "" ? "" : Number(e.target.value))}
              />
            </Field>
            <Field label="Qtd entregue">
              <div className="flex gap-1">
                <input type="number" style={inputStyle} value={p.qtEntregue} onChange={(e) => set("qtEntregue", e.target.value)} />
                <button
                  type="button"
                  onClick={() => set("qtEntregue", (parseFloat(p.qtEntregue) || 0) + 1)}
                  title="Dar baixa de +1 entrega"
                  style={{ background: BRASS_SOFT, color: BRASS, padding: "0 12px", borderRadius: 6, fontWeight: 700, fontSize: 14 }}
                >
                  +1
                </button>
              </div>
            </Field>
          </div>
          <label className="flex items-center gap-2 mt-3" style={{ cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={!!p.assinatura}
              onChange={(e) => set("assinatura", e.target.checked)}
              style={{ width: 16, height: 16, accentColor: BRASS }}
            />
            <span style={{ fontSize: 13, fontWeight: 600 }}>📦 Cliente Plano de Assinatura</span>
          </label>
          {p.assinatura && (
            <button
              type="button"
              onClick={converter}
              disabled={convertendo}
              className="flex items-center gap-2 mt-2"
              style={{ background: BRASS, color: "#FFF", padding: "7px 14px", borderRadius: 6, fontWeight: 600, fontSize: 12, opacity: convertendo ? 0.7 : 1 }}
            >
              <RefreshCw size={13} /> {convertendo ? "Convertendo…" : "Converter em Plano de Assinatura"}
            </button>
          )}
          <div className="mt-3">
            <div className="flex justify-between mb-1" style={{ fontSize: 12, color: INK_SOFT }}>
              <span>Progresso do pedido</span>
              <span className="fx-mono">
                {p.qtEntregue || 0} / {p.quantidade || 0}
              </span>
            </div>
            <div style={{ background: LINE, borderRadius: 4, height: 8 }}>
              <div
                style={{
                  width: `${Math.min(100, ((parseFloat(p.qtEntregue) || 0) / (parseFloat(p.quantidade) || 1)) * 100)}%`,
                  background: BRASS,
                  height: 8,
                  borderRadius: 4,
                }}
              />
            </div>
          </div>

          {p.status !== "Entregue" && (
            <div className="mt-4 pt-4" style={{ borderTop: `1px solid ${LINE}` }}>
              <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                <span style={{ fontSize: 12, color: TEXT_MUTED }}>
                  Em produção há: <strong style={{ color: "#15161A" }}>{diasProducaoRealPedido(p)}d</strong>
                  {p.diasPausados > 0 && ` (${p.diasPausados}d pausados não contam no prazo médio)`}
                </span>
                {p.pausado ? (
                  <button
                    type="button"
                    onClick={() => onRetomar(p.id)}
                    style={{ background: "#DCEBDD", color: "#2C6E31", padding: "6px 12px", borderRadius: 6, fontSize: 12, fontWeight: 600 }}
                  >
                    Retomar produção
                  </button>
                ) : null}
              </div>
              {p.pausado ? (
                <Pill text="⏸ Pausado — aguardando cliente" style={{ bg: "#F6E3D9", fg: "#9C4A1E" }} />
              ) : (
                <div className="flex flex-col gap-2">
                  <input
                    style={{ ...inputStyle, fontSize: 12, padding: "6px 8px" }}
                    placeholder="Motivo (opcional) — ex: Renato Nahas, não responde pra marcar a prova"
                    value={notaPausa}
                    onChange={(e) => setNotaPausa(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onPausar(p.id, "cliente_prova", notaPausa);
                      setNotaPausa("");
                    }}
                    style={{ background: "#F6E3D9", color: "#9C4A1E", padding: "6px 12px", borderRadius: 6, fontSize: 12, fontWeight: 600, alignSelf: "flex-start" }}
                  >
                    ⏸ Pausar (cliente sem contato pra prova)
                  </button>
                </div>
              )}
              {p.pausas && p.pausas.length > 0 && (
                <div className="mt-3 flex flex-col gap-2">
                  {[...p.pausas]
                    .sort((a, b) => (b.dataInicio || "").localeCompare(a.dataInicio || ""))
                    .map((pa, i) => (
                      <div key={pa.id || i} style={{ background: "#F3EEDF", borderRadius: 6, padding: "8px 10px", fontSize: 12 }}>
                        <div className="flex items-center justify-between">
                          <span style={{ fontWeight: 600 }}>{pa.observacao || "Pausa sem motivo registrado"}</span>
                          <span style={{ color: TEXT_MUTED, whiteSpace: "nowrap" }}>
                            {fmtData(pa.dataInicio)} — {pa.dataFim ? fmtData(pa.dataFim) : "em andamento"}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}
        </Card>

        <Card style={{ padding: 20 }}>
          <div className="fx-serif mb-3" style={{ fontSize: 15, fontWeight: 600 }}>
            Financeiro
          </div>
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
                  background: !p.semVendaTipo ? "#15161A" : "#EDEAE0",
                  color: !p.semVendaTipo ? "#FFF" : INK_SOFT,
                  border: `1px solid ${!p.semVendaTipo ? "#15161A" : LINE}`,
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
                Segue a produção normal, sem cobrança do cliente — não conta como faturamento em nenhum relatório
                (mas o custo de produção continua contando normal). Vira "{p.semVendaTipo === "Doação" ? "Entregue Doação" : "Entregue Uso Pessoal"}"
                sozinho quando você marcar o Status acima como "Entregue".
              </span>
            )}
          </Field>
          {(p.semVendaTipo || statusPedidoSemVenda(p.status)) ? (
            <div className="mb-3 p-3" style={{ background: "#F6E3D9", borderRadius: 8, fontSize: 12, color: "#9C4A1E" }}>
              Sem cobrança do cliente — não precisa preencher valor a receber nem forma de pagamento.
            </div>
          ) : (
          <CampoPagamento
            labelValor="A receber (R$)"
            labelPago="Recebido"
            valor={p.aReceber.valor}
            statusPagamento={p.aReceber.statusPagamento}
            onValor={(v) => setSub("aReceber", "valor", v)}
            onStatus={(v) => setSub("aReceber", "statusPagamento", v)}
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
          {!(p.semVendaTipo || statusPedidoSemVenda(p.status)) && (
            <TaxaCartaoRecebido valorVenda={p.aReceber.valor} valorLiquidoRecebido={p.valorLiquidoRecebido} onChange={(v) => set("valorLiquidoRecebido", v)} />
          )}
          <Field label="Data para cobrar (aparece em Contas a Receber)">
            <input type="date" style={inputStyle} value={p.dataCobranca || ""} onChange={(e) => set("dataCobranca", e.target.value)} />
          </Field>
          <Field label="Data que recebi o Pix (aparece na Ficha de Produção)">
            <input type="date" style={inputStyle} value={p.dataRecebimento || ""} onChange={(e) => set("dataRecebimento", e.target.value)} />
          </Field>
          <div className="mt-3 pt-3" style={{ borderTop: `1px solid ${LINE}` }}>
            {(p.semVendaTipo || statusPedidoSemVenda(p.status)) ? (
              <Field label="Forma de pagamento">
                <div style={{ fontSize: 12, color: TEXT_MUTED, paddingTop: 8 }}>Não se aplica — pedido sem venda.</div>
              </Field>
            ) : (
              <Field label="Forma de pagamento">
                <select style={inputStyle} value={p.formaPagamento || ""} onChange={(e) => set("formaPagamento", e.target.value)}>
                  <option value="">Selecione</option>
                  {FORMAS_PAGAMENTO.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </Field>
            )}
            <div className="mt-3">
              <Field label="Costureira">
                <select style={{ ...inputStyle, maxWidth: 200 }} value={p.costureira || "Fabiana"} onChange={(e) => set("costureira", e.target.value)}>
                  {COSTUREIRAS.map((nome) => (
                    <option key={nome} value={nome}>
                      {nome}
                    </option>
                  ))}
                </select>
              </Field>
              <div
                className="flex items-center justify-between flex-wrap gap-2 mb-4 mt-2"
                style={{ background: p.liberadoProducao ? "#DCEBDD" : "#F3EEDF", borderRadius: 8, padding: "10px 12px" }}
              >
                <div className="flex items-center gap-2">
                  {p.liberadoProducao ? <Unlock size={15} color="#2C6E31" /> : <Lock size={15} color={BRASS} />}
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: p.liberadoProducao ? "#2C6E31" : INK_SOFT }}>
                      {p.liberadoProducao ? `Liberado para ${p.costureira || "Fabiana"}` : "Ainda não liberado pra produção"}
                    </div>
                    <div style={{ fontSize: 10.5, color: TEXT_MUTED }}>
                      {p.liberadoProducao
                        ? `${p.costureira || "Fabiana"} já enxerga esse pedido no login dela.`
                        : "No login dela, ela não vê esse pedido até você liberar."}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => set("liberadoProducao", !p.liberadoProducao)}
                  style={{
                    background: p.liberadoProducao ? "#9C4A1E" : "#2C6E31",
                    color: "#FFF",
                    padding: "7px 14px",
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {p.liberadoProducao ? "Bloquear de novo" : "Liberar para produção"}
                </button>
              </div>
              <div className="fx-serif mb-2" style={{ fontSize: 13, fontWeight: 600 }}>
                Pagamento à {p.costureira || "Fabiana"}
              </div>
              <div style={{ fontSize: 11, color: TEXT_MUTED, marginBottom: 10 }}>
                Escolha quantas camisas está pagando agora e o valor, e clique em gerar — cria (ou atualiza) a
                despesa em Contas a Pagar. A baixa (marcar como paga) é feita lá, não aqui; quando você der baixa
                em Contas a Pagar, esse pedido mostra "Pago" sozinho.
              </div>
              <div className="flex items-end gap-3 flex-wrap mb-2">
                <Field label="Quantas camisas pagar">
                  <input
                    type="number"
                    min="0"
                    style={{ ...inputStyle, maxWidth: 130 }}
                    placeholder={String(p.quantidade || 1)}
                    value={qtdPagarFabiana}
                    onChange={(e) => setQtdPagarFabiana(e.target.value)}
                  />
                </Field>
                <Field label="Valor (R$)">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    style={{ ...inputStyle, maxWidth: 140 }}
                    placeholder="0,00"
                    value={valorPagarFabiana}
                    onChange={(e) => setValorPagarFabiana(e.target.value)}
                  />
                  {sugestaoValorPagarFabiana && (
                    <button
                      type="button"
                      onClick={() => setValorPagarFabiana(sugestaoValorPagarFabiana)}
                      style={{ color: BRASS, fontSize: 11, fontWeight: 600 }}
                    >
                      usar padrão: R$ {sugestaoValorPagarFabiana}
                    </button>
                  )}
                </Field>
                <button
                  type="button"
                  disabled={!(parseFloat(valorPagarFabiana) > 0)}
                  onClick={() => {
                    onGerarDespesaFabiana(p.id, { quantidade: qtdPagarFabiana, valor: valorPagarFabiana });
                    setQtdPagarFabiana("");
                    setValorPagarFabiana("");
                  }}
                  style={{
                    background: BRASS,
                    color: "#FFF",
                    padding: "9px 16px",
                    borderRadius: 8,
                    fontWeight: 600,
                    fontSize: 13,
                    opacity: parseFloat(valorPagarFabiana) > 0 ? 1 : 0.5,
                  }}
                >
                  Gerar no Contas a Pagar
                </button>
              </div>
              {despesaFabiana && (
                <div className="mb-3" style={{ fontSize: 11, color: TEXT_MUTED }}>
                  Já gerado: R$ {brl(parseFloat(despesaFabiana.valor) || 0)}
                  {despesaFabiana.quantidadeCamisas ? ` (${despesaFabiana.quantidadeCamisas} camisas)` : ""} — status{" "}
                  <strong>{despesaFabiana.status}</strong> em Contas a Pagar.
                </div>
              )}
              {p.pagoFabiana.statusPagamento === "Pago" && onReabrirPagamentoFabiana && (
                <button
                  type="button"
                  onClick={() => {
                    if (
                      confirm(
                        "Marcar como NÃO paga a Fabiana? Isso reabre a despesa dela em Contas a Pagar (zera o valor pago) e volta esse pedido pra Pendente."
                      )
                    ) {
                      onReabrirPagamentoFabiana(p.id);
                    }
                  }}
                  className="flex items-center gap-1.5 mt-2"
                  style={{ color: "#9C4A1E", fontSize: 12, fontWeight: 600 }}
                >
                  <Undo2 size={13} /> Marcou como pago sem querer? Reabrir
                </button>
              )}
            </div>
          </div>
        </Card>
      </div>

      <Card style={{ padding: 20 }} className="mt-6">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <div className="fx-serif" style={{ fontSize: 15, fontWeight: 600 }}>
            Medidas (cm)
          </div>
          <label className="flex items-center gap-1.5" style={{ fontSize: 12, color: p.medidasNovas ? "#9C4A1E" : TEXT_MUTED, cursor: "pointer" }}>
            <input type="checkbox" checked={!!p.medidasNovas} onChange={(e) => set("medidasNovas", e.target.checked)} style={{ width: 14, height: 14, accentColor: "#9C4A1E" }} />
            Medidas Novas (destaca na ficha da Fabi)
          </label>
        </div>
        <ControleVozMedidas onMedida={(label, valor) => onMedida(p.id, label, valor)} />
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
                  onChange={(e) => onMedida(p.id, label, e.target.value)}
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

      <Card style={{ padding: 20 }} className="mt-6">
        <div className="flex items-center justify-between mb-1">
          <div className="fx-serif" style={{ fontSize: 15, fontWeight: 600 }}>
            Tecido
          </div>
          <button type="button" onClick={() => onAddTecido(p.id)} style={{ color: BRASS, fontSize: 13, fontWeight: 600 }}>
            + adicionar item
          </button>
        </div>
        <div style={{ fontSize: 11, color: TEXT_MUTED }} className="mb-3">
          "Fornecedor" é uso interno seu — nunca aparece na ficha impressa pra Fabi. Marque "comprado" quando fechar a compra.
        </div>
        <datalist id="lista-fornecedores">
          {FORNECEDORES_TECIDO.map((f) => (
            <option key={f} value={f} />
          ))}
        </datalist>
        {p.tecidos.map((t, i) => (
          <div key={t.id} className="mb-2 pb-2" style={{ borderBottom: `1px solid ${LINE}` }}>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2 items-center">
              <input
                style={inputStyle}
                placeholder="Código"
                value={t.codigo}
                onChange={(e) => {
                  const novoCodigo = e.target.value;
                  onTecido(p.id, t.id, "codigo", novoCodigo);
                  if (t.valorMetro === "" || t.valorMetro == null) {
                    const preco = valorMetroDoEstoque(novoCodigo, estoqueTecidos);
                    if (preco) onTecido(p.id, t.id, "valorMetro", preco);
                  }
                }}
              />
              <input
                style={{ ...inputStyle, background: BRASS_SOFT }}
                list="lista-fornecedores"
                placeholder="Fornecedor (interno)"
                value={t.fornecedor || ""}
                onChange={(e) => onTecido(p.id, t.id, "fornecedor", e.target.value)}
              />
              <input type="number" style={inputStyle} placeholder="Qtd" value={t.qtd} onChange={(e) => onTecido(p.id, t.id, "qtd", e.target.value)} />
              <input style={inputStyle} placeholder="Observação" value={t.numero} onChange={(e) => onTecido(p.id, t.id, "numero", e.target.value)} />
              <button
                type="button"
                onClick={() => onTecido(p.id, t.id, "comprado", !t.comprado)}
                className="flex items-center justify-center gap-1"
                style={{
                  background: t.comprado ? "#DCEBDD" : "#F6E3D9",
                  color: t.comprado ? "#2C6E31" : "#9C4A1E",
                  padding: "8px 10px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {t.comprado ? (
                  <>
                    <CheckCircle2 size={13} /> Comprado
                  </>
                ) : (
                  <>
                    <Clock size={13} /> Comprar
                  </>
                )}
              </button>
            </div>
            <div className="mt-2">
              <SeletorNomenclaturaTecido
                value={t.nomenclatura}
                onChange={(nome) => onTecido(p.id, t.id, "nomenclatura", nome)}
                modelos={modelosCamisa}
                onCriarModelo={onCriarModeloCamisa}
                onValorReferencia={(valor) => {
                  if (t.valorMetro === "" || t.valorMetro == null) onTecido(p.id, t.id, "valorMetro", valor);
                }}
              />
            </div>
            <div className="mt-2 flex items-center gap-2">
              <input
                style={{ ...inputStyle, maxWidth: 110 }}
                placeholder="Medida (ex: 3,5m)"
                value={t.metragem || ""}
                onChange={(e) => onTecido(p.id, t.id, "metragem", e.target.value)}
              />
              <input
                type="number"
                min="0"
                step="0.01"
                style={{ ...inputStyle, maxWidth: 110 }}
                placeholder="R$/metro"
                value={t.valorMetro || ""}
                onChange={(e) => onTecido(p.id, t.id, "valorMetro", e.target.value)}
              />
            </div>
            {estoqueTecidos && (
              <BaixaEstoqueTecido
                codigo={t.codigo}
                estoque={estoqueTecidos}
                onDarBaixa={onDarBaixaEstoque}
                onDesfazerBaixa={onDesfazerBaixaEstoque}
                motivo={`Pedido de ${p.cliente} (camisaria)`}
                metrosBaixados={t.metrosBaixados}
                onRegistrarMetrosBaixados={(valor) => onTecido(p.id, t.id, "metros_baixados", valor)}
              />
            )}
            <div className="mt-2 pt-2" style={{ borderTop: `1px dashed ${LINE}` }}>
              <button
                type="button"
                onClick={() => alternarCarac(t.id)}
                className="flex items-center justify-between w-full"
                style={{ fontSize: 12, fontWeight: 600, color: TEXT_MUTED }}
              >
                <span>
                  Características desta camisa
                  {!caracAbertas.has(t.id) && (
                    <span style={{ fontWeight: 400 }}>
                      {" — "}
                      {DESC_CAMPOS.map((c) => t[c.campo])
                        .filter(Boolean)
                        .join(" · ") || "não preenchido"}
                    </span>
                  )}
                </span>
                <span>{caracAbertas.has(t.id) ? "▴" : "▾"}</span>
              </button>
              {i > 0 && (
                <button
                  type="button"
                  onClick={() => copiarCaracteristicasAcima(i, t.id)}
                  style={{ color: BRASS, fontSize: 11, fontWeight: 600, marginTop: 4 }}
                  title="Copia pesponto, colarinho, punho, manga, vista e monograma da camisa logo acima"
                >
                  ↑ Idem características acima
                </button>
              )}
              {caracAbertas.has(t.id) && (
                <div className="grid gap-3 mt-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
                  {DESC_CAMPOS.map((campo) => (
                    <CampoDescricao key={campo.campo} campo={campo} valor={t[campo.campo] || ""} onChange={(v) => onTecido(p.id, t.id, campo.campo, v)} />
                  ))}
                </div>
              )}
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
          onUsarSugestao={(valor) => setSub("aReceber", "valor", valor)}
          modoApresentacao={modoApresentacao}
        />
      </Card>

      <Card style={{ padding: 20 }} className="mt-6">
        <Field label="Observações">
          <textarea style={{ ...inputStyle, minHeight: 70 }} value={p.observacoes || ""} onChange={(e) => set("observacoes", e.target.value)} />
        </Field>
        {p.observacoesCostureira && (
          <div className="mt-3 p-3" style={{ background: "#F3EEDF", borderRadius: 8, fontSize: 12.5 }}>
            <strong>Nota de {p.costureira || "Fabiana"}:</strong> {p.observacoesCostureira}
          </div>
        )}
      </Card>

      <Card style={{ padding: 20 }} className="mt-6">
        <HistoricoCliente clienteId={p.clienteId} ultimaCompraData={p.dataPedido} />
      </Card>

      {(() => {
        const clienteAtual = clientesBase.find((c) => c.id === p.clienteId);
        if (!clienteAtual || clienteAtual.indicadoPorClienteId) return null;
        return (
          <Card style={{ padding: 20 }} className="mt-6">
            <div className="fx-serif mb-2" style={{ fontSize: 15, fontWeight: 600 }}>
              Indicação
            </div>
            <VincularIndicador clienteId={clienteAtual.id} nomeAtual={clienteAtual.indicadoPor} nomesClientes={nomesClientes} onVinculado={onIndicadorVinculado} />
          </Card>
        );
      })()}

      <Card style={{ padding: 20 }} className="mt-6">
        <DadosPessoaisCliente clienteId={p.clienteId} />
      </Card>

      <div className="flex items-center gap-3 mt-6">
        <button
          onClick={salvar}
          className="flex items-center gap-2"
          style={{ background: confirmado ? "#2C6E31" : "#15161A", color: "#FFF", padding: "10px 22px", borderRadius: 8, fontWeight: 600, fontSize: 14 }}
        >
          <Save size={15} /> {confirmado ? "Salvo ✓" : "Salvar"}
        </button>
        {!confirmado && (
          <span style={{ fontSize: 12, color: TEXT_MUTED }}>Cada campo já é salvo sozinho assim que você edita — este botão é só pra confirmar.</span>
        )}
      </div>
    </div>
  );
}
