import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  FileText,
  LogOut,
  PackageCheck,
  Pencil,
  Printer,
  Ruler,
  Search,
  Shirt,
  Timer,
  X,
} from "lucide-react";
import { useAuth } from "./contexts/AuthContext";
import { usePedidosCostureira } from "./hooks/usePedidosCostureira";
import { useProvadorTecidos } from "./hooks/useProvadorTecidos";
import { BRASS, CANVAS, DESC_CAMPOS, INK, LINE, MEDIDA_LABELS, STATUS, STATUS_STYLE, STATUS_TECIDO, TEXT_MUTED, inputStyle, rotuloMedida } from "./lib/constants";
import { diasAte, fmtData, tipoSemVendaDoPedido } from "./lib/helpers";
import { imprimirComNome } from "./lib/imprimirFicha";
import { Card, Empty, Pill, StatCard } from "./components/ui";
import FichaPedidoVisual from "./components/FichaPedidoVisual";

const VERMELHO = "#9C4A1E";
const DIAS_LIMITE = 50;

// Mesma ficha que o Tales manda pra ela imprimir/salvar em PDF —
// ela pediu pra ver e imprimir exatamente esse formato, não um resumo
// diferente. Sem Pix recebido (informação de pagamento) e sem as
// opções de WhatsApp, que não fazem sentido aqui: ela não vai mandar
// a ficha pra si mesma.
function FichaOverlay({ pedido, nomeCosteira, onFechar }) {
  return createPortal(
    <div className="ficha-overlay" style={{ position: "fixed", inset: 0, background: "rgba(22,33,46,0.6)", zIndex: 50, overflow: "auto" }}>
      <div className="no-print flex justify-end gap-2" style={{ maxWidth: 720, margin: "0 auto", padding: "16px 16px 0" }}>
        <button
          onClick={() => imprimirComNome(`Ficha - ${pedido.cliente || "cliente"}`)}
          className="flex items-center gap-2"
          style={{ background: "#15161A", color: "#FFF", padding: "9px 16px", borderRadius: 8, fontWeight: 600, fontSize: 13 }}
        >
          <Printer size={15} /> Salvar como PDF
        </button>
        <button
          onClick={onFechar}
          style={{ background: "transparent", border: `1px solid #DAD7D0`, color: "#15161A", padding: "9px 16px", borderRadius: 8, fontWeight: 600, fontSize: 13 }}
        >
          <X size={14} className="inline mr-1" /> Fechar
        </button>
      </div>
      <FichaPedidoVisual pedido={pedido} nomeCosteira={nomeCosteira} mostrarPix={false} />
    </div>,
    document.body
  );
}

// Ela produz, não entrega nem cobra — essas etapas ficam de fora da
// lista (mesmo princípio já usado pro Ícaro em ShellProducao: quem
// marca "Entregue" é sempre o Tales).
const STATUS_COSTUREIRA = STATUS.filter((s) => !s.startsWith("Entregue") && s !== "Doação");

// Mesmas características por camisa já lançadas pelo Tales — aqui só
// leitura (quem define é a ficha do pedido, não a produção).
function CaracteristicasTecido({ tecido }) {
  const itens = DESC_CAMPOS.map((c) => (tecido[c.campo] ? `${c.label}: ${tecido[c.campo]}` : null)).filter(Boolean);
  if (itens.length === 0) return <div style={{ fontSize: 11, color: TEXT_MUTED }}>Sem características lançadas.</div>;
  return (
    <div className="grid gap-1" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
      {itens.map((texto, i) => (
        <div key={i} className="fx-mono" style={{ fontSize: 11.5, color: INK }}>
          {texto}
        </div>
      ))}
    </div>
  );
}

function ResumoMedidas({ medidas }) {
  const campos = MEDIDA_LABELS.filter((l) => medidas?.[l]);
  if (campos.length === 0) return <div style={{ fontSize: 11, color: TEXT_MUTED }}>Sem medidas lançadas ainda.</div>;
  return (
    <div className="grid gap-1" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))" }}>
      {campos.map((l) => (
        <div key={l} className="fx-mono" style={{ fontSize: 11.5, color: TEXT_MUTED }}>
          {rotuloMedida(l)}: <strong style={{ color: INK }}>{medidas[l]} cm</strong>
        </div>
      ))}
    </div>
  );
}

