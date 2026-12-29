import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Download, FileText, Package, Printer, Shirt, TrendingUp, Wallet } from "lucide-react";
import { Card, Empty, Field, PageTitle, Pill, StatCard } from "../components/ui";
import { FORMAS_PAGAMENTO, PAG_STYLE, TEXT_MUTED, inputStyle } from "../lib/constants";
import { brl, fmtData, statusPedidoSemVenda } from "../lib/helpers";
import { buscarDadosPessoaisClientes } from "../lib/clientes";
import RelatorioImprimivel from "./RelatorioImprimivel";

export default function Relatorio({ pedidos, planos }) {
  const [dataIni, setDataIni] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [forma, setForma] = useState("Todas");
  const [status, setStatus] = useState(null);
  const [mostrarPDF, setMostrarPDF] = useState(false);
  const [exportandoContabilidade, setExportandoContabilidade] = useState(false);

  // Pedidos comuns entram normal, exceto Doação (não é venda) e os que vieram
  // de emissão de plano de assinatura (esses não geram receita nova — o
  // dinheiro já foi contado na venda do plano). A venda do plano entra uma
  // vez só, na data da venda (competência), com a quantidade total do plano.
  const pedidosProprios = pedidos.filter((p) => !p.origemPlanoId && !statusPedidoSemVenda(p.status));
  const vendasPlano = (planos || [])
    .filter((pl) => pl.dataVenda && (parseFloat(pl.valorReceber) || 0) > 0)
    .map((pl) => ({
      id: "plano-" + pl.id,
      clienteId: pl.clienteId,
      cliente: pl.cliente,
      dataPedido: pl.dataVenda,
      quantidade: pl.quantidade,
      formaPagamento: pl.formaPagamento,
      valorLiquidoRecebido: pl.valorLiquidoRecebido,
      aReceber: { valor: pl.valorReceber, statusPagamento: pl.statusPagamentoVenda || "Pendente" },
    }));

  const filtrados = [...pedidosProprios, ...vendasPlano]
    .filter((p) => {
      if (!p.dataPedido) return false;
      if (dataIni && p.dataPedido < dataIni) return false;
      if (dataFim && p.dataPedido > dataFim) return false;
      if (forma !== "Todas" && p.formaPagamento !== forma) return false;
      return true;
    })
    .sort((a, b) => a.dataPedido.localeCompare(b.dataPedido));

  const total = filtrados.reduce((s, p) => s + (parseFloat(p.aReceber.valor) || 0), 0);
  const camisas = filtrados.reduce((s, p) => s + (parseFloat(p.quantidade) || 0), 0);
  const ticketMedioPedido = filtrados.length ? total / filtrados.length : 0;
  const ticketMedioCamisa = camisas ? total / camisas : 0;

  const porForma = FORMAS_PAGAMENTO.map((f) => ({
    forma: f,
    total: filtrados.filter((p) => p.formaPagamento === f).reduce((s, p) => s + (parseFloat(p.aReceber.valor) || 0), 0),
    qtd: filtrados.filter((p) => p.formaPagamento === f).length,
  })).filter((x) => x.qtd > 0);

  // Taxa de cartão do período — só soma os pedidos onde o valor líquido
  // recebido foi lançado (TaxaCartaoRecebido.jsx, preenchido do extrato
  // da maquininha); pedidos sem isso preenchido (Pix/dinheiro, ou
  // lançados antes desse campo existir) ficam de fora da conta, não
  // entram como taxa zero.
  const comLiquidoLancado = filtrados.filter((p) => p.valorLiquidoRecebido !== undefined && p.valorLiquidoRecebido !== null && p.valorLiquidoRecebido !== "");
  const totalVendidoComLiquido = comLiquidoLancado.reduce((s, p) => s + (parseFloat(p.aReceber.valor) || 0), 0);
  const totalLiquidoRecebido = comLiquidoLancado.reduce((s, p) => s + (parseFloat(p.valorLiquidoRecebido) || 0), 0);
  const totalTaxaCartao = totalVendidoComLiquido - totalLiquidoRecebido;
  const taxaCartaoPercentual = totalVendidoComLiquido > 0 ? (totalTaxaCartao / totalVendidoComLiquido) * 100 : null;

  function exportarCSV() {
    const linhas = [
      ["Data do Pedido", "Cliente", "Valor (R$)", "Forma de Pagamento", "Status do Pagamento"].join(";"),
      ...filtrados.map((p) =>
        [
          fmtData(p.dataPedido),
          p.cliente.replace(/;/g, ","),
          (parseFloat(p.aReceber.valor) || 0).toFixed(2).replace(".", ","),
          p.formaPagamento || "—",
          p.aReceber.statusPagamento,
        ].join(";")
      ),
    ];
    const csv = "﻿" + linhas.join("\n");
    try {
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `relatorio-pedidos-${dataIni || "inicio"}_a_${dataFim || "hoje"}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStatus({ ok: true, msg: "Relatório baixado — pode abrir direto no Excel/Sheets e mandar pra contabilidade." });
    } catch {
      setStatus({ ok: false, msg: "O download não funcionou aqui — tente novamente ou peça pra eu gerar de outra forma." });
    }
  }

  // Exportação completa pra contabilidade lançar os impostos — 1 arquivo
  // só com tudo que antes precisava entrar pedido por pedido pra ver
  // (pedido do Tales, 29/12/2026): valor vendido, o que já tem de dado do
  // cliente (CPF/CNPJ, nome, endereço — o que não tiver preenchido fica
  // em branco, não impede o resto da linha de sair) e a forma/status de
  // pagamento. Busca os dados pessoais de todo mundo do período numa
  // query só (buscarDadosPessoaisClientes), não 1 por 1.
  async function exportarContabilidade() {
    setExportandoContabilidade(true);
    try {
      const clienteIds = filtrados.map((p) => p.clienteId);
      const dadosPorCliente = await buscarDadosPessoaisClientes(clienteIds);
      const linhas = [
        [
          "Data do Pedido",
          "Cliente",
          "CPF",
          "CNPJ",
          "Razão Social",
          "Endereço",
          "Telefone",
          "Email",
          "Quantidade",
          "Valor Vendido (R$)",
          "Valor Líquido Recebido (R$)",
          "Forma de Pagamento",
          "Status do Pagamento",
        ].join(";"),
        ...filtrados.map((p) => {
          const dp = dadosPorCliente.get(p.clienteId) || {};
          return [
            fmtData(p.dataPedido),
            (p.cliente || "").replace(/;/g, ","),
            dp.cpf || "",
            dp.cnpj || "",
            (dp.razaoSocial || "").replace(/;/g, ","),
            (dp.endereco || "").replace(/;/g, ","),
            dp.telefone || "",
            dp.email || "",
            p.quantidade,
            (parseFloat(p.aReceber.valor) || 0).toFixed(2).replace(".", ","),
            p.valorLiquidoRecebido !== undefined && p.valorLiquidoRecebido !== null && p.valorLiquidoRecebido !== ""
              ? parseFloat(p.valorLiquidoRecebido).toFixed(2).replace(".", ",")
              : "",
            p.formaPagamento || "—",
            p.aReceber.statusPagamento,
          ].join(";");
        }),
      ];
      const csv = "﻿" + linhas.join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `contabilidade-${dataIni || "inicio"}_a_${dataFim || "hoje"}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStatus({ ok: true, msg: "Arquivo pra contabilidade baixado — já com CPF/endereço de quem tiver cadastrado. Quem não tiver fica em branco nessas colunas, o resto da linha sai normal." });
    } catch {
      setStatus({ ok: false, msg: "Não consegui buscar os dados dos clientes agora — tente de novo." });
    } finally {
      setExportandoContabilidade(false);
    }
  }

  return (
    <div>
      <PageTitle eyebrow="Para a contabilidade" title="Relatório" />

      <Card style={{ padding: 20 }} className="mb-6">
        <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
          <Field label="De">
            <input type="date" style={inputStyle} value={dataIni} onChange={(e) => setDataIni(e.target.value)} />
          </Field>
          <Field label="Até">
            <input type="date" style={inputStyle} value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
          </Field>
          <Field label="Forma de pagamento">
            <select style={inputStyle} value={forma} onChange={(e) => setForma(e.target.value)}>
              <option>Todas</option>
              {FORMAS_PAGAMENTO.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </Field>
        </div>
      </Card>

      <div className="grid gap-4 mb-6" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        <StatCard label="Pedidos no período" value={filtrados.length} icon={Package} />
        <StatCard label="Camisas no período" value={camisas} icon={Shirt} />
        <StatCard label="Total (R$)" value={brl(total)} icon={Wallet} />
        <StatCard label="Ticket médio (pedido)" value={brl(ticketMedioPedido)} icon={TrendingUp} />
        <StatCard label="Ticket médio (camisa)" value={brl(ticketMedioCamisa)} icon={TrendingUp} />
        {porForma.map((f) => (
          <StatCard key={f.forma} label={f.forma} value={`${brl(f.total)} · ${f.qtd}x`} icon={FileText} />
        ))}
      </div>

      {comLiquidoLancado.length > 0 && (
        <Card style={{ padding: 20 }} className="mb-6">
          <div className="fx-serif mb-1" style={{ fontSize: 15, fontWeight: 600 }}>
            Taxa de cartão do período
          </div>
          <div style={{ fontSize: 11, color: TEXT_MUTED, marginBottom: 14 }}>
            Soma dos {comLiquidoLancado.length} de {filtrados.length} pedido(s) do período com "valor líquido
            recebido" lançado (extrato da maquininha) — os demais (Pix/dinheiro, ou sem esse valor lançado ainda)
            ficam fora dessa conta.
          </div>
          <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
            <StatCard label="Vendido (com valor líquido lançado)" value={brl(totalVendidoComLiquido)} icon={Wallet} />
            <StatCard label="Líquido recebido" value={brl(totalLiquidoRecebido)} icon={Wallet} accent="#2C6E31" />
            <StatCard
              label="Taxa de cartão total"
              value={`${brl(totalTaxaCartao)}${taxaCartaoPercentual != null ? ` (${taxaCartaoPercentual.toFixed(1)}%)` : ""}`}
              icon={TrendingUp}
              accent={totalTaxaCartao >= 0 ? "#9C4A1E" : "#2C6E31"}
            />
          </div>
        </Card>
      )}

      <div className="flex flex-wrap gap-2 mb-5">
        <button
          onClick={exportarCSV}
          className="flex items-center gap-2"
          style={{ background: "#15161A", color: "#FFF", padding: "9px 18px", borderRadius: 8, fontWeight: 600, fontSize: 13 }}
        >
          <Download size={15} /> Exportar CSV (Excel)
        </button>
        <button
          onClick={() => setMostrarPDF(true)}
          className="flex items-center gap-2"
          style={{ background: "transparent", border: "1px solid #DAD7D0", color: "#15161A", padding: "9px 18px", borderRadius: 8, fontWeight: 600, fontSize: 13 }}
        >
          <Printer size={15} /> Exportar PDF
        </button>
        <button
          onClick={exportarContabilidade}
          disabled={exportandoContabilidade || filtrados.length === 0}
          className="flex items-center gap-2"
          title="1 arquivo só, com valor vendido + CPF/CNPJ/endereço de cada cliente (o que já estiver cadastrado) — pra mandar pra contabilidade sem entrar pedido por pedido"
          style={{
            background: "#7E8B98",
            color: "#FFF",
            padding: "9px 18px",
            borderRadius: 8,
            fontWeight: 600,
            fontSize: 13,
            opacity: exportandoContabilidade || filtrados.length === 0 ? 0.6 : 1,
          }}
        >
          <Download size={15} /> {exportandoContabilidade ? "Gerando…" : "Exportar p/ Contabilidade (c/ CPF e endereço)"}
        </button>
      </div>

      {mostrarPDF && (
        <RelatorioImprimivel
          titulo="Relatório de Vendas — Camisaria"
          periodo={dataIni || dataFim ? `${dataIni ? fmtData(dataIni) : "início"} a ${dataFim ? fmtData(dataFim) : "hoje"}` : "Todo o período"}
          resumo={[
            { label: "Pedidos", value: filtrados.length },
            { label: "Camisas", value: camisas },
            { label: "Total (R$)", value: brl(total) },
            { label: "Ticket médio", value: brl(ticketMedioPedido) },
          ]}
          itens={filtrados}
          onFechar={() => setMostrarPDF(false)}
        />
      )}

      {status && (
        <div className="mb-5 px-4 py-3 rounded flex items-center gap-2" style={{ background: status.ok ? "#DCEBDD" : "#F6E3D9", color: status.ok ? "#2C6E31" : "#9C4A1E" }}>
          {status.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />} {status.msg}
        </div>
      )}

      <Card>
        {filtrados.length === 0 && (
          <div className="p-6">
            <Empty texto="Nenhum pedido no período/filtro selecionado." />
          </div>
        )}
        {filtrados.map((p, i) => (
          <div key={p.id} className="flex items-center justify-between px-5 py-3" style={{ borderBottom: i < filtrados.length - 1 ? `1px solid #DAD7D0` : "none" }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{p.cliente || "Sem nome"}</div>
              <div style={{ fontSize: 12, color: TEXT_MUTED }}>
                {fmtData(p.dataPedido)} · {p.formaPagamento || "forma não informada"}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="fx-mono" style={{ fontSize: 13, fontWeight: 600 }}>
                {brl(parseFloat(p.aReceber.valor) || 0)}
              </span>
              <Pill text={p.aReceber.statusPagamento} style={PAG_STYLE[p.aReceber.statusPagamento]} />
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}
