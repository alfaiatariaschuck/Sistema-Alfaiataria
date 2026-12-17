import React, { useState } from "react";
import { AlertTriangle, CalendarClock, ChevronRight, Lock, Search, Unlock } from "lucide-react";
import { Card, Empty, PageTitle, Pill } from "../components/ui";
import { FiltroStatusMulti } from "../components/FiltroStatusMulti";
import { LINE, STATUS, STATUS_STYLE, STATUS_TECIDO, TEXT_MUTED, inputStyle } from "../lib/constants";
import { diasAte, fmtData, pedidoFechado, tipoSemVendaDoPedido } from "../lib/helpers";
import DetalhePedido from "./DetalhePedido";
import CronogramaImprimivel from "./CronogramaImprimivel";
import OutrasPendencias from "../components/OutrasPendencias";

const VERMELHO = "#9C4A1E";
const DIAS_LIMITE = 50;
const STATUS_ATIVOS = STATUS.filter((s) => !pedidoFechado(s));

// "há 2h", "há 3 dias" etc. — pro aviso de quando a costureira mexeu
// na etapa de um pedido.
function tempoDesde(isoDataHora) {
  if (!isoDataHora) return "";
  const minutos = Math.max(0, Math.round((Date.now() - new Date(isoDataHora).getTime()) / 60000));
  if (minutos < 1) return "agora mesmo";
  if (minutos < 60) return `há ${minutos} min`;
  const horas = Math.round(minutos / 60);
  if (horas < 24) return `há ${horas}h`;
  const dias = Math.round(horas / 24);
  return `há ${dias} dia${dias > 1 ? "s" : ""}`;
}