function EditorMedidas({ medidas, onAlterar }) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))" }}>
      {MEDIDA_LABELS.map((l) => (
        <div key={l}>
          <div style={{ fontSize: 10, color: TEXT_MUTED, marginBottom: 2 }}>{rotuloMedida(l)}</div>
          <input style={{ ...inputStyle, padding: "5px 8px", fontSize: 12 }} defaultValue={medidas?.[l] || ""} onBlur={(e) => onAlterar(l, e.target.value)} />
        </div>
      ))}
    </div>
  );
}

// Linha compacta da lista — igual à tela de Pedidos do Tales (pedido
// dele, 28/11/2026: "importante aparecer pra ela exatamente isso"),
// uma linha por pedido, pra não virar uma rolagem gigante quando tiver
// muitos liberados. Clique abre o detalhe completo; o status do
// tecido tem dropdown próprio porque é ela quem confere na mesa dela.
function LinhaPedido({ pedido: p, onAbrir, onAtualizarStatusTecido }) {
  const tecidoInfo = STATUS_TECIDO.find((s) => s.valor === p.statusTecido) || STATUS_TECIDO[0];
  const diasAberto = p.dataPedido ? -diasAte(p.dataPedido) : 0;
  const atrasado = diasAberto > DIAS_LIMITE;
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onAbrir}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onAbrir();
        }
      }}
      className="w-full flex items-center justify-between px-5 py-3.5 text-left cursor-pointer flex-wrap gap-2"
      style={{ borderBottom: `1px solid ${LINE}` }}
    >
      <div>
        <div className="flex items-center gap-1.5">
          {atrasado && (
            <span title={`${diasAberto} dias desde o pedido — mais de ${DIAS_LIMITE} dias sem entregar`} style={{ color: VERMELHO }}>
              <AlertTriangle size={14} />
            </span>
          )}
          <span style={{ fontWeight: 600, fontSize: 14, color: atrasado ? VERMELHO : undefined }}>{p.cliente || "Sem nome"}</span>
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
        </div>
        <div style={{ fontSize: 12, color: TEXT_MUTED }}>Pedido {fmtData(p.dataPedido)}</div>
      </div>
      <div className="flex items-center gap-3">
        <span className="fx-mono" style={{ fontSize: 12, color: TEXT_MUTED }}>
          {parseFloat(p.quantidade) || 0} un · entregue {parseFloat(p.qtEntregue) || 0} · saldo{" "}
          {Math.max(0, (parseFloat(p.quantidade) || 0) - (parseFloat(p.qtEntregue) || 0))}
        </span>
        <Pill text={`${diasAberto}d em produção`} style={{ bg: atrasado ? "#F6E3D9" : "#EDEAE0", fg: atrasado ? VERMELHO : TEXT_MUTED }} />
        <select
          value={p.statusTecido || "aguardando"}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => {
            e.stopPropagation();
            onAtualizarStatusTecido(p.id, e.target.value);
          }}
          title="Status do tecido — marque quando conferir"
          style={{
            padding: "6px 10px",
            borderRadius: 6,
            border: "none",
            background: tecidoInfo.bg === "transparent" ? "#EDEAE0" : tecidoInfo.bg,
            color: tecidoInfo.fg,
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
        <ChevronRight size={16} color={TEXT_MUTED} />
      </div>
    </div>
  );
}

