import React, { useState } from "react";
import { ChevronRight, Download, Package, TrendingUp, Users, Wallet } from "lucide-react";
import { Card, Empty, Field, PageTitle, Pill, StatCard } from "../components/ui";
import { FORMAS_PAGAMENTO, LINE, LINHA_STYLE, PAG_STYLE, TIPOS_SAIDA_SEM_VENDA, STATUS_STYLE, TEXT_MUTED, TIPOS_PECA, inputStyle } from "../lib/constants";
import { brl, custoAviamentoComposicao, custoTecidoDe, fmtData, statusPedidoSemVenda, valorRecebidoEfetivo } from "../lib/helpers";
import { custoMaoDeObraPeca, custoPorHoraAlfaiataria } from "../lib/custoEquipe";

// statusPagamento aqui já reflete pagamento dividido (entrada recebida +
// restante pendente vira "Parcial", não "Pendente" com o valor inteiro).
function statusEValorPendente(p, valor, statusTotal) {
  const recebido = valorRecebidoEfetivo({
    pagamentoDividido: p.pagamentoDividido,
    valorEntrada: p.valorEntrada,
    statusEntrada: p.statusEntrada,
    valorRestante: p.valorRestante,
    statusRestante: p.statusRestante,
    valorTotal: valor,
    statusTotal,
  });
  const pendente = Math.max(0, valor - recebido);
  return { pendente, status: pendente === 0 ? statusTotal : recebido > 0 ? "Parcial" : statusTotal };
}

function montarLinhas(pedidos, pecas, planos, custoAviamentosPorPecaBase, custoPorHora) {
  const camisas = pedidos
    .filter((p) => !statusPedidoSemVenda(p.status) && !p.origemPlanoId)
    .map((p) => {
      const valor = parseFloat(p.aReceber.valor) || 0;
      const { pendente, status } = statusEValorPendente(p, valor, p.aReceber.statusPagamento || "Pendente");
      // Custo real do pedido — tecido (metragem × valor/metro) + aviamento
      // da camisa (botão/entretela/embalagem) × quantidade + mão de obra
      // paga à Fabiana. Antes só contava a mão de obra, subestimando o
      // custo (e superestimando a margem).
      const custo =
        custoTecidoDe(p.tecidos) +
        (custoAviamentosPorPecaBase["Camisa"] || 0) * (parseFloat(p.quantidade) || 0) +
        (parseFloat(p.pagoFabiana.valor) || 0);
      return {
        id: "pedido-" + p.id,
        linha: "Camisaria",
        tipo: "Camisa",
        cliente: p.cliente,
        dataPedido: p.dataPedido,
        quantidade: parseFloat(p.quantidade) || 0,
        valor,
        custo,
        statusPagamento: status,
        pendente,
        formaPagamento: p.formaPagamento,
        valorLiquidoRecebido: p.valorLiquidoRecebido,
        status: p.status,
        origemId: p.id,
      };
    });

  const vendasPlano = (planos || [])
    .filter((pl) => pl.dataVenda && (parseFloat(pl.valorReceber) || 0) > 0)
    .map((pl) => {
      const valor = parseFloat(pl.valorReceber) || 0;
      const { pendente, status } = statusEValorPendente(pl, valor, pl.statusPagamentoVenda || "Pendente");
      return {
        id: "plano-" + pl.id,
        linha: "Camisaria",
        tipo: "Plano de Assinatura",
        cliente: pl.cliente,
        dataPedido: pl.dataVenda,
        quantidade: parseFloat(pl.quantidade) || 0,
        valor,
        custo: 0,
        statusPagamento: status,
        pendente,
        formaPagamento: pl.formaPagamento,
        valorLiquidoRecebido: pl.valorLiquidoRecebido,
        status: "Venda do plano",
        origemId: null,
      };
    });

  const trajes = pecas
    .filter((p) => !TIPOS_SAIDA_SEM_VENDA.includes(p.tipoSaida))
    .map((p) => {
      const valor = parseFloat(p.valorVenda) || 0;
      const { pendente, status } = statusEValorPendente(p, valor, p.statusPagamentoVenda || "Pendente");
      // Custo real da peça — tecido + aviamentos (pela composição do tipo
      // de peça, ex: Traje = Paletó+Calça+Colete) + mão de obra real da
      // equipe (rateada pela hora de referência do tipo) — não mais o
      // campo solto "valor devido ao Ícaro", que é lançado à mão e a
      // equipe é paga fixo por mês, não por peça.
      const custo = custoTecidoDe(p.tecidos) + custoAviamentoComposicao(p.tipoPeca, custoAviamentosPorPecaBase) + custoMaoDeObraPeca(p.tipoPeca, custoPorHora);
      return {
        id: "peca-" + p.id,
        linha: "Alfaiataria",
        tipo: p.tipoPeca,
        cliente: p.cliente,
        dataPedido: p.dataPedido,
        quantidade: 1,
        valor,
        custo,
        statusPagamento: status,
        pendente,
        formaPagamento: p.formaPagamento,
        valorLiquidoRecebido: p.valorLiquidoRecebido,
        status: p.status,
        tipoSaida: p.tipoSaida,
        origemId: p.id,
      };
    });

  return [...camisas, ...vendasPlano, ...trajes];
}

