import React, { useMemo, useState } from "react";
import { AlertTriangle, ArrowDown, ArrowUp, ChevronDown, ChevronUp, PartyPopper, Pause, Play } from "lucide-react";
import { Empty, Pill } from "./ui";
import { BRASS, INK, LINE, STATUS_ALFAIATARIA, TEXT_MUTED, inputStyle } from "../lib/constants";
import { diasAte, diasProducaoReal, fmtData, previsaoEfetivaDe, previsaoEstimada, statusEvento, statusParaEtapa } from "../lib/helpers";

const VERMELHO = "#9C4A1E";
const VERDE = "#2C6E31";

const SITUACOES = ["Aguardando", "Em Produção", "Pausado"];

const COLUNAS = [
  { chave: "nome", label: "Cliente" },
  { chave: "tipoPeca", label: "Peça" },
  { chave: "percentual", label: "%" },
  { chave: "diasFila", label: "Dias fila" },
  { chave: "diasProducao", label: "Dias prod." },
];

// Tabela compartilhada entre a tela do dono (Controle de Produção,
// edição completa) e a tela do Ícaro (edição restrita) — mesma "cara"
// nos dois lados, só muda o que cada um pode mexer.
export default function TabelaControleProducao({
  pecas,
  podeEditarAtribuicao,
  podeEditarResponsavel,
  responsaveisConhecidos,
  onCampo,
  onAbrir,
  onMarcarInicio,
  onPausar,
  onRetomar,
  onDesfazerInicio,
  onReordenar,
  mediaDiasPorTipo,
  previsoesFila,
}) {
  const [ordenarPor, setOrdenarPor] = useState(null);
  const [ordemDesc, setOrdemDesc] = useState(false);

  const enriquecidas = useMemo(
    () =>
      pecas.map((p) => {
        const estimativa = p.dataInicioProducao
          ? previsaoEstimada(p, mediaDiasPorTipo?.(p.tipoPeca))
          : previsoesFila?.get(p.id) || null;
        const previsaoEfetiva = previsaoEfetivaDe(p, estimativa);
        return {
          ...p,
          percentual: statusParaEtapa("alfaiataria", p.status).percentual,
          diasFila: p.dataPedido ? -diasAte(p.dataPedido) : 0,
          diasProducao: diasProducaoReal(p),
          previsaoEstimada: !p.previsaoManual ? estimativa : null,
          previsaoEfetiva,
          statusEvento: statusEvento({ ...p, previsaoEfetiva }),
        };
      }),
    [pecas, mediaDiasPorTipo, previsoesFila]
  );

  const ordenadas = useMemo(() => {
    if (!ordenarPor) {
      // Ordem manual (definida pelo dono, arrastando pra cima/baixo) —
      // vale igual pra quem vê como dono e pro login do Ícaro,
      // independente de qualquer coluna clicada. Peça sem ordem definida
      // ainda (nunca movida) cai no fim, pela fila normal (mais antiga primeiro).
      return [...enriquecidas].sort((a, b) => {
        if (a.ordemProducao == null && b.ordemProducao == null) return b.diasFila - a.diasFila;
        if (a.ordemProducao == null) return 1;
        if (b.ordemProducao == null) return -1;
        return a.ordemProducao - b.ordemProducao;
      });
    }
    return [...enriquecidas].sort((a, b) => {
      let av = a[ordenarPor];
      let bv = b[ordenarPor];
      if (ordenarPor === "nome") {
        av = a.cliente.toLowerCase();
        bv = b.cliente.toLowerCase();
      } else {
        av = av === null ? -1 : av;
        bv = bv === null ? -1 : bv;
      }
      if (av < bv) return ordemDesc ? 1 : -1;
      if (av > bv) return ordemDesc ? -1 : 1;
      return 0;
    });
  }, [enriquecidas, ordenarPor, ordemDesc]);

  // Agrupa peças lançadas juntas (mesmo grupoPedidoId — ver Quantidade no
  // Pedido Alfaiataria) em blocos visuais, só quando ficam consecutivas na
  // ordenação atual — não muda a ordenação/o "mover" de lugar nenhum, só
  // agrupa visualmente o que já está lado a lado.
  const blocos = useMemo(() => {
    const grupos = [];
    ordenadas.forEach((p) => {
      const chave = p.grupoPedidoId || p.id;
      const ultimo = grupos[grupos.length - 1];
      if (ultimo && ultimo.chave === chave) {
        ultimo.itens.push(p);
      } else {
        grupos.push({ chave, itens: [p] });
      }
    });
    return grupos;
  }, [ordenadas]);

  function ordenarPorColuna(coluna) {
    if (ordenarPor === coluna) {
      setOrdemDesc((v) => !v);
    } else {
      setOrdenarPor(coluna);
      setOrdemDesc(coluna === "percentual");
    }
  }

  // Move uma peça pra cima/baixo na ordem manual — só faz sentido
  // enquanto nenhuma coluna estiver ordenando por cima (senão a posição
  // na tela não bate com a ordem manual de verdade).
  function mover(pecaId, direcao) {
    const idx = ordenadas.findIndex((p) => p.id === pecaId);
    const novoIdx = idx + direcao;
    if (idx === -1 || novoIdx < 0 || novoIdx >= ordenadas.length) return;
    const nova = [...ordenadas];
    [nova[idx], nova[novoIdx]] = [nova[novoIdx], nova[idx]];
    onReordenar?.(nova.map((p) => p.id));
  }

  return (
    <div style={{ overflowX: "auto" }}>
      {podeEditarAtribuicao && onReordenar && ordenarPor && (
        <div className="flex items-center gap-2 px-3 py-2" style={{ fontSize: 11, color: TEXT_MUTED, borderBottom: `1px solid ${LINE}` }}>
          Ordenando por coluna — as setas de mover ficam escondidas até você voltar pra ordem manual.
          <button onClick={() => setOrdenarPor(null)} style={{ color: BRASS, fontWeight: 600 }}>
            voltar pra ordem manual
          </button>
        </div>
      )}
      <table style={{ minWidth: "100%", borderCollapse: "collapse", fontSize: 13 }}>
        <thead>
          <tr style={{ borderBottom: `1px solid ${LINE}`, background: "#F7F4EC" }}>
            <th style={{ padding: "10px 12px", fontWeight: 600, fontSize: 11, color: TEXT_MUTED }}>Nº</th>
            {COLUNAS.map((col) => (
              <th
                key={col.chave}
                onClick={() => ordenarPorColuna(col.chave)}
                style={{ textAlign: "left", padding: "10px 12px", fontWeight: 600, fontSize: 11, color: TEXT_MUTED, textTransform: "uppercase", whiteSpace: "nowrap", cursor: "pointer" }}
              >
                <span className="inline-flex items-center gap-1">
                  {col.label}
                  {ordenarPor === col.chave && (ordemDesc ? <ArrowDown size={11} /> : <ArrowUp size={11} />)}
                </span>
              </th>
            ))}
            {["Prioridade", "Responsável", "Situação", "Etapa", "Início/Pausa", "Obs."].map((h) => (
              <th key={h} style={{ textAlign: "left", padding: "10px 12px", fontWeight: 600, fontSize: 11, color: TEXT_MUTED, textTransform: "uppercase", whiteSpace: "nowrap" }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(() => {
            let i = 0; // índice no "ordenadas" plano — mantém mover()/arrows idênticos a antes, mesmo agrupado
            return blocos.map((bloco) => {
              const agrupado = bloco.itens.length > 1;
              const linhas = [];

              if (agrupado) {
                const primeiro = bloco.itens[0];
                linhas.push(
                  <tr key={`grupo-${bloco.chave}`} style={{ borderBottom: `1px solid ${LINE}` }}>
                    <td style={{ padding: "12px 12px 4px", color: TEXT_MUTED }}>{i + 1}</td>
                    <td colSpan={11} style={{ padding: "12px 12px 4px" }}>
                      <span style={{ fontWeight: 600 }}>{primeiro.cliente || "Sem nome"}</span>
                      <span
                        className="fx-mono"
                        style={{ fontSize: 10, fontWeight: 700, color: BRASS, background: "#DDE2E7", padding: "2px 7px", borderRadius: 10, marginLeft: 8 }}
                      >
                        {bloco.itens.length} itens
                      </span>
                    </td>
                  </tr>
                );
              }

              bloco.itens.forEach((p) => {
                const idxAtual = i;
                i += 1;
                const hoje = new Date().toISOString().slice(0, 10);
                const daqui7dias = new Date();
                daqui7dias.setDate(daqui7dias.getDate() + 7);
                const limiteRisco = daqui7dias.toISOString().slice(0, 10);
                const atrasado = p.status !== "Entregue" && p.previsaoEfetiva && p.previsaoEfetiva < hoje;
                const emRisco = p.status !== "Entregue" && !atrasado && p.previsaoEfetiva && p.previsaoEfetiva <= limiteRisco;
                const pausado = p.situacao === "Pausado";
                const corLinhaEvento = p.statusEvento === "risco" ? "#FCEFC7" : undefined;
                linhas.push(
                  <tr key={p.id} style={{ borderBottom: `1px solid ${LINE}`, background: corLinhaEvento }} className="fx-row-hover">
                    <td style={{ padding: "12px", color: TEXT_MUTED }}>
                      {agrupado ? null : podeEditarAtribuicao && onReordenar && !ordenarPor ? (
                        <div className="flex items-center gap-1">
                          <span>{idxAtual + 1}</span>
                          <div className="flex flex-col">
                            <button onClick={() => mover(p.id, -1)} disabled={idxAtual === 0} style={{ color: idxAtual === 0 ? "#C9C2B0" : BRASS, lineHeight: 0 }} title="Mover pra cima">
                              <ChevronUp size={13} />
                            </button>
                            <button onClick={() => mover(p.id, 1)} disabled={idxAtual === ordenadas.length - 1} style={{ color: idxAtual === ordenadas.length - 1 ? "#C9C2B0" : BRASS, lineHeight: 0 }} title="Mover pra baixo">
                              <ChevronDown size={13} />
                            </button>
                          </div>
                        </div>
                      ) : (
                        idxAtual + 1
                      )}
                    </td>
                    <td onClick={() => onAbrir && onAbrir(p.id)} style={{ padding: "12px", cursor: onAbrir ? "pointer" : "default", whiteSpace: "nowrap" }}>
                      {agrupado ? (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            paddingLeft: 16,
                            borderLeft: `1px solid ${LINE}`,
                            marginLeft: 4,
                            color: INK,
                          }}
                        >
                          {p.tipoPeca}
                        </span>
                      ) : (
                        <>
                          <div className="flex items-center gap-1.5">
                            <span style={{ fontWeight: 600 }}>{p.cliente || "Sem nome"}</span>
                            <div
                              title={`${p.percentual}% concluído — ${statusParaEtapa("alfaiataria", p.status).label}`}
                              style={{ background: LINE, borderRadius: 3, height: 6, width: 56, flexShrink: 0 }}
                            >
                              <div style={{ width: `${p.percentual}%`, background: BRASS, height: 6, borderRadius: 3 }} />
                            </div>
                            {p.dataLimiteEvento && (
                              <span
                                className="flex items-center gap-1"
                                title={`Data limite (evento): ${fmtData(p.dataLimiteEvento)}`}
                                style={{
                                  fontSize: 10,
                                  fontWeight: 700,
                                  color: p.statusEvento === "atrasado" ? VERMELHO : p.statusEvento === "risco" ? "#8A6A0C" : TEXT_MUTED,
                                }}
                              >
                                <PartyPopper size={11} /> {fmtData(p.dataLimiteEvento)}
                              </span>
                            )}
                          </div>
                          {p.previsaoEfetiva && (
                            <div
                              style={{ fontSize: 10, color: atrasado ? VERMELHO : emRisco ? "#8A6A0C" : TEXT_MUTED, fontWeight: atrasado || emRisco ? 600 : 400 }}
                              title={p.previsaoManual ? "Previsão definida manualmente" : "Estimativa — acompanha a fila/equipe automaticamente"}
                            >
                              {p.previsaoManual ? "prev." : "~ prev."} {fmtData(p.previsaoEfetiva)}
                            </div>
                          )}
                        </>
                      )}
                    </td>
                    <td style={{ padding: "12px", whiteSpace: "nowrap" }}>{agrupado ? null : p.tipoPeca}</td>
                    <td className="fx-mono" style={{ padding: "12px", color: BRASS, fontWeight: 700 }}>
                      {p.percentual}%
                    </td>
                    <td className="fx-mono" style={{ padding: "12px", color: TEXT_MUTED, whiteSpace: "nowrap" }} title="Desde o dia que fechou o cliente — inclui espera na fila">
                      {p.diasFila}d
                    </td>
                    <td className="fx-mono" style={{ padding: "12px", color: pausado ? BRASS : TEXT_MUTED, whiteSpace: "nowrap" }} title="Desde o início real da produção, descontando pausas">
                      {p.diasProducao === null ? "—" : `${p.diasProducao}d`}
                    </td>
                    <td style={{ padding: "12px", whiteSpace: "nowrap" }}>
                      {podeEditarAtribuicao ? (
                        <select
                          style={{ ...inputStyle, fontSize: 12, padding: "6px 8px", width: 96 }}
                          value={p.prioridade}
                          onChange={(e) => onCampo(p.id, "prioridade", e.target.value)}
                        >
                          <option>Normal</option>
                          <option>Alta</option>
                        </select>
                      ) : (
                        <Pill text={p.prioridade} style={p.prioridade === "Alta" ? { bg: "#F6E3D9", fg: VERMELHO } : { bg: "#EDEAE0", fg: TEXT_MUTED }} />
                      )}
                    </td>
                    <td style={{ padding: "12px", whiteSpace: "nowrap" }}>
                      {podeEditarAtribuicao || podeEditarResponsavel ? (
                        <>
                          <input
                            style={{ ...inputStyle, fontSize: 12, padding: "6px 8px", width: 130 }}
                            list="lista-responsaveis-producao"
                            value={p.responsavel}
                            onChange={(e) => onCampo(p.id, "responsavel", e.target.value)}
                            placeholder="—"
                          />
                          <datalist id="lista-responsaveis-producao">
                            {(responsaveisConhecidos || []).map((r) => (
                              <option key={r} value={r} />
                            ))}
                          </datalist>
                        </>
                      ) : (
                        <span style={{ color: TEXT_MUTED }}>{p.responsavel || "—"}</span>
                      )}
                    </td>
                    <td style={{ padding: "12px", whiteSpace: "nowrap" }}>
                      {p.status === "Entregue" ? (
                        <Pill text="Entregue" style={{ bg: "#DCEBDD", fg: VERDE }} />
                      ) : atrasado ? (
                        <span className="flex items-center gap-1" style={{ color: VERMELHO, fontWeight: 600, fontSize: 12 }}>
                          <AlertTriangle size={12} /> Atrasado
                        </span>
                      ) : (
                        <select
                          style={{ ...inputStyle, fontSize: 12, padding: "6px 8px", width: 132 }}
                          value={p.situacao}
                          onChange={(e) => onCampo(p.id, "situacao", e.target.value)}
                        >
                          {SITUACOES.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td style={{ padding: "12px", whiteSpace: "nowrap" }}>
                      <select
                        style={{ ...inputStyle, fontSize: 12, padding: "6px 8px", width: 158 }}
                        value={p.status}
                        onChange={(e) => onCampo(p.id, "status", e.target.value)}
                      >
                        {(podeEditarAtribuicao ? STATUS_ALFAIATARIA : STATUS_ALFAIATARIA.filter((s) => s !== "Entregue")).map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                    <td style={{ padding: "12px", whiteSpace: "nowrap" }}>
                      {p.status === "Entregue" ? (
                        <span style={{ fontSize: 11, color: TEXT_MUTED }}>{p.diasProducao !== null ? `${p.diasProducao}d de produção` : "—"}</span>
                      ) : !p.dataInicioProducao ? (
                        podeEditarAtribuicao ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="date"
                              onChange={(e) => e.target.value && onCampo(p.id, "dataInicioProducao", e.target.value)}
                              style={{ ...inputStyle, fontSize: 11, padding: "6px 8px", width: 124 }}
                              title="Já estava em produção? Coloque a data real de início aqui"
                            />
                            <button
                              onClick={() => onMarcarInicio(p.id)}
                              className="flex items-center gap-1"
                              style={{ background: "#EDEAE0", color: BRASS, padding: "6px 10px", borderRadius: 6, fontSize: 11, fontWeight: 600 }}
                            >
                              <Play size={11} /> Hoje
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => onMarcarInicio(p.id)}
                            className="flex items-center gap-1"
                            style={{ background: "#EDEAE0", color: BRASS, padding: "6px 10px", borderRadius: 6, fontSize: 11, fontWeight: 600 }}
                          >
                            <Play size={11} /> Início
                          </button>
                        )
                      ) : (
                        <div className="flex items-center gap-2 flex-wrap">
                          {podeEditarAtribuicao && (
                            <input
                              type="date"
                              value={p.dataInicioProducao}
                              onChange={(e) => e.target.value && onCampo(p.id, "dataInicioProducao", e.target.value)}
                              style={{ ...inputStyle, fontSize: 11, padding: "6px 8px", width: 124 }}
                              title="Corrigir data de início"
                            />
                          )}
                          {pausado ? (
                            <button
                              onClick={() => onRetomar(p.id)}
                              className="flex items-center gap-1"
                              style={{ background: "#DCEBDD", color: VERDE, padding: "6px 10px", borderRadius: 6, fontSize: 11, fontWeight: 600 }}
                            >
                              <Play size={11} /> Retomar
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                if (!podeEditarAtribuicao) return onPausar(p.id);
                                const nota = window.prompt("Motivo da pausa (opcional):", "");
                                if (nota !== null) onPausar(p.id, "outro", nota);
                              }}
                              className="flex items-center gap-1"
                              style={{ background: "#F6E3D9", color: VERMELHO, padding: "6px 10px", borderRadius: 6, fontSize: 11, fontWeight: 600 }}
                            >
                              <Pause size={11} /> Pausar
                            </button>
                          )}
                          {onDesfazerInicio && (
                            <button
                              onClick={() => onDesfazerInicio(p.id)}
                              title="Desfazer início (clicou por engano)"
                              style={{ color: TEXT_MUTED, fontSize: 10, textDecoration: "underline" }}
                            >
                              desfazer
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "12px", maxWidth: 170 }}>
                      {podeEditarAtribuicao ? (
                        <input
                          style={{ ...inputStyle, fontSize: 11, padding: "6px 8px", width: 160 }}
                          defaultValue={p.observacoes}
                          onBlur={(e) => onCampo(p.id, "observacoes", e.target.value)}
                          placeholder="Nota pro Ícaro…"
                        />
                      ) : (
                        <span style={{ fontSize: 11, color: TEXT_MUTED, display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={p.observacoes}>
                          {p.observacoes || "—"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              });

              return <React.Fragment key={bloco.chave}>{linhas}</React.Fragment>;
            });
          })()}
          {ordenadas.length === 0 && (
            <tr>
              <td colSpan={12} style={{ padding: 24 }}>
                <Empty texto="Nenhuma peça em produção." />
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
