import React, { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Landmark, Layers, Scissors, Shirt, Target, TrendingUp } from "lucide-react";
import { Card, Empty, PageTitle, StatCard } from "../components/ui";
import MetaPorMes from "../components/MetaPorMes";
import QuantidadePorMes from "../components/QuantidadePorMes";
import { BRASS, INK, LINE, TIPOS_SAIDA_SEM_VENDA, TEXT_MUTED, inputStyle } from "../lib/constants";
import { brl, hojeISO, receitaPlanosDoMes, statusPedidoSemVenda } from "../lib/helpers";
import { useConfigCustosFixos } from "../hooks/useConfigCustosFixos";
import { custoMaoDeObraFabianaEfetivo, metaComMargem, pagoNoMes, pontoEquilibrioDoMes } from "../lib/custoFixoMensal";
import { supabase } from "../supabaseClient";

const CHAVE_META_CAMISARIA = "meta_vendas_camisaria";
const CHAVE_META_ALFAIATARIA = "meta_vendas_alfaiataria";
const CHAVE_MARGEM_DESEJADA = "margem_desejada_meta";
const MARGEM_DESEJADA_PADRAO = 30;
const MESES_HISTORICO_MEDIA = 3;
const VERMELHO = "#9C4A1E";
const VERDE = "#2C6E31";
const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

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
  return `${MESES[mes - 1]} de ${ano}`;
}

// Doação fica de fora — é peça dada, não venda, então não conta pra meta
// nem pra projeção de faturamento. Venda de Plano de Assinatura conta no
// mês da venda (dataVenda), valor cheio — decisão do Tales (26/12/2026) —
// mas não altera a contagem de camisas em nenhum lugar (gradePorTipo).
function vendidoNoMes(pedidos, pecas, mes, planos) {
  const camisaria =
    pedidos
      .filter((p) => !statusPedidoSemVenda(p.status) && (p.dataPedido || "").slice(0, 7) === mes)
      .reduce((s, p) => s + (parseFloat(p.aReceber.valor) || 0), 0) + receitaPlanosDoMes(planos, mes);
  const alfaiataria = (pecas || [])
    .filter((p) => !TIPOS_SAIDA_SEM_VENDA.includes(p.tipoSaida) && (p.dataPedido || "").slice(0, 7) === mes)
    .reduce((s, p) => s + (parseFloat(p.valorVenda) || 0), 0);
  return { camisaria, alfaiataria, total: camisaria + alfaiataria };
}

// Agrupa o vendido do mês por tipo de peça — camisa é sempre "Camisa"
// (1 pedido pode ter várias unidades), alfaiataria usa o tipoPeca de cada
// peça. "Plano de Assinatura" entra com quantidade 0 (de propósito — não
// é camisa vendida até ser emitida) e o valor cheio vendido no mês.
function gradePorTipo(pedidos, pecas, mes, planos) {
  const mapa = new Map();
  pedidos
    .filter((p) => !statusPedidoSemVenda(p.status) && (p.dataPedido || "").slice(0, 7) === mes)
    .forEach((p) => {
      const atual = mapa.get("Camisa") || { quantidade: 0, valor: 0 };
      atual.quantidade += parseFloat(p.quantidade) || 0;
      atual.valor += parseFloat(p.aReceber.valor) || 0;
      mapa.set("Camisa", atual);
    });
  (pecas || [])
    .filter((p) => !TIPOS_SAIDA_SEM_VENDA.includes(p.tipoSaida) && (p.dataPedido || "").slice(0, 7) === mes)
    .forEach((p) => {
      const chave = p.tipoPeca || "Outro";
      const atual = mapa.get(chave) || { quantidade: 0, valor: 0 };
      atual.quantidade += 1;
      atual.valor += parseFloat(p.valorVenda) || 0;
      mapa.set(chave, atual);
    });
  const receitaPlanosMes = receitaPlanosDoMes(planos, mes);
  if (receitaPlanosMes > 0) mapa.set("Plano de Assinatura", { quantidade: 0, valor: receitaPlanosMes });
  return [...mapa.entries()].sort((a, b) => b[1].valor - a[1].valor);
}