export default function Pedidos({ pedidos, selecionado, setSelecionado, titulo = "Pedidos", nomeCronograma = "Tales", incluirEntregues = false, ...acoes }) {
  const [busca, setBusca] = useState("");
  const [statusFiltro, setStatusFiltro] = useState(new Set());
  const [mostrarCronograma, setMostrarCronograma] = useState(false);
  const [marcandoTodos, setMarcandoTodos] = useState(false);
  const [liberandoTodos, setLiberandoTodos] = useState(false);
  const opcoesStatus = incluirEntregues ? STATUS : STATUS_ATIVOS;

  // Pedidos entregues saem daqui — ficam no histórico da aba Entregues.
  // Doação sai junto: já foi entregue de verdade (só não gerou receita),
  // então não é produção pendente — ficava presa aqui pra sempre antes
  // dessa correção. Exceção: telas que precisam ver TODOS os pedidos de
  // uma pessoa (ex: "Pedidos Deivid") passam incluirEntregues, senão um
  // pedido já entregue/doado simplesmente "sumia" dessa visão específica.
  const filtrados = pedidos
    .filter((p) => incluirEntregues || !pedidoFechado(p.status))
    .filter((p) => {
      const bateBusca = p.cliente.toLowerCase().includes(busca.toLowerCase());
      const bateStatus = statusFiltro.size === 0 || statusFiltro.has(p.status);
      return bateBusca && bateStatus;
    })
    .sort((a, b) => (a.dataPedido || "").localeCompare(b.dataPedido || ""));

  const atual = pedidos.find((p) => p.id === selecionado);

  if (atual) {
    return <DetalhePedido pedido={atual} onVoltar={() => setSelecionado(null)} {...acoes} />;
  }

  // Reflete o filtro atual — útil pra estatística rápida, ex: filtrar só
  // "Doação" e já ver quantos pedidos e quantas camisas foram doadas.
  const totalCamisasFiltradas = filtrados.reduce((s, p) => s + (parseFloat(p.quantidade) || 0), 0);

  // Cronograma pra Fabi: TODOS os pedidos em aberto (não só o que está
  // filtrado na tela), do mais antigo (mais urgente) pro mais novo —
  // Doação sai da lista porque não é produção pendente de verdade.
  const pedidosAbertos = pedidos
    .filter((p) => !pedidoFechado(p.status))
    .sort((a, b) => (a.dataPedido || "").localeCompare(b.dataPedido || ""));

  // Status de tecido é campo novo e manual — todo pedido antigo nasce
  // "aguardando" (nunca foi definido), então sem essa limpeza única a
  // tela toda vinha laranja e o aviso perdia o sentido. Marca de uma vez
  // só o que já está com tecido na real, aí só os pedidos que realmente
  // faltam continuam sinalizados.
  const naoCompletosFiltrados = filtrados.filter((p) => p.statusTecido !== "completo" && !pedidoFechado(p.status));

  async function marcarTecidoEmTodosFiltrados() {
    if (naoCompletosFiltrados.length === 0) return;
    const ok = window.confirm(
      `Marcar tecido completo pros ${naoCompletosFiltrados.length} pedido(s) filtrados na tela? Use só pros que já têm tecido de verdade — os que realmente faltam, deixe sem marcar.`
    );
    if (!ok) return;
    setMarcandoTodos(true);
    try {
      for (const p of naoCompletosFiltrados) {
        await acoes.onCampo(p.id, "statusTecido", "completo");
      }
    } finally {
      setMarcandoTodos(false);
    }
  }

  // Liberar em lote pro login da costureira — pedido do Tales
  // (28/11/2026): em vez de abrir pedido por pedido pra clicar em
  // "Liberar para produção", libera todos os filtrados na tela de uma
  // vez. Só os que ainda estão bloqueados entram na conta.
  const naoLiberadosFiltrados = filtrados.filter((p) => !p.liberadoProducao && !pedidoFechado(p.status));

  async function liberarTodosFiltrados() {
    if (naoLiberadosFiltrados.length === 0) return;
    const ok = window.confirm(
      `Liberar ${naoLiberadosFiltrados.length} pedido(s) filtrados na tela pro login da costureira? Ela passa a enxergar esses pedidos imediatamente.`
    );
    if (!ok) return;
    setLiberandoTodos(true);
    try {
      for (const p of naoLiberadosFiltrados) {
        await acoes.onCampo(p.id, "liberadoProducao", true);
      }
    } finally {
      setLiberandoTodos(false);
    }
  }

  return (
    <div>
      <PageTitle eyebrow={`${filtrados.length} pedido(s) · ${totalCamisasFiltradas} camisa(s)`} title={titulo} />
      <OutrasPendencias pedidos={pedidos} onSelecionar={setSelecionado} />
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="flex items-center gap-2" style={{ ...inputStyle, maxWidth: 360, padding: "6px 10px" }}>
          <Search size={14} color={TEXT_MUTED} />
          <input
            placeholder="Buscar cliente…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            style={{ border: "none", outline: "none", background: "transparent", width: "100%", fontSize: 14 }}
          />
        </div>
        <button
          onClick={() => setMostrarCronograma(true)}
          className="flex items-center gap-2"
          style={{ background: "transparent", border: "1px solid #DAD7D0", color: "#15161A", padding: "8px 14px", borderRadius: 8, fontWeight: 600, fontSize: 13 }}
        >
          <CalendarClock size={15} /> Cronograma {nomeCronograma}
        </button>
        {naoCompletosFiltrados.length > 0 && (
          <button
            onClick={marcarTecidoEmTodosFiltrados}
            disabled={marcandoTodos}
            className="flex items-center gap-2"
            style={{
              background: "transparent",
              border: `1px solid #8A6A0C`,
              color: "#8A6A0C",
              padding: "8px 14px",
              borderRadius: 8,
              fontWeight: 600,
              fontSize: 13,
              opacity: marcandoTodos ? 0.6 : 1,
            }}
          >
            {marcandoTodos ? "Marcando…" : `Já tenho tecido destes (${naoCompletosFiltrados.length})`}
          </button>
        )}
        {naoLiberadosFiltrados.length > 0 && (
          <button
            onClick={liberarTodosFiltrados}
            disabled={liberandoTodos}
            className="flex items-center gap-2"
            style={{
              background: "transparent",
              border: `1px solid #2C6E31`,
              color: "#2C6E31",
              padding: "8px 14px",
              borderRadius: 8,
              fontWeight: 600,
              fontSize: 13,
              opacity: liberandoTodos ? 0.6 : 1,
            }}
          >
            {liberandoTodos ? "Liberando…" : `Liberar p/ produção (${naoLiberadosFiltrados.length})`}
          </button>
        )}
      </div>
      <div className="mb-4">
        <FiltroStatusMulti opcoes={opcoesStatus} estilos={STATUS_STYLE} selecionados={statusFiltro} onChange={setStatusFiltro} />
      </div>

      {mostrarCronograma && <CronogramaImprimivel itens={pedidosAbertos} onFechar={() => setMostrarCronograma(false)} />}

      <Card>
        {filtrados.length === 0 && (
          <div className="p-6">
            <Empty texto="Nenhum pedido encontrado." />
          </div>
        )}
        {filtrados.map((p, i) => {
          const diasAberto = p.dataPedido ? -diasAte(p.dataPedido) : 0;
          const atrasado40 = diasAberto > DIAS_LIMITE && !pedidoFechado(p.status);
          const naoEnviado = !p.enviadoFabi;
          const tecido = STATUS_TECIDO.find((s) => s.valor === (p.statusTecido || "aguardando")) || STATUS_TECIDO[0];
          return (
          <div
            key={p.id}
            role="button"
            tabIndex={0}
            onClick={() => setSelecionado(p.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelecionado(p.id);
              }
            }}
            className="w-full flex items-center justify-between px-5 py-3.5 text-left cursor-pointer"
            style={{
              borderBottom: i < filtrados.length - 1 ? `1px solid ${LINE}` : "none",
              background: p.urgente ? "#FF8A80" : naoEnviado ? "#F6E3D9" : tecido.bg,
            }}
          >
            <div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    acoes.onCampo(p.id, "urgente", !p.urgente);
                  }}
                  title={p.urgente ? "Urgente — clique pra desmarcar" : "Marcar como urgente"}
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: 3,
                    background: p.urgente ? VERMELHO : "transparent",
                    border: `1.5px solid ${p.urgente ? VERMELHO : TEXT_MUTED}`,
                    flexShrink: 0,
                  }}
                />
                {atrasado40 && (
                  <span title={`${diasAberto} dias desde o pedido — mais de ${DIAS_LIMITE} dias sem entregar`} style={{ color: VERMELHO }}>
                    <AlertTriangle size={14} />
                  </span>
                )}
                <span style={{ fontWeight: 600, fontSize: 14, color: atrasado40 ? VERMELHO : undefined }}>{p.cliente || "Sem nome"}</span>
                {p.recompra && (
                  <span style={{ color: "#A9793E", fontSize: 12 }} title="Cliente recompra">
                    ↻
                  </span>
                )}
                {tipoSemVendaDoPedido(p) && (
                  <Pill
                    text={tipoSemVendaDoPedido(p) === "Doação" ? "🎁 Doação" : "Uso pessoal"}
                    style={{ bg: "#F6E3D9", fg: "#9C4A1E" }}
                  />
                )}
                {naoEnviado && <Pill text="📨 Não enviado" style={{ bg: "#DCE4EE", fg: "#2E4A6B" }} />}
                {p.statusAtualizadoCostureiraEm && (
                  <span title={`${p.costureira || "Costureira"} mudou a etapa ${tempoDesde(p.statusAtualizadoCostureiraEm)}`}>
                    <Pill
                      text={`🔔 ${p.costureira || "Costureira"} mexeu ${tempoDesde(p.statusAtualizadoCostureiraEm)}`}
                      style={{ bg: "#FCEFC7", fg: "#8A6A0C" }}
                    />
                  </span>
                )}
              </div>
              <div style={{ fontSize: 12, color: TEXT_MUTED }}>Pedido {fmtData(p.dataPedido)}</div>
            </div>
            <div className="flex items-center gap-3">
              <span className="fx-mono" style={{ fontSize: 12, color: TEXT_MUTED }}>
                {parseFloat(p.quantidade) || 0} un · entregue {parseFloat(p.qtEntregue) || 0} · saldo{" "}
                {Math.max(0, (parseFloat(p.quantidade) || 0) - (parseFloat(p.qtEntregue) || 0))}
              </span>
              <Pill
                text={`${diasAberto}d em produção`}
                style={{ bg: atrasado40 ? "#F6E3D9" : "#EDEAE0", fg: atrasado40 ? VERMELHO : TEXT_MUTED }}
              />
              <select
                value={p.statusTecido || "aguardando"}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => {
                  e.stopPropagation();
                  acoes.onCampo(p.id, "statusTecido", e.target.value);
                }}
                title="Status do tecido — marque manualmente"
                style={{
                  padding: "6px 10px",
                  borderRadius: 6,
                  border: "none",
                  background: tecido.bg === "transparent" ? "#EDEAE0" : tecido.bg,
                  color: tecido.fg,
                  fontWeight: 600,
                  fontSize: 12,
                  flexShrink: 0,
                }}
              >
                {STATUS_TECIDO.map((s) => (
                  <option key={s.valor} value={s.valor}>
                    {s.label}
                  </option>
                ))}
              </select>
              <Pill text={p.status} style={STATUS_STYLE[p.status]} />
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  acoes.onCampo(p.id, "liberadoProducao", !p.liberadoProducao);
                }}
                title={p.liberadoProducao ? `Liberado pra ${p.costureira || "Fabiana"} — clique pra trancar` : "Bloqueado — clique pra liberar pra produção"}
                style={{
                  background: p.liberadoProducao ? "#DCEBDD" : "#EDEAE0",
                  color: p.liberadoProducao ? "#2C6E31" : TEXT_MUTED,
                  padding: 6,
                  borderRadius: 6,
                  flexShrink: 0,
                }}
              >
                {p.liberadoProducao ? <Unlock size={14} /> : <Lock size={14} />}
              </button>
              <ChevronRight size={16} color={TEXT_MUTED} />
            </div>
          </div>
          );
        })}
      </Card>
    </div>
  );
}