// Detalhe completo de um pedido — tudo que antes vinha sempre aberto
// no card da lista, agora só aparece depois de clicar num pedido.
function DetalhePedidoCostureira({ pedido: p, onVoltar, onAtualizarStatus, onAtualizarObservacao, onAtualizarMedida, onVerFicha }) {
  const [editandoMedidas, setEditandoMedidas] = useState(false);
  return (
    <div>
      <button onClick={onVoltar} className="flex items-center gap-1.5 mb-4" style={{ color: BRASS, fontSize: 13, fontWeight: 600 }}>
        <ArrowLeft size={15} /> Voltar pra lista
      </button>
      <Card style={{ padding: 18 }}>
        <div className="flex items-center justify-between mb-1 flex-wrap gap-2">
          <span style={{ fontWeight: 600, fontSize: 16 }}>{p.cliente || "Sem nome"}</span>
          <Pill text={p.status} style={STATUS_STYLE[p.status]} />
        </div>
        <div style={{ fontSize: 12, color: TEXT_MUTED }} className="mb-3">
          Pedido {fmtData(p.dataPedido)} · Qtd {p.quantidade}
          {p.previsaoEntrega ? ` · Entrega prevista ${fmtData(p.previsaoEntrega)}` : ""}
        </div>

        <div className="mb-3">
          <div style={{ fontSize: 11, color: TEXT_MUTED, marginBottom: 4 }}>Etapa</div>
          <select style={inputStyle} value={p.status} onChange={(e) => onAtualizarStatus(p.id, e.target.value)}>
            {STATUS_COSTUREIRA.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>

        <button
          onClick={onVerFicha}
          className="w-full flex items-center gap-1.5 py-1.5 mb-2"
          style={{ borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}`, color: BRASS, fontSize: 12, fontWeight: 600 }}
        >
          <FileText size={14} /> Ver ficha do pedido
        </button>

        <div className="mb-2">
          <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Tecido e características</div>
          {p.tecidos.length === 0 && <div style={{ fontSize: 11, color: TEXT_MUTED }}>Nenhum tecido lançado ainda.</div>}
          {p.tecidos.map((t, i) => (
            <div key={i} className="mb-2 pb-2" style={{ borderBottom: i < p.tecidos.length - 1 ? `1px solid ${LINE}` : "none" }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 2 }}>
                {t.codigo || "—"} · Qtd {t.qtd}
                {t.numero ? ` · ${t.numero}` : ""}
              </div>
              <CaracteristicasTecido tecido={t} />
            </div>
          ))}
        </div>

        {p.observacoes && (
          <div className="mb-3 p-3" style={{ background: "#F3EEDF", borderRadius: 6, fontSize: 12 }}>
            <strong>Nota do Tales:</strong> {p.observacoes}
          </div>
        )}

        <div className="pt-3" style={{ borderTop: `1px solid ${LINE}` }}>
          <div className="flex items-center justify-between mb-1">
            <div style={{ fontSize: 11, fontWeight: 600, color: TEXT_MUTED }}>Medidas</div>
            <button onClick={() => setEditandoMedidas((v) => !v)} className="flex items-center gap-1" style={{ color: BRASS, fontSize: 11, fontWeight: 600 }}>
              {editandoMedidas ? (
                <>
                  <Check size={12} /> Concluir edição
                </>
              ) : (
                <>
                  <Pencil size={12} /> Editar medidas
                </>
              )}
            </button>
          </div>
          {editandoMedidas ? (
            <EditorMedidas medidas={p.medidas} onAlterar={(label, valor) => onAtualizarMedida(p.id, label, valor)} />
          ) : (
            <ResumoMedidas medidas={p.medidas} />
          )}
          <div className="mt-3">
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Sua observação</div>
            <textarea
              style={{ ...inputStyle, minHeight: 70 }}
              placeholder="Escreva aqui — o Tales vê essa nota no pedido dele"
              defaultValue={p.observacoesCostureira}
              onBlur={(e) => onAtualizarObservacao(p.id, e.target.value)}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}

// App enxuto pra costureira: só os pedidos de camisa JÁ LIBERADOS pelo
// Tales, e só os dela — nada de valor, pagamento, dado de outra
// costureira, comparação de desempenho ou número consolidado do
// negócio. Ela avança o status de produção, corrige medida se
// precisar, e escreve a observação dela — o resto (preço, quem mais
// trabalha aqui, quanto a Schuck fatura) nunca chega nessa tela.
export default function ShellCostureira() {
  const { sair, perfil } = useAuth();
  const { pedidos, loading, erro, atualizarStatus, atualizarStatusTecido, atualizarObservacao, atualizarMedida } = usePedidosCostureira();
  const { tecidos: tecidosProvador, adicionar: adicionarTecidoProvador, atualizar: atualizarTecidoProvador, remover: removerTecidoProvador } = useProvadorTecidos();
  const [pagina, setPagina] = useState("pedidos");
  const [busca, setBusca] = useState("");
  const [selecionado, setSelecionado] = useState(null);
  const [pedidoFicha, setPedidoFicha] = useState(null);

  // Provador de Tecidos como "cola" visual — pedido do Tales
  // (28/11/2026): ela precisa ver como é cada colarinho/punho/etc. na
  // hora de costurar, não só o nome escrito na ficha. Mesma ponte já
  // usada no Shell do dono e no do Deivid: o iframe fala por
  // postMessage pra ler/gravar o mostruário compartilhado no Supabase.
  const provadorStateRef = useRef(null);
  provadorStateRef.current = {
    tecidos: tecidosProvador,
    adicionar: adicionarTecidoProvador,
    atualizar: atualizarTecidoProvador,
    remover: removerTecidoProvador,
  };
  useEffect(() => {
    async function onMensagemProvador(e) {
      if (e.origin !== window.location.origin) return;
      const m = e.data;
      if (!m || typeof m !== "object" || m.source !== "provador-schuck") return;
      if (m.type === "provador:ping") {
        try {
          e.source.postMessage({ source: "sistema-alfaiataria", type: "provador:pong" }, "*");
        } catch {
          // iframe fechado/trocado entre o ping e a resposta — sem problema
        }
        return;
      }
      const reply = (extra) => {
        try {
          e.source.postMessage({ source: "sistema-alfaiataria", type: m.type + ":result", reqId: m.reqId, ...extra }, "*");
        } catch {
          // idem
        }
      };
      const st = provadorStateRef.current;
      try {
        if (m.type === "provador:list") reply({ fabrics: st.tecidos });
        else if (m.type === "provador:add") reply({ fabric: await st.adicionar(m.payload) });
        else if (m.type === "provador:update") {
          await st.atualizar(m.payload.id, m.payload.patch);
          reply({});
        } else if (m.type === "provador:remove") {
          await st.remover(m.payload.id);
          reply({});
        }
      } catch (err) {
        reply({ error: err?.message || "erro desconhecido" });
      }
    }
    window.addEventListener("message", onMensagemProvador);
    return () => window.removeEventListener("message", onMensagemProvador);
  }, []);

  const todosAbertos = useMemo(() => pedidos.filter((p) => !p.status.startsWith("Entregue") && p.status !== "Doação"), [pedidos]);

  const abertos = useMemo(
    () =>
      todosAbertos
        .filter((p) => p.cliente.toLowerCase().includes(busca.toLowerCase()))
        .sort((a, b) => (a.dataPedido || "").localeCompare(b.dataPedido || "")),
    [todosAbertos, busca]
  );

  // Mesmas informações que já aparecem pra ele (Tales, 28/11/2026:
  // "as informações que são pra mim, pode ser pra ela também, as que
  // não são sigilosas") — contadas só a partir do que ela já enxerga
  // (os próprios pedidos liberados), nunca comparando com outra
  // costureira nem trazendo nada de dinheiro.
  const diasAbertoDe = (p) => (p.dataPedido ? -diasAte(p.dataPedido) : 0);
  const atrasados = todosAbertos.filter((p) => diasAbertoDe(p) > DIAS_LIMITE).length;
  const camisasEmProducao = todosAbertos.reduce((s, p) => s + (parseFloat(p.quantidade) || 0), 0);
  const saldoAEntregar = todosAbertos.reduce((s, p) => s + Math.max(0, (parseFloat(p.quantidade) || 0) - (parseFloat(p.qtEntregue) || 0)), 0);
  const tempoMedioProducao =
    todosAbertos.length > 0 ? Math.round(todosAbertos.reduce((s, p) => s + diasAbertoDe(p), 0) / todosAbertos.length) : null;

  const pedidoAberto = pedidos.find((p) => p.id === selecionado);

  return (
    <div style={{ background: CANVAS, minHeight: "100vh", fontFamily: "'Inter', sans-serif", color: INK }}>
      <div style={{ background: INK }} className="px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Ruler size={18} color={BRASS} />
          <span className="fx-serif" style={{ color: "#F0EEEA", fontSize: 16, fontWeight: 600 }}>
            Schuck — Produção Camisaria
          </span>
          <span style={{ color: "#8593A3", fontSize: 12 }}>· {perfil?.nome || "Produção"}</span>
        </div>
        <button onClick={sair} className="flex items-center gap-1.5" style={{ color: "#A9B4C0", fontSize: 13, fontWeight: 500 }}>
          <LogOut size={14} /> Sair
        </button>
      </div>

      {erro && (
        <div className="px-5 py-3" style={{ background: "#F6E3D9", color: "#9C4A1E", fontSize: 13, fontWeight: 600 }}>
          Não consegui carregar os pedidos ({erro}). Avisa o Tales — provavelmente falta rodar uma atualização no banco.
        </div>
      )}

      <div className="px-5 pt-4 flex items-center gap-1" style={{ background: INK }}>
        <button
          onClick={() => {
            setPagina("pedidos");
            setSelecionado(null);
          }}
          className="flex items-center gap-1.5"
          style={{
            background: pagina === "pedidos" ? CANVAS : "transparent",
            color: pagina === "pedidos" ? INK : "#A9B4C0",
            padding: "8px 14px",
            borderRadius: "8px 8px 0 0",
            fontWeight: 600,
            fontSize: 13,
          }}
        >
          <Ruler size={14} /> Pedidos
        </button>
        <button
          onClick={() => setPagina("provador")}
          className="flex items-center gap-1.5"
          style={{
            background: pagina === "provador" ? CANVAS : "transparent",
            color: pagina === "provador" ? INK : "#A9B4C0",
            padding: "8px 14px",
            borderRadius: "8px 8px 0 0",
            fontWeight: 600,
            fontSize: 13,
          }}
        >
          <Camera size={14} /> Provador de Tecidos
        </button>
      </div>

      {pagina === "provador" && (
        <div className="max-w-3xl mx-auto px-5 py-6">
          <div style={{ height: "calc(100vh - 230px)", minHeight: 480, borderRadius: 10, overflow: "hidden", border: `1px solid ${LINE}` }}>
            <iframe src="/provador/index.html?peca=camisa&somente=camisa" title="Provador de Tecidos" style={{ width: "100%", height: "100%", border: "none" }} />
          </div>
        </div>
      )}

      {pagina === "pedidos" && (
      <div className="max-w-3xl mx-auto px-5 py-6">
        {pedidoAberto ? (
          <DetalhePedidoCostureira
            pedido={pedidoAberto}
            onVoltar={() => setSelecionado(null)}
            onAtualizarStatus={atualizarStatus}
            onAtualizarObservacao={atualizarObservacao}
            onAtualizarMedida={atualizarMedida}
            onVerFicha={() => setPedidoFicha(pedidoAberto)}
          />
        ) : (
          <>
            {!loading && todosAbertos.length > 0 && (
              <div className="grid gap-4 mb-5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
                <StatCard label="Pedidos liberados" value={todosAbertos.length} icon={ClipboardList} />
                <StatCard label="Atrasados" value={atrasados} icon={AlertTriangle} accent={atrasados > 0 ? VERMELHO : undefined} />
                <StatCard label="Camisas em produção" value={camisasEmProducao} icon={Shirt} />
                <StatCard label="Saldo a entregar" value={saldoAEntregar} icon={PackageCheck} />
                <StatCard label="Tempo médio em produção" value={tempoMedioProducao != null ? `${tempoMedioProducao}d` : "—"} icon={Timer} />
              </div>
            )}
            <div className="flex items-center gap-2 mb-4" style={{ ...inputStyle, maxWidth: 320, padding: "6px 10px" }}>
              <Search size={14} color={TEXT_MUTED} />
              <input
                placeholder="Buscar cliente…"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                style={{ border: "none", outline: "none", background: "transparent", width: "100%", fontSize: 14 }}
              />
            </div>

            {loading && <div style={{ fontSize: 13, color: TEXT_MUTED }}>Carregando…</div>}
            {!loading && abertos.length === 0 && (
              <Card style={{ padding: 20 }}>
                <Empty texto="Nenhum pedido liberado pra você no momento." />
              </Card>
            )}

            {abertos.length > 0 && (
              <Card style={{ padding: 0, overflow: "hidden" }}>
                {abertos.map((p) => (
                  <LinhaPedido key={p.id} pedido={p} onAbrir={() => setSelecionado(p.id)} onAtualizarStatusTecido={atualizarStatusTecido} />
                ))}
              </Card>
            )}
          </>
        )}
      </div>
      )}

      {pedidoFicha && <FichaOverlay pedido={pedidoFicha} nomeCosteira={perfil?.nome || "Produção"} onFechar={() => setPedidoFicha(null)} />}
    </div>
  );
}
