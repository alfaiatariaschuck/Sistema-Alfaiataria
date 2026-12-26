import React, { useMemo, useState } from "react";
import { Card } from "./ui";
import { BRASS, COR_CATEGORIA_B, INK, LINE, TIPOS_SAIDA_SEM_VENDA, TEXT_MUTED } from "../lib/constants";
import { brl, statusPedidoSemVenda } from "../lib/helpers";

// Mesma paleta camisaria/alfaiataria do gráfico "Peças vendidas por ano"
// em Clientes.jsx — consistência entre os gráficos do sistema.
const AZUL = "#2A78D6";
const LARANJA_PLANO = "#9C4A1E";
const ALTURA_GRAFICO = 150;
const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

function rotuloMes(chave) {
  const [ano, mes] = chave.split("-");
  return `${MESES[parseInt(mes, 10) - 1]}/${ano.slice(2)}`;
}

// Faturamento bruto lançado no mês (não é caixa recebido — isso já tem
// seção própria de "Projeção"). Doação e pedidos emitidos de plano saem
// da conta (mesmo critério do Relatório — não são venda nova), mas a
// venda do PLANO em si entra, no mês da venda (dataVenda) — valor cheio,
// linha própria — decisão do Tales (26/12/2026).
function calcularFaturamentoPorMes(pedidos, pecas, planos) {
  const mapa = new Map();
  function bucket(mes) {
    if (!mapa.has(mes)) mapa.set(mes, { camisaria: 0, alfaiataria: 0, planos: 0 });
    return mapa.get(mes);
  }
  pedidos.forEach((p) => {
    if (statusPedidoSemVenda(p.status) || p.origemPlanoId || !p.dataPedido) return;
    const valor = parseFloat(p.aReceber?.valor) || 0;
    if (!valor) return;
    bucket(p.dataPedido.slice(0, 7)).camisaria += valor;
  });
  (pecas || []).forEach((p) => {
    if (TIPOS_SAIDA_SEM_VENDA.includes(p.tipoSaida) || !p.dataPedido) return;
    const valor = parseFloat(p.valorVenda) || 0;
    if (!valor) return;
    bucket(p.dataPedido.slice(0, 7)).alfaiataria += valor;
  });
  (planos || []).forEach((pl) => {
    if (!pl.dataVenda) return;
    const valor = parseFloat(pl.valorReceber) || 0;
    if (!valor) return;
    bucket(pl.dataVenda.slice(0, 7)).planos += valor;
  });
  return [...mapa.entries()]
    .map(([mes, v]) => ({ mes, ...v, total: v.camisaria + v.alfaiataria + v.planos }))
    .sort((a, b) => a.mes.localeCompare(b.mes))
    .slice(-12);
}