// Bloco de meta de uma linha — vendido/meta, falta, quanto precisa
// vender por dia no que resta do mês, e a barra de progresso. Usado duas
// vezes (Camisaria, Alfaiataria), sempre nessa ordem.
function BlocoMetaLinha({ titulo, Icone, vendido, meta, calculada, metaCalculadaComparar, diasRestantes }) {
  if (!(meta > 0)) {
    return (
      <div className="mb-4" style={{ fontSize: 12, color: TEXT_MUTED }}>
        <span className="flex items-center gap-1.5" style={{ fontWeight: 600, color: INK }}>
          <Icone size={14} color={BRASS} /> {titulo}
        </span>
        Sem custo suficiente ainda pra calcular uma meta esse mês.
      </div>
    );
  }
  const percentual = Math.min(100, (vendido / meta) * 100);
  const falta = Math.max(0, meta - vendido);
  const porDia = falta > 0 ? falta / diasRestantes : 0;
  // Quando a meta em uso é a manual (Configurações), mostra do lado a
  // calculada (custo ÷ margem) pra dar pra comparar as duas e ver se
  // ainda fazem sentido uma com a outra.
  const divergeMuito =
    !calculada && metaCalculadaComparar > 0 && Math.abs(meta - metaCalculadaComparar) / metaCalculadaComparar > 0.15;
  return (
    <div className="mb-5">
      <div className="flex justify-between items-center mb-1 flex-wrap gap-1" style={{ fontSize: 13 }}>
        <span className="flex items-center gap-1.5" style={{ fontWeight: 600 }}>
          <Icone size={14} color={BRASS} /> {titulo}
          <span style={{ fontSize: 10, fontWeight: 600, color: TEXT_MUTED }}>{calculada ? "(calculada)" : "(definida em Configurações)"}</span>
        </span>
        <span className="fx-mono" style={{ fontWeight: 700, color: BRASS }}>
          {brl(vendido)} / {brl(meta)} ({Math.round(percentual)}%)
        </span>
      </div>
      <div style={{ background: LINE, borderRadius: 4, height: 8, marginBottom: 4 }}>
        <div style={{ width: `${percentual}%`, background: percentual >= 100 ? "#2C6E31" : BRASS, height: 8, borderRadius: 4 }} />
      </div>
      {!calculada && metaCalculadaComparar > 0 && (
        <div style={{ fontSize: 11, color: divergeMuito ? "#9C4A1E" : TEXT_MUTED, marginBottom: 4 }}>
          meta calculada pelo custo real de hoje: <strong>{brl(metaCalculadaComparar)}</strong>
          {divergeMuito ? " — bem diferente da que você definiu, vale conferir" : " — próxima da que você definiu"}
        </div>
      )}
      <div style={{ fontSize: 11, color: TEXT_MUTED }}>
        {falta > 0 ? (
          <>
            faltam <strong style={{ color: "#9C4A1E" }}>{brl(falta)}</strong> — {brl(porDia)}/dia nos {diasRestantes} dia(s) que restam
          </>
        ) : (
          "meta batida esse mês! 🎉"
        )}
      </div>
    </div>
  );
}

