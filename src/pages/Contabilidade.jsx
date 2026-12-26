import React, { useMemo, useState } from "react";
import { BookText, ChevronLeft, ChevronRight, Info, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { Card, Empty, PageTitle, StatCard } from "../components/ui";
import FaturamentoPorMes from "../components/FaturamentoPorMes";
import { BRASS, CATEGORIAS_DESPESA, INK, LINE, TEXT_MUTED, TIPOS_SAIDA_SEM_VENDA, inputStyle } from "../lib/constants";
import { brl, fmtData, hojeISO, statusPedidoSemVenda } from "../lib/helpers";

const VERDE = "#2C6E31";
const VERMELHO = "#9C4A1E";
const MESES_LONGO = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

function mesAnteriorDe(mesStr) {
  const [ano, mes] = mesStr.split("-").map(Number);
  const d = new Date(ano, mes - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function mesSeguinteDe(mesStr) {
  const [ano, mes] = mesStr.split("-").map(Number);
  const d = new Date(ano, mes, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function nomeDoMes(mesStr) {
  const [ano, mes] = mesStr.split("-").map(Number);
  return `${MESES_LONGO[mes - 1]} de ${ano}`;
}

function totalDespesa(d) {
  return (parseFloat(d.valor) || 0) + (parseFloat(d.frete) || 0);
}

// Sem acento e minúsculo, pra "fabi" achar "Fabiana" e "Ícaro" achar "icaro"
// mesmo com a grafia inconsistente que às vezes é digitada.
function normalizarBusca(s) {
  return (s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

export default function Contabilidade({ pedidos, pecas, planos = [], pedidosSapatos, despesas, onAtualizarDespesa, irParaPedido, irParaPeca, irParaPlano }) {
  const mesRealAtual = hojeISO().slice(0, 7);
  const [mesSelecionado, setMesSelecionado] = useState(mesRealAtual);
  const ehMesAtual = mesSelecionado === mesRealAtual;
  const [buscaPessoa, setBuscaPessoa] = useState("");

  // Janela de 3 meses (mesSelecionado + 2 anteriores) em vez de mês
  // único — útil enquanto meses mais antigos ainda têm dado incompleto
  // (ex: pedido marcado "Recebido" antes de existir data de
  // recebimento, ou vindo da migração do Excel). Não corrige dado
  // faltando, só evita que ele suma de um recorte de 1 mês só.
  const [modoTrimestre, setModoTrimestre] = useState(false);
  const mesInicioPeriodo = modoTrimestre ? mesAnteriorDe(mesAnteriorDe(mesSelecionado)) : mesSelecionado;
  const rotuloPeriodo = modoTrimestre ? `${nomeDoMes(mesInicioPeriodo)} a ${nomeDoMes(mesSelecionado)}` : nomeDoMes(mesSelecionado);

  // Livro-caixa: só entra o que já tem data de quando o dinheiro
  // realmente entrou/saiu (regime de caixa) — nada de "vendido" ou
  // "a vencer". Despesa já tinha data_pagamento; receita (pedidos/peças)
  // ganhou data_recebimento agora (schema_v84) especialmente pra isso.
  const despesasPagasDoMes = useMemo(
    () =>
      (despesas || []).filter(
        (d) => d.status === "Pago" && d.dataPagamento && d.dataPagamento.slice(0, 7) >= mesInicioPeriodo && d.dataPagamento.slice(0, 7) <= mesSelecionado
      ),
    [despesas, mesInicioPeriodo, mesSelecionado]
  );
  const recebidosCamisariaDoMes = useMemo(
    () =>
      (pedidos || []).filter(
        (p) => p.aReceber?.statusPagamento === "Recebido" && p.dataRecebimento && p.dataRecebimento.slice(0, 7) >= mesInicioPeriodo && p.dataRecebimento.slice(0, 7) <= mesSelecionado
      ),
    [pedidos, mesInicioPeriodo, mesSelecionado]
  );
  const recebidosAlfaiatariaDoMes = useMemo(
    () =>
      (pecas || []).filter(
        (p) => p.statusPagamentoVenda === "Recebido" && p.dataRecebimento && p.dataRecebimento.slice(0, 7) >= mesInicioPeriodo && p.dataRecebimento.slice(0, 7) <= mesSelecionado
      ),
    [pecas, mesInicioPeriodo, mesSelecionado]
  );
  // Venda de Plano de Assinatura já tem o mesmo campo dataRecebimento —
  // entra no livro-caixa quando de fato caiu na conta (não na venda).
  const recebidosPlanosDoMes = useMemo(
    () =>
      (planos || []).filter(
        (pl) => pl.statusPagamentoVenda === "Recebido" && pl.dataRecebimento && pl.dataRecebimento.slice(0, 7) >= mesInicioPeriodo && pl.dataRecebimento.slice(0, 7) <= mesSelecionado
      ),
    [planos, mesInicioPeriodo, mesSelecionado]
  );

  const totalDespesasPagas = despesasPagasDoMes.reduce((s, d) => s + totalDespesa(d), 0);
  const totalRecebidoCamisaria = recebidosCamisariaDoMes.reduce((s, p) => s + (parseFloat(p.aReceber.valor) || 0), 0);
  const totalRecebidoAlfaiataria = recebidosAlfaiatariaDoMes.reduce((s, p) => s + (parseFloat(p.valorVenda) || 0), 0);
  const totalRecebidoPlanos = recebidosPlanosDoMes.reduce((s, pl) => s + (parseFloat(pl.valorReceber) || 0), 0);
  const totalRecebido = totalRecebidoCamisaria + totalRecebidoAlfaiataria + totalRecebidoPlanos;
  const saldoDoMes = totalRecebido - totalDespesasPagas;

  // Faturamento do mês (competência — vendido, pago ou não) só como
  // referência ao lado do que já é caixa de verdade — mesma fórmula do DRE.
  // Plano de Assinatura conta pela data da VENDA (dataVenda), valor cheio,
  // no mês em que foi vendido — decisão do Tales (26/12/2026).
  const receitaPlanosCompetencia = useMemo(
    () =>
      (planos || [])
        .filter((pl) => pl.dataVenda && pl.dataVenda.slice(0, 7) >= mesInicioPeriodo && pl.dataVenda.slice(0, 7) <= mesSelecionado)
        .reduce((s, pl) => s + (parseFloat(pl.valorReceber) || 0), 0),
    [planos, mesInicioPeriodo, mesSelecionado]
  );
  const faturamentoDoMes = useMemo(() => {
    const pedidosMes = (pedidos || []).filter(
      (p) => !statusPedidoSemVenda(p.status) && (p.dataPedido || "").slice(0, 7) >= mesInicioPeriodo && (p.dataPedido || "").slice(0, 7) <= mesSelecionado
    );
    const pecasMes = (pecas || []).filter(
      (p) => !TIPOS_SAIDA_SEM_VENDA.includes(p.tipoSaida) && (p.dataPedido || "").slice(0, 7) >= mesInicioPeriodo && (p.dataPedido || "").slice(0, 7) <= mesSelecionado
    );
    return (
      pedidosMes.reduce((s, p) => s + (parseFloat(p.aReceber?.valor) || 0), 0) +
      pecasMes.reduce((s, p) => s + (parseFloat(p.valorVenda) || 0), 0) +
      receitaPlanosCompetencia
    );
  }, [pedidos, pecas, mesInicioPeriodo, mesSelecionado, receitaPlanosCompetencia]);

  // Guarda a lista de despesas de cada categoria, não só a soma — é o
  // que permite abrir "o que tem dentro desse Outros de R$X" direto na
  // tela, sem precisar me perguntar toda vez.
  const despesasPorCategoria = useMemo(() => {
    const mapa = new Map();
    despesasPagasDoMes.forEach((d) => {
      const cat = d.categoria || "Sem categoria";
      if (!mapa.has(cat)) mapa.set(cat, { total: 0, itens: [] });
      const bucket = mapa.get(cat);
      bucket.total += totalDespesa(d);
      bucket.itens.push(d);
    });
    return [...mapa.entries()]
      .map(([categoria, { total, itens }]) => ({
        categoria,
        total,
        itens: [...itens].sort((a, b) => b.dataPagamento.localeCompare(a.dataPagamento)),
      }))
      .sort((a, b) => b.total - a.total);
  }, [despesasPagasDoMes]);

  // Filtra por fornecedor/descrição (ex: "fabi" pra achar só os
  // lançamentos dela, mesmo estando ora como "Fabi" ora "Fabiana") — pra
  // dar pra conferir o total pago a uma pessoa contra o extrato bancário
  // sem precisar somar na mão linha por linha.
  const buscaNormalizada = normalizarBusca(buscaPessoa);
  const despesasPorCategoriaFiltrado = useMemo(() => {
    if (!buscaNormalizada) return despesasPorCategoria;
    return despesasPorCategoria
      .map(({ categoria, itens }) => {
        const itensFiltrados = itens.filter((d) => normalizarBusca(d.fornecedor || d.descricao).includes(buscaNormalizada));
        return { categoria, itens: itensFiltrados, total: itensFiltrados.reduce((s, d) => s + totalDespesa(d), 0) };
      })
      .filter(({ itens }) => itens.length > 0);
  }, [despesasPorCategoria, buscaNormalizada]);

  const totalFiltrado = useMemo(
    () => despesasPorCategoriaFiltrado.reduce((s, { total }) => s + total, 0),
    [despesasPorCategoriaFiltrado]
  );
  const qtdFiltrada = useMemo(
    () => despesasPorCategoriaFiltrado.reduce((s, { itens }) => s + itens.length, 0),
    [despesasPorCategoriaFiltrado]
  );

  // Agrupado por data — é o formato que dá pra comparar linha a linha
  // com o extrato bancário (que também é um lançamento por dia), em vez
  // de ter que somar os R$120 avulsos na mão pra bater com o total do dia.
  const totalPorDataFiltrado = useMemo(() => {
    if (!buscaNormalizada) return [];
    const mapa = new Map();
    despesasPorCategoriaFiltrado.forEach(({ itens }) => {
      itens.forEach((d) => {
        mapa.set(d.dataPagamento, (mapa.get(d.dataPagamento) || 0) + totalDespesa(d));
      });
    });
    return [...mapa.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [despesasPorCategoriaFiltrado, buscaNormalizada]);

  const livroDoMes = useMemo(() => {
    const linhas = [
      ...despesasPagasDoMes.map((d) => ({
        data: d.dataPagamento,
        descricao: d.fornecedor || d.descricao,
        tipo: d.categoria || "Despesa",
        valor: -totalDespesa(d),
        onClick: null,
      })),
      ...recebidosCamisariaDoMes.map((p) => ({
        data: p.dataRecebimento,
        descricao: p.cliente,
        tipo: "Camisaria",
        valor: parseFloat(p.aReceber.valor) || 0,
        onClick: () => irParaPedido && irParaPedido(p.id),
      })),
      ...recebidosAlfaiatariaDoMes.map((p) => ({
        data: p.dataRecebimento,
        descricao: p.cliente,
        tipo: "Alfaiataria",
        valor: parseFloat(p.valorVenda) || 0,
        onClick: () => irParaPeca && irParaPeca(p.id),
      })),
      ...recebidosPlanosDoMes.map((pl) => ({
        data: pl.dataRecebimento,
        descricao: pl.cliente,
        tipo: "Plano de Assinatura",
        valor: parseFloat(pl.valorReceber) || 0,
        onClick: () => irParaPlano && irParaPlano(pl.id),
      })),
    ];
    return linhas.sort((a, b) => b.data.localeCompare(a.data));
  }, [despesasPagasDoMes, recebidosCamisariaDoMes, recebidosAlfaiatariaDoMes, recebidosPlanosDoMes, irParaPedido, irParaPeca, irParaPlano]);

  return (
    <div>
      <PageTitle eyebrow="Financeiro — tudo num só lugar" title="Contabilidade" />

      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => setMesSelecionado(mesAnteriorDe(mesSelecionado))}
          className="flex items-center gap-1"
          style={{ background: "#EDEAE0", color: INK, padding: "7px 12px", borderRadius: 8, fontSize: 12, fontWeight: 600 }}
        >
          <ChevronLeft size={14} /> mês anterior
        </button>
        <div style={{ fontSize: 14, fontWeight: 700, minWidth: 160, textAlign: "center" }}>{nomeDoMes(mesSelecionado)}</div>
        <button
          onClick={() => setMesSelecionado(mesSeguinteDe(mesSelecionado))}
          disabled={ehMesAtual}
          className="flex items-center gap-1"
          style={{ background: "#EDEAE0", color: ehMesAtual ? TEXT_MUTED : INK, padding: "7px 12px", borderRadius: 8, fontSize: 12, fontWeight: 600, opacity: ehMesAtual ? 0.6 : 1 }}
        >
          mês seguinte <ChevronRight size={14} />
        </button>
        {!ehMesAtual && (
          <button onClick={() => setMesSelecionado(mesRealAtual)} style={{ color: BRASS, fontSize: 12, fontWeight: 600 }}>
            voltar pro mês atual
          </button>
        )}
        <button
          onClick={() => setModoTrimestre((v) => !v)}
          style={{
            background: modoTrimestre ? BRASS : "#EDEAE0",
            color: modoTrimestre ? "#FFF" : INK,
            padding: "7px 12px",
            borderRadius: 8,
            fontSize: 12,
            fontWeight: 600,
            marginLeft: "auto",
          }}
        >
          {modoTrimestre ? "✓ últimos 3 meses" : "ver últimos 3 meses"}
        </button>
      </div>
      {modoTrimestre && (
        <div style={{ fontSize: 11, color: TEXT_MUTED, marginTop: -18, marginBottom: 18 }}>
          Somando {rotuloPeriodo}. Útil pra meses mais antigos com dado incompleto (ex: recebimento sem data registrada) — não substitui corrigir o dado em si.
        </div>
      )}

      <div className="grid gap-4 mb-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        <StatCard label={`Receita recebida ${modoTrimestre ? "no período" : "no mês"}`} value={brl(totalRecebido)} icon={TrendingUp} accent={VERDE} />
        <StatCard label={`Despesas pagas ${modoTrimestre ? "no período" : "no mês"}`} value={brl(totalDespesasPagas)} icon={TrendingDown} accent={VERMELHO} />
        <StatCard label={`Saldo ${modoTrimestre ? "do período" : "do mês"} (caixa)`} value={brl(saldoDoMes)} icon={Wallet} accent={saldoDoMes >= 0 ? VERDE : VERMELHO} />
        <StatCard label={`Faturamento ${modoTrimestre ? "do período" : "do mês"} (vendido, pago ou não)`} value={brl(faturamentoDoMes)} icon={Wallet} />
      </div>
      {receitaPlanosCompetencia > 0 && (
        <div className="mb-2 p-3" style={{ background: "#F6E3D9", borderRadius: 8, fontSize: 12, color: VERMELHO }}>
          Do faturamento {modoTrimestre ? "do período" : "do mês"}, <strong>{brl(receitaPlanosCompetencia)}</strong> é
          de Plano de Assinatura vendido (mês da venda). Já recebido de verdade (caixa): {brl(totalRecebidoPlanos)}.
        </div>
      )}
      <div className="flex items-start gap-2 mb-6 p-3" style={{ background: "#F3EEDF", borderRadius: 8, fontSize: 12, color: TEXT_MUTED }}>
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          "Recebido"/"Pago" aqui é regime de caixa de verdade (data em que o pagamento foi confirmado no sistema), não
          data do pedido nem vencimento. A mão de obra do Ícaro (peças de alfaiataria) ainda não entra nesse total —
          ela é lançada direto na peça, sem virar despesa com data de pagamento (mesmo já feito pra Fabiana/Milena).
          Sapatos também ainda não tem controle de pagamento, só de status do pedido.
        </div>
      </div>

      <FaturamentoPorMes pedidos={pedidos} pecas={pecas} planos={planos} />

      <Card style={{ padding: 20 }} className="mb-6">
        <div className="fx-serif mb-3" style={{ fontSize: 15, fontWeight: 600 }}>
          Despesas por categoria — {rotuloPeriodo}
        </div>
        <div className="mb-3">
          <input
            style={inputStyle}
            placeholder="Buscar por pessoa/fornecedor/descrição (ex: fabi, zonzo, markbel)…"
            value={buscaPessoa}
            onChange={(e) => setBuscaPessoa(e.target.value)}
          />
          {buscaNormalizada && (
            <div style={{ fontSize: 12, color: TEXT_MUTED, marginTop: 6 }}>
              {qtdFiltrada} lançamento{qtdFiltrada !== 1 ? "s" : ""} encontrado{qtdFiltrada !== 1 ? "s" : ""} · total{" "}
              <strong style={{ color: VERMELHO }}>{brl(totalFiltrado)}</strong>
            </div>
          )}
          {totalPorDataFiltrado.length > 0 && (
            <div className="mt-2 p-3" style={{ background: "#F3EEDF", borderRadius: 8 }}>
              <div style={{ fontSize: 11, color: TEXT_MUTED, marginBottom: 6 }}>
                Total por dia (pra comparar linha a linha com o extrato bancário):
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {totalPorDataFiltrado.map(([data, total]) => (
                  <span key={data} className="fx-mono" style={{ fontSize: 12 }}>
                    {fmtData(data)}: <strong>{brl(total)}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
        {despesasPorCategoriaFiltrado.length === 0 ? (
          <Empty texto={buscaNormalizada ? "Nenhum lançamento encontrado com essa busca." : "Nenhuma despesa paga nesse mês."} />
        ) : (
          despesasPorCategoriaFiltrado.map(({ categoria, total, itens }, i) => (
            <details key={categoria} open={!!buscaNormalizada} style={{ borderBottom: i < despesasPorCategoriaFiltrado.length - 1 ? `1px solid ${LINE}` : "none" }}>
              <summary className="flex items-center justify-between py-1.5" style={{ fontSize: 13, cursor: "pointer" }}>
                <span style={{ fontWeight: i === 0 ? 700 : 500 }}>
                  {categoria} <span style={{ color: TEXT_MUTED, fontWeight: 400 }}>({itens.length})</span>
                </span>
                <span className="fx-mono" style={{ fontWeight: 700, color: VERMELHO }}>
                  {brl(total)}
                </span>
              </summary>
              <div className="pb-2 pl-3">
                {itens.map((d) => (
                  <div key={d.id} className="flex items-center justify-between gap-2 py-1 flex-wrap" style={{ fontSize: 12 }}>
                    <span style={{ color: TEXT_MUTED }}>
                      {fmtData(d.dataPagamento)} · {d.fornecedor || d.descricao}
                    </span>
                    <div className="flex items-center gap-2">
                      <select
                        style={{ ...inputStyle, padding: "3px 6px", fontSize: 11, width: 150 }}
                        value={d.categoria || ""}
                        onChange={(e) => onAtualizarDespesa && onAtualizarDespesa(d.id, { ...d, categoria: e.target.value })}
                      >
                        <option value="">— sem categoria —</option>
                        {CATEGORIAS_DESPESA.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <span className="fx-mono" style={{ whiteSpace: "nowrap" }}>
                        {brl(totalDespesa(d))}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </details>
          ))
        )}
      </Card>

      <Card style={{ padding: 20 }}>
        <div className="fx-serif mb-3 flex items-center gap-2" style={{ fontSize: 15, fontWeight: 600 }}>
          <BookText size={16} color={BRASS} /> Livro do mês — {rotuloPeriodo} ({livroDoMes.length})
        </div>
        {livroDoMes.length === 0 ? (
          <Empty texto="Nada confirmado (pago ou recebido) nesse mês ainda." />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr>
                  {["Data", "Descrição", "Tipo", "Valor"].map((h) => (
                    <th key={h} style={{ textAlign: "left", color: TEXT_MUTED, fontWeight: 600, fontSize: 11, padding: "0 10px 8px" }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {livroDoMes.map((l, i) => (
                  <tr
                    key={i}
                    onClick={l.onClick || undefined}
                    style={{ borderBottom: `1px solid ${LINE}`, cursor: l.onClick ? "pointer" : "default" }}
                  >
                    <td className="fx-mono" style={{ padding: "8px 10px", whiteSpace: "nowrap" }}>
                      {fmtData(l.data)}
                    </td>
                    <td style={{ padding: "8px 10px" }}>{l.descricao}</td>
                    <td style={{ padding: "8px 10px", color: TEXT_MUTED }}>{l.tipo}</td>
                    <td className="fx-mono" style={{ padding: "8px 10px", fontWeight: 700, color: l.valor >= 0 ? VERDE : VERMELHO, whiteSpace: "nowrap" }}>
                      {l.valor >= 0 ? "+ " : "− "}
                      {brl(Math.abs(l.valor))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