export default function FaturamentoPorMes({ pedidos, pecas, planos = [] }) {
  const dados = useMemo(() => calcularFaturamentoPorMes(pedidos, pecas, planos), [pedidos, pecas, planos]);
  const [hover, setHover] = useState(null);
  const maxTotal = Math.max(1, ...dados.map((d) => d.total));

  if (dados.length === 0) return null;

  return (
    <Card style={{ padding: 20 }} className="mb-6">
      <div className="flex items-center justify-between mb-1 flex-wrap gap-2">
        <div className="fx-serif" style={{ fontSize: 15, fontWeight: 600 }}>
          Faturamento por mês
        </div>
        <div className="flex items-center gap-3" style={{ fontSize: 11, color: TEXT_MUTED }}>
          <span className="flex items-center gap-1.5">
            <span style={{ width: 9, height: 9, borderRadius: 2, background: AZUL, display: "inline-block" }} /> Camisaria
          </span>
          <span className="flex items-center gap-1.5">
            <span style={{ width: 9, height: 9, borderRadius: 2, background: COR_CATEGORIA_B, display: "inline-block" }} /> Alfaiataria
          </span>
          <span className="flex items-center gap-1.5">
            <span style={{ width: 9, height: 9, borderRadius: 2, background: LARANJA_PLANO, display: "inline-block" }} /> Plano de Assinatura
          </span>
        </div>
      </div>
      <div style={{ fontSize: 11, color: TEXT_MUTED, marginBottom: 20 }}>
        Últimos 12 meses, valor de venda lançado (não é caixa recebido) — exclui Doação e o pedido emitido de um
        Plano de Assinatura (sem isso duplicaria a venda do plano, já contada no mês em que ele foi vendido).
      </div>

      <div className="flex items-end gap-2 md:gap-4" style={{ minHeight: ALTURA_GRAFICO + 50 }}>
        {dados.map((d) => {
          const alturaTotal = (d.total / maxTotal) * ALTURA_GRAFICO;
          const alturaAlfaiataria = d.total > 0 ? (d.alfaiataria / d.total) * alturaTotal : 0;
          const alturaPlanos = d.total > 0 ? (d.planos / d.total) * alturaTotal : 0;
          const alturaCamisaria = alturaTotal - alturaAlfaiataria - alturaPlanos;
          const emFoco = hover === d.mes;
          return (
            <div
              key={d.mes}
              className="flex flex-col items-center"
              style={{ flex: 1, minWidth: 30, position: "relative" }}
              onMouseEnter={() => setHover(d.mes)}
              onMouseLeave={() => setHover(null)}
            >
              {emFoco && (
                <div
                  style={{
                    position: "absolute",
                    bottom: alturaTotal + 34,
                    background: INK,
                    color: "#FFF",
                    padding: "7px 11px",
                    borderRadius: 6,
                    fontSize: 11,
                    whiteSpace: "nowrap",
                    zIndex: 10,
                    boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
                  }}
                >
                  {rotuloMes(d.mes)}: {brl(d.total)} · Camisaria {brl(d.camisaria)} · Alfaiataria {brl(d.alfaiataria)}
                  {d.planos > 0 && <> · Plano de Assinatura {brl(d.planos)}</>}
                </div>
              )}
              <div className="fx-mono" style={{ fontSize: 12, fontWeight: 700, color: emFoco ? BRASS : INK, marginBottom: 6 }}>
                {brl(d.total)}
              </div>
              <div className="flex flex-col justify-end w-full" style={{ height: ALTURA_GRAFICO, maxWidth: 44, margin: "0 auto" }}>
                {alturaPlanos > 0 && (
                  <div
                    style={{
                      height: Math.max(alturaPlanos, 3),
                      background: LARANJA_PLANO,
                      borderRadius: "4px 4px 0 0",
                      marginBottom: alturaAlfaiataria > 0 || alturaCamisaria > 0 ? 2 : 0,
                      opacity: emFoco ? 1 : 0.9,
                    }}
                  />
                )}
                {alturaAlfaiataria > 0 && (
                  <div
                    style={{
                      height: Math.max(alturaAlfaiataria, 3),
                      background: COR_CATEGORIA_B,
                      borderRadius: alturaPlanos > 0 ? "0 0 0 0" : "4px 4px 0 0",
                      marginBottom: alturaCamisaria > 0 ? 2 : 0,
                      opacity: emFoco ? 1 : 0.9,
                    }}
                  />
                )}
                {alturaCamisaria > 0 && (
                  <div
                    style={{
                      height: Math.max(alturaCamisaria, 3),
                      background: AZUL,
                      borderRadius: alturaAlfaiataria > 0 || alturaPlanos > 0 ? "0 0 0 0" : "4px 4px 0 0",
                      opacity: emFoco ? 1 : 0.9,
                    }}
                  />
                )}
              </div>
              <div className="fx-mono" style={{ fontSize: 11, color: TEXT_MUTED, marginTop: 8 }}>
                {rotuloMes(d.mes)}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 pt-4" style={{ borderTop: `1px solid ${LINE}`, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead>
            <tr style={{ color: TEXT_MUTED }}>
              <th style={{ textAlign: "left", padding: "4px 8px", fontWeight: 600 }}>Mês</th>
              <th style={{ textAlign: "right", padding: "4px 8px", fontWeight: 600 }}>Camisaria</th>
              <th style={{ textAlign: "right", padding: "4px 8px", fontWeight: 600 }}>Alfaiataria</th>
              <th style={{ textAlign: "right", padding: "4px 8px", fontWeight: 600 }}>Plano de Assinatura</th>
              <th style={{ textAlign: "right", padding: "4px 8px", fontWeight: 600 }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {dados.map((d) => (
              <tr key={d.mes} className="fx-mono" style={{ borderTop: `1px solid ${LINE}` }}>
                <td style={{ padding: "5px 8px" }}>{rotuloMes(d.mes)}</td>
                <td style={{ padding: "5px 8px", textAlign: "right" }}>{brl(d.camisaria)}</td>
                <td style={{ padding: "5px 8px", textAlign: "right" }}>{brl(d.alfaiataria)}</td>
                <td style={{ padding: "5px 8px", textAlign: "right" }}>{brl(d.planos)}</td>
                <td style={{ padding: "5px 8px", textAlign: "right", fontWeight: 700 }}>{brl(d.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
