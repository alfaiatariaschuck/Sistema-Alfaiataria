import React from "react";
import { META_PRODUCAO_COSTUREIRA } from "../lib/constants";
import { comprometidoCostureiraNoMes, fmtData, hojeISO, nivelMetaProducao, prazoMedioEntregaCostureira, somarDias } from "../lib/helpers";

const VERDE = "#2C6E31";
const VERDE_BG = "#DCEBDD";
const AMARELO = "#8A6A0C";
const AMARELO_BG = "#FCEFC7";
const VERMELHO = "#9C4A1E";
const VERMELHO_BG = "#F6E3D9";
const TEXT_MUTED = "#6E7883";

const ESTILO_NIVEL = {
  tranquilo: { bg: VERDE_BG, fg: VERDE },
  atencao: { bg: AMARELO_BG, fg: AMARELO },
  estourado: { bg: VERMELHO_BG, fg: VERMELHO },
};

// Aviso de capacidade de ENTREGA da costureira — não é o que ela produziu,
// é o que o Tales já VENDEU e atribuiu pra ela no mês (comprometidoCostureiraNoMes
// soma pela data do pedido/venda, não pela produção). Pedido dele
// (29/12/2026): "não é camisas produzidas por ela, e sim camisas vendidas
// por mim" — se ele vende 80 e a capacidade dela é 70, sobra 10 de
// backlog, e é isso que esse aviso precisa deixar claro. Só pro controle
// dele (pedido de 28/12: "fica somente pro meu login") — nunca
// renderizar num lugar que a própria costureira acesse (ShellCostureira
// não importa esse componente, nem deve passar a importar).
export function metaProducaoCostureira(pedidos, costureira, mes, quantidadeExtra = 0) {
  const meta = META_PRODUCAO_COSTUREIRA[costureira] || 0;
  const vendido = comprometidoCostureiraNoMes(pedidos, costureira, mes) + (parseFloat(quantidadeExtra) || 0);
  const nivel = nivelMetaProducao(vendido, meta);
  const percentual = meta > 0 ? Math.round((vendido / meta) * 100) : 0;
  const backlog = Math.max(0, vendido - meta);
  const prazo = prazoMedioEntregaCostureira(pedidos, costureira, meta);
  return { meta, vendido, nivel, percentual, backlog, prazo };
}

export default function AvisoMetaCostureira({ pedidos, costureira, mes, quantidadeExtra = 0 }) {
  const { meta, vendido, nivel, percentual, backlog, prazo } = metaProducaoCostureira(pedidos, costureira, mes, quantidadeExtra);
  if (!(meta > 0)) return null;
  const estilo = ESTILO_NIVEL[nivel] || ESTILO_NIVEL.tranquilo;
  return (
    <div>
      <span
        className="fx-mono"
        title={`Capacidade de entrega de ${costureira}: ${meta} camisas/mês`}
        style={{
          display: "inline-block",
          background: estilo.bg,
          color: estilo.fg,
          fontSize: 11,
          fontWeight: 700,
          padding: "3px 10px",
          borderRadius: 2,
          whiteSpace: "nowrap",
        }}
      >
        {vendido}/{meta} camisas vendidas pra {costureira} este mês ({percentual}%)
        {nivel === "estourado" ? ` — ${backlog} de backlog pro mês seguinte` : ""}
      </span>
      {prazo && prazo.saldo > 0 && (
        <div className="fx-mono" style={{ fontSize: 10.5, color: TEXT_MUTED, marginTop: 3 }}>
          Fila pendente: {prazo.saldo} camisa(s) · no ritmo da meta, prazo médio pra zerar ~{prazo.dias}d (até{" "}
          {fmtData(somarDias(hojeISO(), prazo.dias))})
        </div>
      )}
    </div>
  );
}