export default function Consolidado({ pedidos, pecas, planos, irPara, irParaPeca, custoAviamentosPorPecaBase = {}, equipe }) {
  const [busca, setBusca] = useState("");
  const [dataIni, setDataIni] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [linhaFiltro, setLinhaFiltro] = useState("Todas");
  const [forma, setForma] = useState("Todas");
  const [status, setStatus] = useState(null);

  const custoPorHora = custoPorHoraAlfaiataria(pecas, equipe);
  const todas = montarLinhas(pedidos, pecas, planos, custoAviamentosPorPecaBase, custoPorHora);

  // Mesmo filtro de período/linha/busca, mas SEM o filtro de forma de
  // pagamento — é a base pra montar o resumo "quanto é de cada forma",
  // que tem que bater com o Total vendido quando "Todas" está selecionado.
  const filtradosSemForma = todas.filter((l) => {
    if (!l.dataPedido) return false;
    if (busca && !l.cliente.toLowerCase().includes(busca.toLowerCase())) return false;
    if (dataIni && l.dataPedido < dataIni) return false;
    if (dataFim && l.dataPedido > dataFim) return false;
    if (linhaFiltro !== "Todas" && l.linha !== linhaFiltro) return false;
    return true;
  });

  const filtrados = filtradosSemForma
    .filter((l) => forma === "Todas" || (forma === "__sem_forma__" ? !l.formaPagamento : l.formaPagamento === forma))
    .sort((a, b) => b.dataPedido.localeCompare(a.dataPedido));

  // Resumo por forma de pagamento — "— não informada —" é o que explica
  // a diferença quando a soma de Pix + Cartão etc. não bate com o Total
  // vendido: pedido/peça/plano sem a forma preenchida entra no total mas
  // não cai em nenhum filtro específico.
  const resumoPorForma = [...filtradosSemForma.reduce((mapa, l) => {
    const chave = l.formaPagamento || "— não informada —";
    mapa.set(chave, (mapa.get(chave) || 0) + l.valor);
    return mapa;
  }, new Map())].sort((a, b) => b[1] - a[1]);

  const totalPecas = filtrados.reduce((s, l) => s + (l.quantidade || 0), 0);
  const totalVendido = filtrados.reduce((s, l) => s + (l.valor || 0), 0);
  const totalCusto = filtrados.reduce((s, l) => s + (l.custo || 0), 0);

  // Taxa de maquininha paga no filtro atual — diferença entre o valor
  // vendido e o valor líquido que de fato caiu na conta, pra quem
  // preencheu (ver TaxaCartaoRecebido no pedido/peça/plano). Fica
  // escondido (em vez de "R$ 0,00") quando ninguém preencheu ainda, pra
  // não parecer que não teve taxa nenhuma.
  const comLiquidoInformado = filtrados.filter(
    (l) => l.valorLiquidoRecebido !== "" && l.valorLiquidoRecebido != null && !isNaN(parseFloat(l.valorLiquidoRecebido))
  );
  const taxaCartaoTotal = comLiquidoInformado.reduce((s, l) => s + Math.max(0, l.valor - parseFloat(l.valorLiquidoRecebido)), 0);
  const margem = totalVendido - totalCusto;
  const totalPendente = filtrados.reduce((s, l) => s + (l.pendente || 0), 0);
  const ticketMedio = totalPecas ? totalVendido / totalPecas : 0;
  const totalClientes = new Set(filtrados.map((l) => l.cliente.trim().toLowerCase())).size;

  const porTipoPeca = TIPOS_PECA.map((t) => {
    const doTipo = filtrados.filter((l) => l.linha === "Alfaiataria" && l.tipo === t);
    return { tipo: t, qtd: doTipo.length, valor: doTipo.reduce((s, l) => s + l.valor, 0) };
  }).filter((x) => x.qtd > 0);

  function abrirLinha(l) {
    if (l.linha === "Camisaria" && l.origemId) irPara(l.origemId);
    else if (l.linha === "Alfaiataria" && l.origemId) irParaPeca(l.origemId);
  }

  function exportarCSV() {
    const linhas = [
      ["Data", "Linha", "Tipo", "Cliente", "Quantidade", "Valor (R$)", "Forma de Pagamento", "Status Pagamento", "Status Produção"].join(";"),
      ...filtrados.map((l) =>
        [
          fmtData(l.dataPedido),
          l.linha,
          l.tipo,
          l.cliente.replace(/;/g, ","),
          l.quantidade,
          l.valor.toFixed(2).replace(".", ","),
          l.formaPagamento || "—",
          l.statusPagamento,
          l.status,
        ].join(";")
      ),
    ];
    const csv = "﻿" + linhas.join("\n");
    try {
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `consolidado-${dataIni || "inicio"}_a_${dataFim || "hoje"}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStatus({ ok: true, msg: "Consolidado baixado — pode abrir direto no Excel/Sheets." });
    } catch {
      setStatus({ ok: false, msg: "O download não funcionou aqui — tente novamente." });
    }
  }

  return (
    <div>
      <PageTitle eyebrow="Camisaria + Alfaiataria, por peça" title="Consolidado" />

      <Card style={{ padding: 20 }} className="mb-6">
        <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
          <Field label="Buscar cliente">
            <input style={inputStyle} value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome do cliente" />
          </Field>
          <Field label="De">
            <input type="date" style={inputStyle} value={dataIni} onChange={(e) => setDataIni(e.target.value)} />
          </Field>
          <Field label="Até">
            <input type="date" style={inputStyle} value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
          </Field>
          <Field label="Linha">
            <select style={inputStyle} value={linhaFiltro} onChange={(e) => setLinhaFiltro(e.target.value)}>
              <option>Todas</option>
              <option>Camisaria</option>
              <option>Alfaiataria</option>
            </select>
          </Field>
          <Field label="Forma de pagamento">
            <select style={inputStyle} value={forma} onChange={(e) => setForma(e.target.value)}>
              <option value="Todas">Todas</option>
              <option value="__sem_forma__">— não informada —</option>
              {FORMAS_PAGAMENTO.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </Field>
        </div>
        {resumoPorForma.length > 0 && (
          <div className="mt-4 pt-4 flex flex-wrap gap-x-5 gap-y-1" style={{ borderTop: `1px solid ${LINE}` }}>
            <span style={{ fontSize: 11, color: TEXT_MUTED, fontWeight: 600 }}>Por forma de pagamento (no período/linha/busca acima, sem o filtro de forma):</span>
            {resumoPorForma.map(([chave, valor]) => (
              <button
                key={chave}
                onClick={() => setForma(chave === "— não informada —" ? "__sem_forma__" : chave)}
                className="fx-mono"
                style={{ fontSize: 12, textDecoration: "underline", textUnderlineOffset: 2 }}
              >
                {chave}: <strong style={{ color: chave === "— não informada —" ? "#9C4A1E" : undefined }}>{brl(valor)}</strong>
              </button>
            ))}
          </div>
        )}
      </Card>

      <div className="grid gap-4 mb-6" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        <StatCard label="Peças no período" value={totalPecas} icon={Package} />
        <StatCard label="Total vendido (R$)" value={brl(totalVendido)} icon={Wallet} />
        <StatCard label="Margem estimada" value={brl(margem)} icon={TrendingUp} />
        <StatCard label="A receber (pendente)" value={brl(totalPendente)} icon={Wallet} />
        <StatCard label="Ticket médio (peça)" value={brl(ticketMedio)} icon={TrendingUp} />
        <StatCard label="Clientes no período" value={totalClientes} icon={Users} />
        {comLiquidoInformado.length > 0 && (
          <StatCard
            label={`Taxa de maquininha (${comLiquidoInformado.length} de ${filtrados.length} com valor líquido informado)`}
            value={brl(taxaCartaoTotal)}
            icon={Wallet}
            accent="#9C4A1E"
          />
        )}
      </div>

      {porTipoPeca.length > 0 && (
        <Card style={{ padding: 20 }} className="mb-6">
          <div className="fx-serif mb-3" style={{ fontSize: 16, fontWeight: 600 }}>
            Alfaiataria por tipo de peça
          </div>
          <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))" }}>
            {porTipoPeca.map((t) => (
              <div key={t.tipo}>
                <div style={{ fontSize: 12, color: TEXT_MUTED, fontWeight: 600 }}>{t.tipo}</div>
                <div className="fx-serif" style={{ fontSize: 20, fontWeight: 600 }}>
                  {t.qtd}
                </div>
                <div className="fx-mono" style={{ fontSize: 11, color: TEXT_MUTED }}>
                  {brl(t.valor)}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <button
        onClick={exportarCSV}
        className="flex items-center gap-2 mb-5"
        style={{ background: "#15161A", color: "#FFF", padding: "9px 18px", borderRadius: 8, fontWeight: 600, fontSize: 13 }}
      >
        <Download size={15} /> Exportar CSV (Excel)
      </button>

      {status && (
        <div className="mb-5 px-4 py-3 rounded" style={{ background: status.ok ? "#DCEBDD" : "#F6E3D9", color: status.ok ? "#2C6E31" : "#9C4A1E", fontSize: 13 }}>
          {status.msg}
        </div>
      )}

      <Card>
        {filtrados.length === 0 && (
          <div className="p-6">
            <Empty texto="Nada encontrado no período/filtro selecionado." />
          </div>
        )}
        {filtrados.map((l, i) => {
          const clicavel = !!l.origemId;
          const margem = l.valor - l.custo;
          const margemPercentual = l.valor > 0 ? (margem / l.valor) * 100 : null;
          return (
            <div
              key={l.id}
              onClick={() => abrirLinha(l)}
              className="w-full flex items-center justify-between px-5 py-3.5"
              style={{
                borderBottom: i < filtrados.length - 1 ? `1px solid ${LINE}` : "none",
                cursor: clicavel ? "pointer" : "default",
              }}
            >
              <div>
                <div className="flex items-center gap-1.5">
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{l.cliente || "Sem nome"}</span>
                  <Pill text={l.linha} style={LINHA_STYLE[l.linha]} />
                </div>
                <div style={{ fontSize: 12, color: TEXT_MUTED }}>
                  {l.tipo} · {fmtData(l.dataPedido)} · {l.formaPagamento || "forma não informada"} · {l.quantidade} un
                </div>
              </div>
              <div className="flex items-center gap-3">
                {margemPercentual !== null && (
                  <span
                    className="fx-mono"
                    title={`Margem: ${brl(margem)} (custo ${brl(l.custo)})`}
                    style={{ fontSize: 11, fontWeight: 700, color: margem >= 0 ? "#2C6E31" : "#9C4A1E" }}
                  >
                    {margemPercentual.toFixed(0)}%
                  </span>
                )}
                <span className="fx-mono" style={{ fontSize: 13, fontWeight: 600 }}>
                  {brl(l.valor)}
                </span>
                <Pill text={l.statusPagamento} style={PAG_STYLE[l.statusPagamento]} />
                <Pill text={l.status} style={STATUS_STYLE[l.status] || { bg: "#EDEAE0", fg: "#2B2E33" }} />
                {l.tipoSaida && l.tipoSaida !== "Venda" && <Pill text={l.tipoSaida} style={STATUS_STYLE[l.tipoSaida]} />}
                {clicavel && <ChevronRight size={16} color={TEXT_MUTED} />}
              </div>
            </div>
          );
        })}
      </Card>
    </div>
  );
}
