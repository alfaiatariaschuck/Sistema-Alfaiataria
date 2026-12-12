import React, { useState } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, Clock, PackageCheck, Search, Send, Trash2 } from "lucide-react";
import { Card, Empty, Field, PageTitle, Pill, StatCard } from "../components/ui";
import { CampoDescricao } from "../components/CampoComOpcoes";
import { CampoPagamento } from "../components/CampoPagamento";
import { BRASS, BRASS_SOFT, DESC_CAMPOS, FORNECEDORES_TECIDO, INK_SOFT, LINE, MEDIDA_LABELS, TEXT_MUTED, inputStyle, rotuloMedida } from "../lib/constants";
import { brl, finalDaMedida, fmtData, statusDividido, totalDividido } from "../lib/helpers";

export default function PlanosAssinatura({ planos, onCampo, onMedida, onDescricao, onAddTecido, onTecido, onRemover, onEmitir }) {
  const [busca, setBusca] = useState("");
  const [emitindo, setEmitindo] = useState(null);
  const [expandido, setExpandido] = useState(null);
  const [escolhendoTecido, setEscolhendoTecido] = useState(null); // id do plano com o seletor de item aberto
  const [mostrarInativos, setMostrarInativos] = useState(false);

  function tecidosPendentes(plano) {
    return (plano.tecidos || []).map((t, i) => ({ ...t, _i: i })).filter((t) => !t.emitido);
  }

  // Clicar em "Emitir pedido do mês": se o plano já tem itens de tecido
  // lançados (código, fornecedor etc. de quando você cadastrou o pedido
  // inteiro de uma vez), abre a lista pra você escolher QUAL item vira o
  // pedido deste mês — em vez de sempre misturar tudo numa emissão
  // genérica. Sem itens pendentes (plano antigo, ou já emitiu tudo), cai
  // no comportamento de sempre.
  function clicarEmitir(plano) {
    const pendentes = tecidosPendentes(plano);
    if (pendentes.length === 0) {
      emitir(plano);
      return;
    }
    setEscolhendoTecido((atual) => (atual === plano.id ? null : plano.id));
  }

  async function emitir(plano, tecidoIndex) {
    const item = tecidoIndex != null ? plano.tecidos[tecidoIndex] : null;
    const descricaoItem = item ? ` (${item.codigo || "tecido sem código"}${item.qtd > 1 ? ` · ${item.qtd} un.` : ""})` : "";
    if (!confirm(`Emitir o pedido deste mês${descricaoItem} pro plano de ${plano.cliente}? Isso cria um pedido de verdade na aba Pedidos.`)) return;
    setEmitindo(plano.id);
    try {
      await onEmitir(plano, tecidoIndex);
      setEscolhendoTecido(null);
    } finally {
      setEmitindo(null);
    }
  }

  function setPagamentoPlano(pl, patch) {
    Object.entries(patch).forEach(([k, v]) => onCampo(pl.id, k, v));
    const next = { ...pl, ...patch };
    if (next.pagamentoDividido) {
      onCampo(pl.id, "valorReceber", totalDividido(next.valorEntrada, next.valorRestante));
      onCampo(pl.id, "statusPagamentoVenda", statusDividido(next.statusEntrada, next.statusRestante, "Recebido"));
    }
  }

  const filtrados = planos.filter((pl) => (mostrarInativos || pl.ativo) && pl.cliente.toLowerCase().includes(busca.toLowerCase()));
  const ativos = planos.filter((pl) => pl.ativo);
  const inativos = planos.filter((pl) => !pl.ativo);

  return (
    <div>
      <PageTitle eyebrow="Clientes recorrentes — camisas" title="Planos de Assinatura" />

      <Card style={{ padding: 16 }} className="mb-6">
        <p style={{ fontSize: 13, color: INK_SOFT, lineHeight: 1.6 }}>
          Pra cadastrar um plano novo, vá em <strong>Pedido Camisas</strong> e marque a opção "Plano de Assinatura"
          antes de salvar — o formulário é o mesmo, com medidas, características e tecido. A venda entra no{" "}
          <strong>Relatório</strong> na data que você registrar aqui (competência), com o valor total do plano de uma
          vez só. Depois, todo mês, você entra aqui e clica em <strong>"Emitir pedido do mês"</strong> — isso cria um
          pedido de verdade na aba <strong>Pedidos</strong>, só pra controlar produção/entrega com a Fabi, sem contar
          o valor de novo (já foi contado na venda).
        </p>
      </Card>

      <div className="grid gap-4 mb-6" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        <StatCard label="Planos ativos" value={ativos.length} icon={PackageCheck} />
      </div>

      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div className="flex items-center gap-2" style={{ ...inputStyle, maxWidth: 320, padding: "6px 10px" }}>
          <Search size={14} color={TEXT_MUTED} />
          <input
            placeholder="Buscar cliente…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            style={{ border: "none", outline: "none", background: "transparent", width: "100%", fontSize: 14 }}
          />
        </div>
        {inativos.length > 0 && (
          <label className="flex items-center gap-1.5" style={{ fontSize: 12, color: TEXT_MUTED, cursor: "pointer" }}>
            <input type="checkbox" checked={mostrarInativos} onChange={(e) => setMostrarInativos(e.target.checked)} />
            Mostrar concluídos/inativos ({inativos.length})
          </label>
        )}
      </div>

      <Card>
        {filtrados.length === 0 && (
          <div className="p-6">
            <Empty texto="Nenhum plano cadastrado ainda." />
          </div>
        )}
        {filtrados.map((pl, i) => {
          const aberto = expandido === pl.id;
          return (
            <div key={pl.id} style={{ borderBottom: i < filtrados.length - 1 ? `1px solid ${LINE}` : "none" }}>
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span style={{ fontWeight: 600, fontSize: 14 }}>{pl.cliente}</span>
                    {!pl.ativo && <Pill text="inativo" />}
                    {pl.ativo && parseFloat(pl.qtEntregue) >= parseFloat(pl.quantidade) && (
                      <Pill text="concluído — marcar inativo pra sair da lista" style={{ bg: "#DCEBDD", fg: "#2C6E31" }} />
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: TEXT_MUTED }}>
                    {brl(parseFloat(pl.valorReceber) || 0)} vendido{pl.dataVenda ? ` em ${fmtData(pl.dataVenda)}` : ""} ·{" "}
                    {pl.formaPagamento || "forma não definida"}
                  </div>
                  <div className="mt-1" style={{ width: 160 }}>
                    <div className="flex justify-between mb-0.5" style={{ fontSize: 11, color: INK_SOFT }}>
                      <span>Progresso</span>
                      <span className="fx-mono">
                        {pl.qtEntregue}/{pl.quantidade}
                      </span>
                    </div>
                    <div style={{ background: LINE, borderRadius: 4, height: 6 }}>
                      <div
                        style={{
                          width: `${Math.min(100, (pl.qtEntregue / (pl.quantidade || 1)) * 100)}%`,
                          background: BRASS,
                          height: 6,
                          borderRadius: 4,
                        }}
                      />
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {pl.ativo ? (
                    <>
                      <button
                        onClick={() => clicarEmitir(pl)}
                        disabled={emitindo === pl.id}
                        className="flex items-center gap-1.5"
                        style={{ background: BRASS, color: "#FFF", padding: "8px 14px", borderRadius: 6, fontWeight: 600, fontSize: 12, opacity: emitindo === pl.id ? 0.7 : 1 }}
                      >
                        <Send size={13} /> {emitindo === pl.id ? "Emitindo…" : "Emitir pedido do mês"}
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Dar baixa no plano de ${pl.cliente}? Ele sai da lista (marca como inativo) — dá pra achar de novo em "Mostrar concluídos/inativos".`)) {
                            onCampo(pl.id, "ativo", false);
                          }
                        }}
                        className="flex items-center gap-1.5"
                        style={{ background: "#DCEBDD", color: "#2C6E31", padding: "8px 14px", borderRadius: 6, fontWeight: 600, fontSize: 12 }}
                      >
                        <CheckCircle2 size={13} /> Dar baixa
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => onCampo(pl.id, "ativo", true)}
                      className="flex items-center gap-1.5"
                      style={{ background: "transparent", border: `1px solid ${LINE}`, color: INK_SOFT, padding: "8px 14px", borderRadius: 6, fontWeight: 600, fontSize: 12 }}
                    >
                      Reativar plano
                    </button>
                  )}
                  <button
                    onClick={() => setExpandido(aberto ? null : pl.id)}
                    title="Editar medidas / características"
                    style={{ background: aberto ? BRASS_SOFT : "transparent", border: `1px solid ${LINE}`, padding: "8px", borderRadius: 6 }}
                  >
                    {aberto ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("Excluir este plano?")) onRemover(pl.id);
                    }}
                  >
                    <Trash2 size={14} color="#9C4A1E" />
                  </button>
                </div>
              </div>

              {escolhendoTecido === pl.id && (
                <div className="px-5 pb-4" style={{ background: "#FCFAF5" }}>
                  <div style={{ fontSize: 12, color: INK_SOFT, marginBottom: 8 }}>
                    Qual pedido lançado vira o pedido deste mês pra {pl.cliente}?
                  </div>
                  <div className="flex flex-col gap-2">
                    {tecidosPendentes(pl).map((t) => (
                      <button
                        key={t._i}
                        onClick={() => emitir(pl, t._i)}
                        disabled={emitindo === pl.id}
                        className="flex items-center justify-between gap-2 text-left"
                        style={{ background: "#FFF", border: `1px solid ${LINE}`, borderRadius: 6, padding: "8px 12px" }}
                      >
                        <span style={{ fontSize: 13 }}>
                          <strong>{t.codigo || "sem código"}</strong>
                          {t.fornecedor ? ` · ${t.fornecedor}` : ""}
                          {t.numero ? ` · ${t.numero}` : ""}
                        </span>
                        <span className="fx-mono" style={{ fontSize: 12, color: TEXT_MUTED }}>
                          {t.qtd || 1} un.
                        </span>
                      </button>
                    ))}
                  </div>
                  <button onClick={() => setEscolhendoTecido(null)} style={{ fontSize: 12, color: TEXT_MUTED, marginTop: 8 }}>
                    cancelar
                  </button>
                </div>
              )}

              {aberto && (
                <div className="px-5 pb-5" style={{ background: "#FCFAF5" }}>
                  <div className="grid gap-3 mb-3 pt-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
                    <Field label="Quantidade total do plano">
                      <input type="number" min="1" style={inputStyle} value={pl.quantidade} onChange={(e) => onCampo(pl.id, "quantidade", e.target.value)} />
                    </Field>
                    <Field label="Qtd entregue">
                      <div className="flex gap-1">
                        <input type="number" style={inputStyle} value={pl.qtEntregue} onChange={(e) => onCampo(pl.id, "qtEntregue", e.target.value)} />
                      </div>
                    </Field>
                    <Field label="Data da venda">
                      <input type="date" style={inputStyle} value={pl.dataVenda} onChange={(e) => onCampo(pl.id, "dataVenda", e.target.value)} />
                    </Field>
                    <Field label="Valor Fabiana (R$)">
                      <input type="number" step="0.01" style={inputStyle} value={pl.valorFabiana} onChange={(e) => onCampo(pl.id, "valorFabiana", e.target.value)} />
                      <span style={{ fontSize: 10, color: TEXT_MUTED }}>É por emissão — conta no Painel Camisaria quando você emitir o pedido.</span>
                    </Field>
                    <Field label="Ativo">
                      <select
                        style={inputStyle}
                        value={pl.ativo ? "sim" : "nao"}
                        onChange={(e) => onCampo(pl.id, "ativo", e.target.value === "sim")}
                      >
                        <option value="sim">Sim</option>
                        <option value="nao">Não</option>
                      </select>
                    </Field>
                  </div>

                  <div className="mb-4 pb-4" style={{ borderBottom: `1px solid ${LINE}` }}>
                    <div className="fx-serif mb-2" style={{ fontSize: 13, fontWeight: 600, color: BRASS }}>
                      Venda do plano
                    </div>
                    <CampoPagamento
                      labelValor="Valor da venda (R$)"
                      labelPago="Recebido"
                      valor={pl.valorReceber}
                      statusPagamento={pl.statusPagamentoVenda}
                      onValor={(v) => onCampo(pl.id, "valorReceber", v)}
                      onStatus={(v) => onCampo(pl.id, "statusPagamentoVenda", v)}
                      dividido={pl.pagamentoDividido}
                      onToggleDividido={(v) => setPagamentoPlano(pl, { pagamentoDividido: v })}
                      valorEntrada={pl.valorEntrada}
                      statusEntrada={pl.statusEntrada}
                      onValorEntrada={(v) => setPagamentoPlano(pl, { valorEntrada: v })}
                      onStatusEntrada={(v) => setPagamentoPlano(pl, { statusEntrada: v })}
                      valorRestante={pl.valorRestante}
                      statusRestante={pl.statusRestante}
                      onValorRestante={(v) => setPagamentoPlano(pl, { valorRestante: v })}
                      onStatusRestante={(v) => setPagamentoPlano(pl, { statusRestante: v })}
                    />
                  </div>

                  <div className="fx-serif mb-2" style={{ fontSize: 13, fontWeight: 600, color: BRASS }}>
                    Medidas (cm)
                  </div>
                  <div className="grid gap-3 mb-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
                    {MEDIDA_LABELS.map((label) => {
                      const fin = finalDaMedida(label, pl.medidas[label]);
                      return (
                        <Field key={label} label={rotuloMedida(label)}>
                          <input type="number" step="0.5" style={inputStyle} value={pl.medidas[label]} onChange={(e) => onMedida(pl.id, label, e.target.value)} />
                          {fin !== null && (
                            <span className="fx-mono" style={{ fontSize: 11, color: BRASS }}>
                              final: {fin} cm
                            </span>
                          )}
                        </Field>
                      );
                    })}
                  </div>

                  <div className="fx-serif mb-2" style={{ fontSize: 13, fontWeight: 600, color: BRASS }}>
                    Características
                  </div>
                  <div className="grid gap-3 mb-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
                    {DESC_CAMPOS.map((campo) => (
                      <CampoDescricao key={campo.label} campo={campo} valor={pl.descricao[campo.label]} onChange={(v) => onDescricao(pl.id, campo.label, v)} />
                    ))}
                  </div>

                  <div className="flex items-center justify-between mb-1">
                    <div className="fx-serif" style={{ fontSize: 13, fontWeight: 600, color: BRASS }}>
                      Tecido
                    </div>
                    <button type="button" onClick={() => onAddTecido(pl.id)} style={{ color: BRASS, fontSize: 12, fontWeight: 600 }}>
                      + adicionar item
                    </button>
                  </div>
                  {(pl.tecidos || []).length === 0 && (
                    <div style={{ fontSize: 12, color: TEXT_MUTED }} className="mb-2">
                      Nenhum tecido lançado ainda.
                    </div>
                  )}
                  <datalist id="lista-fornecedores">
                    {FORNECEDORES_TECIDO.map((f) => (
                      <option key={f} value={f} />
                    ))}
                  </datalist>
                  {(pl.tecidos || []).map((t, i) => (
                    <div key={i} className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-2 pb-2 items-center" style={{ borderBottom: `1px solid ${LINE}` }}>
                      <div className="flex items-center gap-1.5">
                        <input style={inputStyle} placeholder="Código" value={t.codigo} onChange={(e) => onTecido(pl.id, i, "codigo", e.target.value)} />
                        {t.emitido && <Pill text="✓ emitido" style={{ bg: "#DCEBDD", fg: "#2C6E31" }} />}
                      </div>
                      <input
                        style={{ ...inputStyle, background: BRASS_SOFT }}
                        list="lista-fornecedores"
                        placeholder="Fornecedor (interno)"
                        value={t.fornecedor || ""}
                        onChange={(e) => onTecido(pl.id, i, "fornecedor", e.target.value)}
                      />
                      <input type="number" style={inputStyle} placeholder="Qtd" value={t.qtd} onChange={(e) => onTecido(pl.id, i, "qtd", e.target.value)} />
                      <input style={inputStyle} placeholder="Observação" value={t.numero} onChange={(e) => onTecido(pl.id, i, "numero", e.target.value)} />
                      <button
                        type="button"
                        onClick={() => onTecido(pl.id, i, "comprado", !t.comprado)}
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
                  ))}

                  <Field label="Observações">
                    <textarea style={{ ...inputStyle, minHeight: 70 }} value={pl.observacoes} onChange={(e) => onCampo(pl.id, "observacoes", e.target.value)} />
                  </Field>
                </div>
              )}
            </div>
          );
        })}
      </Card>
    </div>
  );
}
