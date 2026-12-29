import React from "react";
import { META_PRODUCAO_COSTUREIRA } from "../lib/constants";
import { comprometidoCostureiraNoMes, nivelMetaProducao } from "../lib/helpers";

const VERDE = "#2C6E31";
const VERDE_BG = "#DCEBDD";
const AMARELO = "#8A6A0C";
const AMARELO_BG = "#FCEFC7";
const VERMELHO = "#9C4A1E";
const VERMELHO_BG = "#F6E3D9";

const ESTILO_NIVEL = {
  tranquilo: { bg: VERDE_BG, fg: VERDE },
  atencao: { bg: AMARELO_BG, fg: AMARELO },
  estourado: { bg: VERMELHO_BG, fg: VERMELHO },
};

// Aviso de capacidade produtiva da costureira — só pro controle do Tales
// (pedido dele, 28/12/2026: "importante que isso fica somente pro meu
// controle, somente pro meu login"). Nunca renderizar isso num lugar que
// a própria costureira acesse (ShellCostureira não importa esse
// componente, nem deve passar a importar).
export function metaProducaoCostureira(pedidos, costureira, mes, quantidadeExtra = 0) {
  const meta = META_PRODUCAO_COSTUREIRA[costureira] || 0;
  const comprometido = comprometidoCostureiraNoMes(pedidos, costureira, mes) + (parseFloat(quantidadeExtra) || 0);
  const nivel = nivelMetaProducao(comprometido, meta);
  const percentual = meta > 0 ? Math.round((comprometido / meta) * 100) : 0;
  return { meta, comprometido, nivel, percentual };
}

export default function AvisoMetaCostureira({ pedidos, costureira, mes, quantidadeExtra = 0 }) {
  const { meta, comprometido, nivel, percentual } = metaProducaoCostureira(pedidos, costureira, mes, quantidadeExtra);
  if (!(meta > 0)) return null;
  const estilo = ESTILO_NIVEL[nivel] || ESTILO_NIVEL.tranquilo;
  return (
    <span
      className="fx-mono"
      title={`Meta de ${costureira}: ${meta} camisas/mês`}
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
      {comprometido}/{meta} camisas comprometidas este mês ({percentual}%){nivel === "estourado" ? " — estourou a meta" : ""}
    </span>
  );
}