export default function Metas({ pedidos, pecas, planos = [], despesas = [], equipe = [], custoAviamentosPorPecaBase = {} }) {
  const [metaCamisaria, setMetaCamisaria] = useState(null);
  const [metaAlfaiataria, setMetaAlfaiataria] = useState(null);
  const [margemDesejada, setMargemDesejada] = useState(MARGEM_DESEJADA_PADRAO);
  const [margemSalva, setMargemSalva] = useState(null);
  const mesRealAtual = hojeISO().slice(0, 7);
  const [mesSelecionado, setMesSelecionado] = useState(mesRealAtual);
  const custosFixos = useConfigCustosFixos();

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("config")
        .select("chave, valor")
        .in("chave", [CHAVE_META_CAMISARIA, CHAVE_META_ALFAIATARIA, CHAVE_MARGEM_DESEJADA]);
      (data || []).forEach((row) => {
        if (row.chave === CHAVE_META_CAMISARIA && row.valor) setMetaCamisaria(parseFloat(row.valor) || null);
        if (row.chave === CHAVE_META_ALFAIATARIA && row.valor) setMetaAlfaiataria(parseFloat(row.valor) || null);
        if (row.chave === CHAVE_MARGEM_DESEJADA && row.valor) setMargemDesejada(parseFloat(row.valor) || MARGEM_DESEJADA_PADRAO);
      });
    })();
  }, []);

  async function salvarMargemDesejada() {
    setMargemSalva(null);
    const { error } = await supabase.from("config").upsert({ chave: CHAVE_MARGEM_DESEJADA, valor: margemDesejada });
    setMargemSalva(!error);
    setTimeout(() => setMargemSalva(null), 2500);
  }

  const ehMesAtual = mesSelecionado === mesRealAtual;
  const mesAnterior = mesAnteriorDe(mesSelecionado);
  const vendidoAtual = vendidoNoMes(pedidos, pecas, mesSelecionado, planos);
  const vendidoAnterior = vendidoNoMes(pedidos, pecas, mesAnterior, planos);
  const grade = gradePorTipo(pedidos, pecas, mesSelecionado, planos);

  // Quanto saiu de verdade da conta nesse mês (data do pagamento, não
  // vencimento) — pra bater com o extrato bancário. Funciona pra
  // qualquer mês, inclusive os já fechados (não só o mês corrente).
  const pagoDoMes = pagoNoMes(despesas, mesSelecionado);

  // Meta calculada a partir do custo real do mês (equipe/Fabiana,
  // estrutura, tecido/aviamentos, fatia do compartilhado) ÷ margem
  // desejada — a mesma conta da Calculadora de preço mínimo, só que pro
  // faturamento do mês inteiro em vez de uma peça. Só faz sentido pro mês
  // corrente (mês passado já fechou). Uma meta manual (Configurações),
  // se estiver preenchida, continua tendo prioridade sobre a calculada.
  const metaCalculada = useMemo(() => {
    if (!ehMesAtual || custosFixos.loading)
      return { camisaria: 0, alfaiataria: 0, pontoEquilibrioCamisaria: 0, pontoEquilibrioAlfaiataria: 0 };
    const pedidosMes = (pedidos || []).filter((p) => (p.dataPedido || "").slice(0, 7) === mesRealAtual);
    const pecasMes = (pecas || []).filter((p) => (p.dataPedido || "").slice(0, 7) === mesRealAtual);
    const mesAnteriorReal = mesAnteriorDe(mesRealAtual);
    const maoDeObraFabiana = custoMaoDeObraFabianaEfetivo(pedidos, mesRealAtual, mesAnteriorReal);
    const { camisaria: pontoEquilibrioCamisaria, alfaiataria: pontoEquilibrioAlfaiataria } = pontoEquilibrioDoMes({
      chaveMes: mesRealAtual,
      pedidosDoMes: pedidosMes,
      pecasDoMes: pecasMes,
      custoMaoDeObraFabiana: maoDeObraFabiana,
      equipe,
      custoAviamentosPorPecaBase,
      aluguelLoja: custosFixos.aluguelLoja,
      luzLoja: custosFixos.luzLoja,
      aluguelAtelie: custosFixos.aluguelAtelie,
      luzAtelie: custosFixos.luzAtelie,
      prolabore: custosFixos.prolabore,
      custosFixosPJ: custosFixos.custosFixosPJ,
      planoSaudePJ: custosFixos.planoSaudePJ,
      receitaCamisaria: vendidoAtual.camisaria,
      receitaAlfaiataria: vendidoAtual.alfaiataria,
    });
    return {
      camisaria: metaComMargem(pontoEquilibrioCamisaria, margemDesejada),
      alfaiataria: metaComMargem(pontoEquilibrioAlfaiataria, margemDesejada),
      pontoEquilibrioCamisaria,
      pontoEquilibrioAlfaiataria,
    };
    // eslint-disable-next-line
  }, [ehMesAtual, custosFixos.loading, pedidos, pecas, planos, equipe, custoAviamentosPorPecaBase, margemDesejada, vendidoAtual.camisaria, vendidoAtual.alfaiataria]);

  // Referência mais estável: média do Ponto de Equilíbrio dos últimos
  // MESES_HISTORICO_MEDIA meses JÁ FECHADOS (nunca o mês corrente, que
  // está sempre incompleto até fechar — despesa variável só entra quando
  // lançada, então o número ao vivo tende a ficar subestimado enquanto o
  // mês não termina). Usa os valores de HOJE pra equipe/aluguel/etc (não
  // temos histórico configurado mês a mês), mas os dados que variam de
  // verdade por mês — pedidos, peças, despesas — são os reais daquele mês.
  const pontoEquilibrioMedioHistorico = useMemo(() => {
    if (custosFixos.loading)
      return { camisaria: 0, alfaiataria: 0, meses: [] };
    const chaves = [];
    let cursor = mesRealAtual;
    for (let i = 0; i < MESES_HISTORICO_MEDIA; i++) {
      cursor = mesAnteriorDe(cursor);
      chaves.push(cursor);
    }
    const porMes = chaves.map((chaveMes) => {
      const pedidosMes = (pedidos || []).filter((p) => (p.dataPedido || "").slice(0, 7) === chaveMes);
      const pecasMes = (pecas || []).filter((p) => (p.dataPedido || "").slice(0, 7) === chaveMes);
      const mesAnteriorDaquele = mesAnteriorDe(chaveMes);
      const maoDeObraFabiana = custoMaoDeObraFabianaEfetivo(pedidos, chaveMes, mesAnteriorDaquele);
      const vendidoDaquele = vendidoNoMes(pedidos, pecas, chaveMes, planos);
      const ponto = pontoEquilibrioDoMes({
        chaveMes,
        pedidosDoMes: pedidosMes,
        pecasDoMes: pecasMes,
        custoMaoDeObraFabiana: maoDeObraFabiana,
        equipe,
        custoAviamentosPorPecaBase,
        aluguelLoja: custosFixos.aluguelLoja,
        luzLoja: custosFixos.luzLoja,
        aluguelAtelie: custosFixos.aluguelAtelie,
        luzAtelie: custosFixos.luzAtelie,
        prolabore: custosFixos.prolabore,
        custosFixosPJ: custosFixos.custosFixosPJ,
        planoSaudePJ: custosFixos.planoSaudePJ,
        receitaCamisaria: vendidoDaquele.camisaria,
        receitaAlfaiataria: vendidoDaquele.alfaiataria,
      });
      return { chaveMes, ...ponto };
    });
    const media = (campo) => porMes.reduce((s, m) => s + m[campo], 0) / (porMes.length || 1);
    return { camisaria: media("camisaria"), alfaiataria: media("alfaiataria"), meses: porMes };
    // eslint-disable-next-line
  }, [custosFixos.loading, mesRealAtual, pedidos, pecas, planos, equipe, custoAviamentosPorPecaBase]);

  const metaCamisariaFinal = metaCamisaria > 0 ? metaCamisaria : metaCalculada.camisaria;
  const metaAlfaiatariaFinal = metaAlfaiataria > 0 ? metaAlfaiataria : metaCalculada.alfaiataria;
  const metaTotal = (metaCamisariaFinal || 0) + (metaAlfaiatariaFinal || 0) || null;
  const pontoEquilibrioGeral = (metaCalculada.pontoEquilibrioCamisaria || 0) + (metaCalculada.pontoEquilibrioAlfaiataria || 0);

  // Projeção simples: pega o ritmo diário até agora e estica pro mês inteiro
  // — só faz sentido pro mês corrente (mês passado já fechou).
  const hoje = new Date();
  const diaAtual = hoje.getDate();
  const diasNoMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
  const diasRestantes = Math.max(1, diasNoMes - diaAtual + 1);
  const ritmoDiario = diaAtual > 0 ? vendidoAtual.total / diaAtual : 0;
  const projecaoFimDoMes = ritmoDiario * diasNoMes;

  const variacao = vendidoAnterior.total > 0 ? ((vendidoAtual.total - vendidoAnterior.total) / vendidoAnterior.total) * 100 : null;

  return (
    <div>
      <PageTitle eyebrow="Camisaria + Alfaiataria" title="Metas" />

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
          style={{
            background: "#EDEAE0",
            color: ehMesAtual ? TEXT_MUTED : INK,
            padding: "7px 12px",
            borderRadius: 8,
            fontSize: 12,
            fontWeight: 600,
            opacity: ehMesAtual ? 0.6 : 1,
          }}
        >
          mês seguinte <ChevronRight size={14} />
        </button>
        {!ehMesAtual && (
          <button onClick={() => setMesSelecionado(mesRealAtual)} style={{ color: BRASS, fontSize: 12, fontWeight: 600 }}>
            voltar pro mês atual
          </button>
        )}
      </div>

      <div className="grid gap-4 mb-8" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" }}>
        <StatCard label={`Vendido em ${nomeDoMes(mesSelecionado)}`} value={brl(vendidoAtual.total)} icon={Target} />
        <StatCard label={`Vendido em ${nomeDoMes(mesAnterior)}`} value={brl(vendidoAnterior.total)} icon={Layers} />
        <StatCard
          label="Variação vs mês anterior"
          value={variacao !== null ? `${variacao >= 0 ? "+" : ""}${variacao.toFixed(0)}%` : "—"}
          icon={TrendingUp}
          accent={variacao !== null ? (variacao < 0 ? VERMELHO : VERDE) : undefined}
        />
        {ehMesAtual && <StatCard label="Projeção pro fim do mês" value={brl(projecaoFimDoMes)} icon={TrendingUp} />}
      </div>

      <Card style={{ padding: 20 }} className="mb-8">
        <div className="flex items-center gap-2 mb-1">
          <Landmark size={16} color={BRASS} />
          <div className="fx-serif" style={{ fontSize: 15, fontWeight: 600 }}>
            Pago no mês (bate com o extrato bancário)
          </div>
        </div>
        <div style={{ fontSize: 11, color: TEXT_MUTED, marginBottom: 12 }}>
          Diferente da Meta/Ponto de Equilíbrio abaixo (que usa o vencimento e mede o compromisso do mês, pago ou
          não) — aqui é o dinheiro que <strong>de fato saiu da conta</strong> em {nomeDoMes(mesSelecionado)}, pela
          data em que você registrou cada pagamento. Se uma despesa foi paga em partes em meses diferentes, o total
          pago fica todo no mês do pagamento mais recente — não temos ainda um histórico parcela por parcela.
        </div>
        <div className="fx-mono" style={{ fontSize: 22, fontWeight: 700, color: BRASS }}>
          {brl(pagoDoMes)}
        </div>
      </Card>

      {ehMesAtual && (
        <Card style={{ padding: 20 }} className="mb-6">
          <div className="flex items-center justify-between flex-wrap gap-2 mb-1">
            <div className="fx-serif" style={{ fontSize: 16, fontWeight: 600 }}>
              Quanto falta vender esse mês
            </div>
            <div className="flex items-center gap-2">
              <span style={{ fontSize: 11, color: TEXT_MUTED }}>Margem desejada</span>
              <input
                type="number"
                min="0"
                max="95"
                step="1"
                style={{ ...inputStyle, width: 70, padding: "5px 8px", fontSize: 12 }}
                value={margemDesejada}
                onChange={(e) => setMargemDesejada(e.target.value)}
              />
              <span style={{ fontSize: 12, color: TEXT_MUTED }}>%</span>
              <button
                onClick={salvarMargemDesejada}
                style={{ background: margemSalva ? VERDE : INK, color: "#FFF", padding: "5px 12px", borderRadius: 6, fontSize: 11, fontWeight: 600 }}
              >
                {margemSalva ? "Salvo ✓" : "Salvar"}
              </button>
            </div>
          </div>
          <div style={{ fontSize: 11, color: TEXT_MUTED, marginBottom: 16 }}>
            Meta = custo real do mês de cada linha (mão de obra, estrutura, tecido/aviamentos — estimativa por peça,
            igual à da Calculadora de preço mínimo — e a fatia rateada do compartilhado) ÷ margem desejada acima —
            aplicada ao faturamento do mês inteiro. Uma meta definida manualmente em Configurações continua tendo
            prioridade sobre essa calculada. Despesas soltas do Contas a Pagar (fornecedor avulso, manutenção etc)
            não entram aqui — esse é o DRE, com entradas controladas; o Contas a Pagar é o simulador de caixa
            separado.
          </div>
          <BlocoMetaLinha
            titulo="Camisaria"
            Icone={Shirt}
            vendido={vendidoAtual.camisaria}
            meta={metaCamisariaFinal}
            calculada={!(metaCamisaria > 0)}
            metaCalculadaComparar={metaCalculada.camisaria}
            diasRestantes={diasRestantes}
          />
          <BlocoMetaLinha
            titulo="Alfaiataria"
            Icone={Scissors}
            vendido={vendidoAtual.alfaiataria}
            meta={metaAlfaiatariaFinal}
            calculada={!(metaAlfaiataria > 0)}
            metaCalculadaComparar={metaCalculada.alfaiataria}
            diasRestantes={diasRestantes}
          />
          {metaTotal > 0 && (
            <div className="mt-1 pt-3" style={{ borderTop: `1px solid ${LINE}`, fontSize: 11, color: TEXT_MUTED }}>
              Total: {brl(vendidoAtual.total)} de {brl(metaTotal)} ({Math.round((vendidoAtual.total / metaTotal) * 100)}%) —{" "}
              {vendidoAtual.total >= metaTotal ? "meta batida! 🎉" : `faltam ${brl(metaTotal - vendidoAtual.total)}`}
            </div>
          )}
        </Card>
      )}

      {ehMesAtual && pontoEquilibrioGeral > 0 && (
        <Card style={{ padding: 20 }} className="mb-6">
          <div className="fx-serif mb-1" style={{ fontSize: 16, fontWeight: 600 }}>
            Ponto de equilíbrio esse mês (ao vivo)
          </div>
          <div style={{ fontSize: 11, color: TEXT_MUTED, marginBottom: 16 }}>
            O mínimo que precisa entrar pra cobrir o custo do mês, sem margem nenhuma — abaixo disso é prejuízo, em
            cima disso (até a meta) já começa a sobrar alguma coisa, mas só a partir da meta é que sobra a margem
            desejada inteira. <strong>Esse número é parcial</strong> — só conta o que já foi lançado até agora; uma
            despesa variável que ainda não chegou/foi lançada não está aqui, então ele tende a crescer até o mês
            fechar. Pra uma referência mais estável, olha o card de baixo.
          </div>
          <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
            <div>
              <div style={{ fontSize: 11, color: TEXT_MUTED }}>Camisaria</div>
              <div className="fx-mono" style={{ fontSize: 16, fontWeight: 700 }}>{brl(metaCalculada.pontoEquilibrioCamisaria)}</div>
              <div style={{ fontSize: 10, color: vendidoAtual.camisaria >= metaCalculada.pontoEquilibrioCamisaria ? VERDE : VERMELHO }}>
                {vendidoAtual.camisaria >= metaCalculada.pontoEquilibrioCamisaria ? "já cobre o custo" : `faltam ${brl(metaCalculada.pontoEquilibrioCamisaria - vendidoAtual.camisaria)} pra cobrir`}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: TEXT_MUTED }}>Alfaiataria</div>
              <div className="fx-mono" style={{ fontSize: 16, fontWeight: 700 }}>{brl(metaCalculada.pontoEquilibrioAlfaiataria)}</div>
              <div style={{ fontSize: 10, color: vendidoAtual.alfaiataria >= metaCalculada.pontoEquilibrioAlfaiataria ? VERDE : VERMELHO }}>
                {vendidoAtual.alfaiataria >= metaCalculada.pontoEquilibrioAlfaiataria ? "já cobre o custo" : `faltam ${brl(metaCalculada.pontoEquilibrioAlfaiataria - vendidoAtual.alfaiataria)} pra cobrir`}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: TEXT_MUTED }}>Geral (as duas juntas)</div>
              <div className="fx-mono" style={{ fontSize: 16, fontWeight: 700, color: BRASS }}>{brl(pontoEquilibrioGeral)}</div>
              <div style={{ fontSize: 10, color: vendidoAtual.total >= pontoEquilibrioGeral ? VERDE : VERMELHO }}>
                {vendidoAtual.total >= pontoEquilibrioGeral ? "já cobre o custo" : `faltam ${brl(pontoEquilibrioGeral - vendidoAtual.total)} pra cobrir`}
              </div>
            </div>
          </div>
        </Card>
      )}

      {ehMesAtual && (pontoEquilibrioMedioHistorico.camisaria > 0 || pontoEquilibrioMedioHistorico.alfaiataria > 0) && (
        <Card style={{ padding: 20 }} className="mb-6">
          <div className="fx-serif mb-1" style={{ fontSize: 16, fontWeight: 600 }}>
            Ponto de equilíbrio médio — últimos {MESES_HISTORICO_MEDIA} meses fechados
          </div>
          <div style={{ fontSize: 11, color: TEXT_MUTED, marginBottom: 16 }}>
            Referência mais estável que o card de cima: em vez do mês corrente (sempre incompleto até fechar), é a
            média dos últimos {MESES_HISTORICO_MEDIA} meses que já terminaram — {pontoEquilibrioMedioHistorico.meses.map((m) => nomeDoMes(m.chaveMes)).join(", ")}. Usa o custo fixo de hoje (equipe, aluguel etc — não temos
            histórico desses valores mês a mês), mas mão de obra da Fabi, tecido e aviamento são os reais de cada mês
            (peças e pedidos daquele mês), já fechados e completos.
          </div>
          <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
            <div>
              <div style={{ fontSize: 11, color: TEXT_MUTED }}>Camisaria</div>
              <div className="fx-mono" style={{ fontSize: 16, fontWeight: 700 }}>{brl(pontoEquilibrioMedioHistorico.camisaria)}</div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: TEXT_MUTED }}>Alfaiataria</div>
              <div className="fx-mono" style={{ fontSize: 16, fontWeight: 700 }}>{brl(pontoEquilibrioMedioHistorico.alfaiataria)}</div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: TEXT_MUTED }}>Geral (as duas juntas)</div>
              <div className="fx-mono" style={{ fontSize: 16, fontWeight: 700, color: BRASS }}>
                {brl(pontoEquilibrioMedioHistorico.camisaria + pontoEquilibrioMedioHistorico.alfaiataria)}
              </div>
            </div>
          </div>
        </Card>
      )}

      <MetaPorMes pedidos={pedidos} pecas={pecas} metaTotal={metaTotal} />
      <QuantidadePorMes pedidos={pedidos} pecas={pecas} />

      <Card style={{ padding: 20 }}>
        <div className="fx-serif mb-3" style={{ fontSize: 16, fontWeight: 600 }}>
          Vendido por tipo de peça — {nomeDoMes(mesSelecionado)}
        </div>
        {grade.length === 0 && <Empty texto="Nada vendido neste mês ainda." />}
        {grade.map(([tipo, dados]) => (
          <div key={tipo} className="flex items-center justify-between py-2" style={{ borderBottom: `1px solid ${LINE}` }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{tipo}</div>
            <div className="flex items-center gap-4">
              <span className="fx-mono" style={{ fontSize: 12, color: TEXT_MUTED }}>
                {dados.quantidade} un
              </span>
              <span className="fx-mono" style={{ fontSize: 13, fontWeight: 600 }}>
                {brl(dados.valor)}
              </span>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}
