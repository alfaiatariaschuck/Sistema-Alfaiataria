import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Archive,
  BarChart3,
  BookText,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Brain,
  Calculator,
  Camera,
  ClipboardList,
  Eye,
  EyeOff,
  FileText,
  Footprints,
  Gauge,
  Gift,
  GitCompare,
  Layers,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Network,
  PackageCheck,
  PieChart,
  PiggyBank,
  Plus,
  Receipt,
  Ruler,
  Scale,
  Shirt,
  Sparkles,
  Target,
  Scissors,
  Settings,
  ShieldCheck,
  ShoppingCart,
  TrendingUp,
  Trophy,
  UserCheck,
  Users,
  Users2,
  Wallet,
} from "lucide-react";
import { useAuth } from "./contexts/AuthContext";
import { usePedidos } from "./hooks/usePedidos";
import { usePedidosAlfaiataria } from "./hooks/usePedidosAlfaiataria";
import { usePedidosSapatos } from "./hooks/usePedidosSapatos";
import { useModelosSapatos } from "./hooks/useModelosSapatos";
import { useNotasCerebro } from "./hooks/useNotasCerebro";
import { usePlanosAssinatura } from "./hooks/usePlanosAssinatura";
import { useNomesClientes } from "./hooks/useNomesClientes";
import { useHistoricoVendas } from "./hooks/useHistoricoVendas";
import { useTelefonesClientes } from "./hooks/useTelefonesClientes";
import { useEstoqueTecidos } from "./hooks/useEstoqueTecidos";
import { useProvadorTecidos } from "./hooks/useProvadorTecidos";
import { useDespesas } from "./hooks/useDespesas";
import { useEquipeProducao } from "./hooks/useEquipeProducao";
import { useFornecedores } from "./hooks/useFornecedores";
import { useAviamentos } from "./hooks/useAviamentos";
import { usePrevisoesVenda } from "./hooks/usePrevisoesVenda";
import { useNotasVendaFutura } from "./hooks/useNotasVendaFutura";
import { useModelosCamisa, useModelosAlfaiataria } from "./hooks/useModelosCamisa";
import { encontrarOuCriarCliente, renomearCliente, salvarDadosPessoaisCliente } from "./lib/clientes";
import { BRASS, CANVAS, INK, INK_SOFT, TIPOS_SAIDA_SEM_VENDA } from "./lib/constants";
import { hojeISO, mediaDiasProducaoComFallback, mediaDiasProducaoPorTipo, projetarPrevisoesFilaPorEquipe, statusPedidoSemVenda } from "./lib/helpers";
import Dashboard from "./pages/Dashboard";
import DashboardAlfaiataria from "./pages/DashboardAlfaiataria";
import NovoPedido from "./pages/NovoPedido";
import Pedidos from "./pages/Pedidos";
import Doacoes from "./pages/Doacoes";
import Clientes from "./pages/Clientes";
import RankingIndicacao from "./pages/RankingIndicacao";
import Compras from "./pages/Compras";
import Relatorio from "./pages/Relatorio";
import RelatorioAlfaiataria from "./pages/RelatorioAlfaiataria";
import Consolidado from "./pages/Consolidado";
import Entregues from "./pages/Entregues";
import Backup from "./pages/Backup";
import PedidoAlfaiataria from "./pages/PedidoAlfaiataria";
import Orcamento from "./pages/Orcamento";
import PedidosAlfaiataria from "./pages/PedidosAlfaiataria";
import PainelSapatos from "./pages/PainelSapatos";
import PedidoSapatos from "./pages/PedidoSapatos";
import Cerebro from "./pages/Cerebro";
import AgenteConciliador from "./pages/AgenteConciliador";
import AgentesIA from "./pages/AgentesIA";
import MapaRelacoes from "./pages/MapaRelacoes";
import Contabilidade from "./pages/Contabilidade";
import ControleProducao from "./pages/ControleProducao";
import Equipe from "./pages/Equipe";
import Fornecedores from "./pages/Fornecedores";
import Aviamentos from "./pages/Aviamentos";
import HistoricoProducao from "./pages/HistoricoProducao";
import CustosAtelie from "./pages/CustosAtelie";
import CustosCamisaria from "./pages/CustosCamisaria";
import ComparativoMensal from "./pages/ComparativoMensal";
import PedidosVendidos from "./pages/PedidosVendidos";
import ResultadoMensal from "./pages/ResultadoMensal";
import DRE from "./pages/DRE";
import ModelosCamisa from "./pages/ModelosCamisa";
import TecidosAlfaiataria from "./pages/TecidosAlfaiataria";
import PlanosAssinatura from "./pages/PlanosAssinatura";
import Configuracoes from "./pages/Configuracoes";
import EstoqueCamisaria from "./pages/EstoqueCamisaria";
import ContasAPagar from "./pages/ContasAPagar";
import ContasAReceber from "./pages/ContasAReceber";
import Metas from "./pages/Metas";
import VendedorGestao from "./pages/VendedorGestao";
import BuscaGlobal from "./components/BuscaGlobal";
import CalendarioProvas from "./components/CalendarioProvas";
import { supabase } from "./supabaseClient";

const MESES_ANIVERSARIO = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

const NAV = [
  { id: "provador", label: "Provador de Tecidos", icon: Camera, primary: true, grupo: "Provador de Tecidos" },
  { id: "orcamento", label: "Orçamento", icon: Calculator, primary: true, grupo: "Orçamento" },
  { id: "dashboard", label: "Painel Camisaria", icon: LayoutDashboard, primary: true, grupo: "Camisaria" },
  { id: "novo", label: "Pedido Camisas", icon: Plus, primary: true, grupo: "Camisaria" },
  { id: "painel-camisaria-fabiana", label: "Painel Camisaria Fabiana", icon: LayoutDashboard, primary: false, grupo: "Camisaria", subgrupo: "Fabi" },
  { id: "pedidos", label: "Pedidos Fabi", icon: ClipboardList, primary: true, grupo: "Camisaria", subgrupo: "Fabi" },
  { id: "painel-camisaria-aline", label: "Painel Camisaria Aline", icon: LayoutDashboard, primary: false, grupo: "Camisaria", subgrupo: "Aline" },
  { id: "pedidos-aline", label: "Pedidos Aline", icon: ClipboardList, primary: false, grupo: "Camisaria", subgrupo: "Aline" },
  { id: "painel-camisaria-cleci", label: "Painel Camisaria Cleci", icon: LayoutDashboard, primary: false, grupo: "Camisaria", subgrupo: "Cleci" },
  { id: "pedidos-cleci", label: "Pedidos Cleci", icon: ClipboardList, primary: false, grupo: "Camisaria", subgrupo: "Cleci" },
  { id: "pedidos-deivid", label: "Pedidos Deivid", icon: ClipboardList, primary: false, grupo: "Camisaria", subgrupo: "Deivid" },
  { id: "entregues-deivid", label: "Entregues Deivid", icon: Archive, primary: false, grupo: "Camisaria", subgrupo: "Deivid" },
  { id: "doacoes", label: "Doações", icon: Gift, primary: false, grupo: "Camisaria" },
  { id: "modelos-camisa", label: "Tecidos de Camisa", icon: Shirt, primary: false, grupo: "Camisaria" },
  { id: "planos-assinatura", label: "Planos de Assinatura", icon: PackageCheck, primary: false, grupo: "Camisaria" },
  { id: "custos-camisaria", label: "Custos da Camisaria", icon: PiggyBank, primary: false, grupo: "Camisaria" },
  { id: "relatorio", label: "Relatório", icon: FileText, primary: false, grupo: "Camisaria" },
  { id: "vendedor", label: "Vendedor", icon: UserCheck, primary: false, grupo: "Camisaria" },

  { id: "painel-alfaiataria", label: "Painel Alfaiataria", icon: PieChart, primary: false, grupo: "Alfaiataria" },
  { id: "alfaiataria", label: "Pedido Alfaiataria", icon: Scissors, primary: true, grupo: "Alfaiataria" },
  { id: "pedidos-alfaiataria", label: "Pedidos Alfaiataria", icon: ListChecks, primary: true, grupo: "Alfaiataria" },
  { id: "controle-producao", label: "Controle de Produção", icon: Gauge, primary: true, grupo: "Alfaiataria" },
  { id: "calendario-provas", label: "Calendário de Provas", icon: CalendarDays, primary: false, grupo: "Alfaiataria" },
  { id: "historico-producao", label: "Histórico de Produção", icon: BarChart3, primary: false, grupo: "Alfaiataria" },
  { id: "custos-atelie", label: "Custos do Ateliê", icon: PiggyBank, primary: false, grupo: "Alfaiataria" },
  { id: "tecidos-alfaiataria", label: "Tecidos Alfaiataria", icon: Ruler, primary: false, grupo: "Alfaiataria" },
  { id: "relatorio-alfaiataria", label: "Relatório Alfaiataria", icon: FileText, primary: false, grupo: "Alfaiataria" },

  // Aba Sapatos tirada do menu — parceria pausada por enquanto (pedido do
  // Tales, 26/12/2026). Dado e código ficam intactos, é só reativar essas
  // 2 linhas (+ "Sapatos" em GRUPOS_NAV) se a parceria voltar.

  { id: "compras", label: "Compras", icon: ShoppingCart, primary: true, grupo: "Geral" },
  { id: "estoque-camisaria", label: "Estoque de Tecido", icon: PackageCheck, primary: false, grupo: "Geral" },
  { id: "entregues", label: "Entregues", icon: Archive, primary: false, grupo: "Geral" },
  { id: "clientes", label: "Clientes", icon: Users, primary: false, grupo: "Geral" },
  { id: "ranking-indicacao", label: "Ranking de Indicação", icon: Trophy, primary: false, grupo: "Geral" },
  { id: "consolidado", label: "Consolidado", icon: Layers, primary: false, grupo: "Geral" },
  { id: "pedidos-vendidos", label: "Pedidos Vendidos", icon: TrendingUp, primary: false, grupo: "Geral" },
  { id: "comparativo-mensal", label: "Comparativo Mensal", icon: GitCompare, primary: false, grupo: "Geral" },
  { id: "dre", label: "DRE", icon: BookText, primary: false, grupo: "Geral" },
  { id: "resultado-mensal", label: "Resultado do Mês", icon: Scale, primary: false, grupo: "Geral" },
  { id: "metas", label: "Metas", icon: Target, primary: false, grupo: "Geral" },
  { id: "contabilidade", label: "Contabilidade", icon: Calculator, primary: true, grupo: "Geral" },
  { id: "contas-a-pagar", label: "Contas a Pagar", icon: Receipt, primary: false, grupo: "Geral" },
  { id: "contas-a-receber", label: "Contas a Receber", icon: Wallet, primary: false, grupo: "Geral" },
  { id: "cerebro", label: "Cérebro", icon: Brain, primary: false, grupo: "Geral" },
  { id: "agente-conciliador", label: "Agente Conciliador", icon: GitCompare, primary: false, grupo: "Geral" },
  { id: "agentes-ia", label: "Agentes de IA", icon: Sparkles, primary: false, grupo: "Geral" },
  { id: "mapa-relacoes", label: "Mapa de Relações", icon: Network, primary: false, grupo: "Geral" },

  { id: "equipe", label: "Equipe", icon: Users2, primary: false, grupo: "Sistema" },
  { id: "fornecedores", label: "Fornecedores", icon: ShoppingCart, primary: false, grupo: "Sistema" },
  { id: "aviamentos", label: "Aviamentos", icon: PackageCheck, primary: false, grupo: "Sistema" },
  { id: "backup", label: "Backup", icon: ShieldCheck, primary: false, grupo: "Sistema" },
  { id: "config", label: "Configurações", icon: Settings, primary: false, grupo: "Sistema" },
];
const GRUPOS_NAV = ["Provador de Tecidos", "Orçamento", "Camisaria", "Alfaiataria", "Geral", "Sistema"];
const NAV_PRIMARIA = NAV.filter((n) => n.primary);
const NAV_SECUNDARIA = NAV.filter((n) => !n.primary);

export default function Shell() {
  const { sair } = useAuth();
  // Começa no Provador (sem nada sigiloso) em vez do painel com valores —
  // pedido do Tales (14/11/2026): ele abre o sistema direto na frente do
  // cliente, então a primeira tela nunca pode ser financeira.
  const [tab, setTab] = useState("provador");
  const [selecionado, setSelecionado] = useState(null);
  const [erroAutomacao, setErroAutomacao] = useState(null);
  const [selecionadaPeca, setSelecionadaPeca] = useState(null);
  // Qual pedido/peça está com o Provador de Tecidos aberto em modal, pra
  // "Enviar para o pedido" (fase 3) saber onde gravar a configuração
  // escolhida — null = modal fechado. { origem: 'camisa'|'alfaiataria', id, cliente }
  const [provadorModal, setProvadorModal] = useState(null);
  // Guarda de qual aba veio o clique que abriu o pedido/peça (ex: veio do
  // Dashboard, de Contas a Pagar etc.) — assim o botão "voltar" dentro do
  // pedido consegue te devolver pra aba de origem, e não só fechar pro
  // "Pedidos" genérico. Fica null quando a navegação foi direto na
  // própria lista (aí não tem "aba de origem" real, só fecha o detalhe).
  const [tabAntesDoPedido, setTabAntesDoPedido] = useState(null);
  const [tabAntesDaPeca, setTabAntesDaPeca] = useState(null);
  const [mostrarMais, setMostrarMais] = useState(false);
  // Só o grupo da aba atual começa aberto — os outros ficam recolhidos pra
  // lateral não ficar gigante; abrir/fechar não muda a aba selecionada.
  // Todo mundo começa fechado — pedido do Tales (14/11/2026): com o
  // Camisaria sempre aberto, o menu já mostrava "Painel Camisaria
  // Fabiana" (valores) de cara, mesmo sem clicar em nada. Agora só abre
  // o que a pessoa clicar.
  const [gruposAbertos, setGruposAbertos] = useState(() => new Set());
  // "Modo apresentação" (pedido do Tales, 14/11/2026) — ele usa o sistema
  // direto na frente do cliente, então esconde custo/margem (informação
  // gerencial) enquanto ligado; persiste no navegador pra não desligar
  // sozinho se a página recarregar no meio de um atendimento.
  const [modoApresentacao, setModoApresentacao] = useState(() => {
    try {
      return localStorage.getItem("modoApresentacao") === "1";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("modoApresentacao", modoApresentacao ? "1" : "0");
    } catch {
      // localStorage indisponível — modo não persiste entre recarregamentos, sem problema
    }
  }, [modoApresentacao]);

  useEffect(() => {
    const grupo = NAV.find((n) => n.id === tab)?.grupo;
    if (grupo) setGruposAbertos((prev) => (prev.has(grupo) ? prev : new Set(prev).add(grupo)));
  }, [tab]);

  const { pedidos, loading, erro, saving, recarregar, limparErro, criarPedido, atualizarCampo, atualizarSubcampo, pausarPedido, retomarPedido, removerPedido, adicionarTecido, atualizarTecido } =
    usePedidos();

  const {
    pecas,
    loading: loadingPecas,
    erro: erroPecas,
    saving: savingPecas,
    criarPeca,
    duplicarPeca,
    atualizarCampo: atualizarCampoPeca,
    pausarPeca,
    retomarPeca,
    desfazerInicioPeca,
    removerPeca,
    reordenarProducao,
    adicionarTecido: adicionarTecidoPeca,
    atualizarTecido: atualizarTecidoPeca,
    recarregar: recarregarPecas,
  } = usePedidosAlfaiataria();

  const {
    pedidos: pedidosSapatos,
    loading: loadingPedidosSapatos,
    criarPedido: criarPedidoSapato,
    atualizarCampo: atualizarCampoPedidoSapato,
    removerPedido: removerPedidoSapato,
  } = usePedidosSapatos();
  const { modelos: modelosSapatos, adicionarModelo: adicionarModeloSapato, atualizarModelo: atualizarModeloSapato, removerModelo: removerModeloSapato } = useModelosSapatos();

  const { notas: notasCerebro, criarNota: criarNotaCerebro, atualizarCampo: atualizarCampoNotaCerebro, removerNota: removerNotaCerebro } = useNotasCerebro();

  const {
    planos,
    loading: loadingPlanos,
    erro: erroPlanos,
    saving: savingPlanos,
    criarPlano,
    atualizarCampo: atualizarCampoPlano,
    atualizarMedida: atualizarMedidaPlano,
    atualizarDescricao: atualizarDescricaoPlano,
    adicionarTecido: adicionarTecidoPlano,
    atualizarTecido: atualizarTecidoPlano,
    removerPlano,
  } = usePlanosAssinatura();

  const { nomesClientes, clientesBase, recarregarNomesClientes } = useNomesClientes();
  const { historicoVendas } = useHistoricoVendas();
  const { clientesComTelefone } = useTelefonesClientes();
  const {
    estoque: estoqueTecidos,
    movimentos: movimentosEstoque,
    precosHistorico,
    consumoPorTecido,
    cadastrarTecido,
    registrarCompra,
    atualizarValorMetro,
    atualizarPrecoVenda,
    darBaixa: darBaixaEstoque,
    desfazerBaixa,
    removerTecido: removerEstoque,
  } = useEstoqueTecidos();
  const {
    tecidos: tecidosProvador,
    adicionar: adicionarTecidoProvador,
    atualizar: atualizarTecidoProvador,
    remover: removerTecidoProvador,
    enviarConfiguracao: enviarConfiguracaoProvador,
  } = useProvadorTecidos();

  // Ponte com o Provador de Tecidos (iframe em public/provador/index.html,
  // ferramenta da Ana) — ele fala com o sistema por postMessage pra guardar
  // o mostruário no Supabase em vez de só no navegador. Guarda o estado mais
  // recente numa ref pra não precisar reinscrever o listener a cada render.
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
      if (m.type === "provador:fechar") {
        provadorStateRef.current.fecharModal?.();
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
        } else if (m.type === "provador:aniversariantes") {
          // Mesma fonte/critério do card "Aniversariantes do mês" (Painel
          // Camisaria) — clientes_dados_pessoais só é legível pelo dono via
          // RLS, então um login de costureira simplesmente não recebe nada
          // aqui (sem checar papel na mão, a própria RLS já resolve isso).
          const { data } = await supabase
            .from("clientes_dados_pessoais")
            .select("data_nascimento, clientes(nome)")
            .not("data_nascimento", "is", null);
          const hoje = new Date();
          const mesAtual = hoje.getMonth();
          const diaAtual = hoje.getDate();
          const lista = (data || [])
            .map((row) => {
              const [, mes, dia] = row.data_nascimento.split("-").map((n) => parseInt(n, 10));
              return { nome: row.clientes?.nome || "—", mes: mes - 1, dia };
            })
            .filter((c) => c.mes === mesAtual)
            .sort((a, b) => a.dia - b.dia)
            .map((c) => ({ ...c, hoje: c.dia === diaAtual }));
          reply({ lista, mesNome: MESES_ANIVERSARIO[mesAtual] });
        } else if (m.type === "provador:enviar") {
          const ctx = st.modal;
          if (!ctx || !ctx.id) {
            reply({ error: "Nenhum pedido/peça aberto no momento." });
          } else {
            const { pedido: pedidoCfg, texto, imagemDataUrl } = m.payload;
            const imagemUrl = await st.enviarConfiguracao(ctx.origem, ctx.id, imagemDataUrl);
            const valor = { pedido: pedidoCfg, texto, imagemUrl, criadoEm: new Date().toISOString() };
            if (ctx.origem === "camisa") await st.atualizarCampoPedido(ctx.id, "configVisual", valor);
            else await st.atualizarCampoPeca(ctx.id, "configVisual", valor);
            reply({});
          }
        }
      } catch (err) {
        reply({ error: err?.message || "erro desconhecido" });
      }
    }
    window.addEventListener("message", onMensagemProvador);
    return () => window.removeEventListener("message", onMensagemProvador);
  }, []);
  const { despesas, criarDespesa, marcarPaga, atualizarValorPago, atualizarValorTotalDespesa, atualizarVencimentoDespesa, atualizarDespesa, removerDespesa } = useDespesas();
  const { equipe, loading: loadingEquipe, adicionarMembro, atualizarMembro, removerMembro } = useEquipeProducao();
  const { fornecedores, loading: loadingFornecedores, adicionarFornecedor, atualizarFornecedor, removerFornecedor } = useFornecedores();
  const { itens: aviamentos, loading: loadingAviamentos, adicionarItem: adicionarAviamento, atualizarItem: atualizarAviamento, removerItem: removerAviamento, custoPorPecaBase } = useAviamentos();
  const { previsoes, criarPrevisao, atualizarPrevisao, removerPrevisao } = usePrevisoesVenda();
  const { notas: notasVendaFutura, criarNota, removerNota } = useNotasVendaFutura();
  const { modelos: modelosCamisa, loading: loadingModelosCamisa, adicionarModelo, atualizarModelo, removerModelo } = useModelosCamisa();
  const {
    modelos: modelosAlfaiataria,
    loading: loadingModelosAlfaiataria,
    adicionarModelo: adicionarModeloAlfaiataria,
    atualizarModelo: atualizarModeloAlfaiataria,
    removerModelo: removerModeloAlfaiataria,
    importarModelos: importarModelosAlfaiataria,
  } = useModelosAlfaiataria();

  // Receita do mês de cada linha — usada só pra ratear os custos
  // compartilhados da empresa entre Custos do Ateliê e Custos da
  // Camisaria (cada página recebe a receita da linha "de fora").
  const mesAtualStr = hojeISO().slice(0, 7);
  const receitaMesCamisaria = useMemo(
    () =>
      (pedidos || [])
        .filter((p) => !statusPedidoSemVenda(p.status) && p.dataPedido && p.dataPedido.slice(0, 7) === mesAtualStr)
        .reduce((s, p) => s + (parseFloat(p.aReceber?.valor) || 0), 0),
    [pedidos, mesAtualStr]
  );
  const receitaMesAlfaiataria = useMemo(
    () =>
      (pecas || [])
        .filter((p) => !TIPOS_SAIDA_SEM_VENDA.includes(p.tipoSaida) && p.dataPedido && p.dataPedido.slice(0, 7) === mesAtualStr)
        .reduce((s, p) => s + (parseFloat(p.valorVenda) || 0), 0),
    [pecas, mesAtualStr]
  );

  const clientes = useMemo(() => {
    const map = new Map();
    // Parte de TODOS os clientes cadastrados (mesmo os sem pedido ainda —
    // cadastrados manualmente em Clientes), não só de quem já comprou.
    clientesBase.forEach((c) => {
      const key = c.nome.trim().toLowerCase();
      if (!key) return;
      map.set(key, {
        id: c.id,
        nome: c.nome.trim(),
        pedidos: [],
        pecas: [],
        contatadoEm: c.campanha_contatado_em || null,
        donoCarteiraId: c.donoCarteiraId || null,
        origem: c.origem || null,
        indicadoPor: c.indicadoPor || null,
        indicadoPorClienteId: c.indicadoPorClienteId || null,
      });
    });
    pedidos.forEach((p) => {
      const key = p.cliente.trim().toLowerCase();
      if (!key) return;
      if (!map.has(key)) map.set(key, { id: p.clienteId, nome: p.cliente.trim(), pedidos: [], pecas: [] });
      map.get(key).pedidos.push(p);
    });
    pecas.forEach((p) => {
      const key = (p.cliente || "").trim().toLowerCase();
      if (!key) return;
      if (!map.has(key)) map.set(key, { id: p.clienteId, nome: p.cliente.trim(), pedidos: [], pecas: [] });
      map.get(key).pecas.push(p);
    });
    // Vendas da planilha antiga (antes do app) — vinculadas por cliente_id,
    // não entram em pedidos/pecas (não têm medidas nem status de produção).
    const porClienteId = new Map([...map.values()].map((c) => [c.id, c]));
    historicoVendas.forEach((h) => {
      const c = porClienteId.get(h.cliente_id);
      if (!c) return;
      if (!c.historico) c.historico = [];
      c.historico.push(h);
    });
    return [...map.values()]
      .map((c) => ({ ...c, temTelefone: clientesComTelefone.has(c.id) }))
      .sort((a, b) => b.pedidos.length + b.pecas.length - (a.pedidos.length + a.pecas.length));
  }, [pedidos, pecas, clientesBase, historicoVendas, clientesComTelefone]);

  // A lista de pedidos agora é separada por costureira (produção
  // independente) — abrir um pedido de fora (busca, Contas a Receber
  // etc.) precisa cair na aba certa, senão o pedido não aparece lá
  // (cada aba só enxerga os pedidos dela).
  function irPara(id) {
    setTabAntesDoPedido(tab);
    const pedido = pedidos.find((p) => p.id === id);
    const costureira = pedido?.costureira || "Fabiana";
    const tabDoPedido = costureira === "Aline" ? "pedidos-aline" : costureira === "Cleci" ? "pedidos-cleci" : "pedidos";
    setTab(tabDoPedido);
    setSelecionado(id);
  }

  // Passa no lugar de setSelecionado pras telas de Pedidos — fechar o
  // detalhe (id null) devolve pra aba de onde a navegação veio, quando
  // ela veio de fora (irPara). Abrir um pedido (id preenchido) funciona
  // igual antes.
  function fecharOuAbrirPedido(id) {
    if (id === null && tabAntesDoPedido) {
      setTab(tabAntesDoPedido);
      setTabAntesDoPedido(null);
    }
    setSelecionado(id);
  }

  function irParaPeca(id) {
    setTabAntesDaPeca(tab);
    setTab("pedidos-alfaiataria");
    setSelecionadaPeca(id);
  }

  // Plano de Assinatura não tem "detalhe" próprio fora da lista (o
  // expandir/recolher é estado local da própria tela) — só leva pra lá,
  // sem abrir já um plano específico.
  function irParaPlano() {
    setTab("planos-assinatura");
  }

  function fecharOuAbrirPeca(id) {
    if (id === null && tabAntesDaPeca) {
      setTab(tabAntesDaPeca);
      setTabAntesDaPeca(null);
    }
    setSelecionadaPeca(id);
  }

  async function cadastrarClienteManual(nome, dadosPessoais) {
    const clienteId = await encontrarOuCriarCliente(nome);
    await salvarDadosPessoaisCliente(clienteId, dadosPessoais);
    await recarregarNomesClientes();
  }

  // Corrige erro de digitação no nome de um cliente já lançado — atualiza
  // em cascata em pedidos, peças e Clientes, já que tudo é ligado por
  // clienteId, não por texto solto.
  async function renomearClienteGlobal(clienteId, novoNome) {
    await renomearCliente(clienteId, novoNome);
    await Promise.all([recarregar(), recarregarPecas(), recarregarNomesClientes()]);
  }

  async function salvarNovoPedido(p) {
    const { id, clienteId } = await criarPedido(p);
    await salvarDadosPessoaisCliente(clienteId, p.dadosPessoais);
    await recarregarNomesClientes();
    // Cada costureira tem sua própria aba agora — cai na dela, senão o
    // pedido recém-criado não aparece na lista (ex.: Aline/Cleci caindo
    // em "Pedidos Fabi", que só mostra os dela).
    setTab(p.costureira === "Aline" ? "pedidos-aline" : p.costureira === "Cleci" ? "pedidos-cleci" : "pedidos");
    setSelecionado(id);
  }

  async function salvarNovaPeca(p) {
    const { id, clienteId } = await criarPeca(p);
    await salvarDadosPessoaisCliente(clienteId, p.dadosPessoais);
    await recarregarNomesClientes();
    irParaPeca(id);
  }

  async function salvarNovoPedidoSapato(p) {
    const { clienteId } = await criarPedidoSapato(p);
    await salvarDadosPessoaisCliente(clienteId, p.dadosPessoais);
    await recarregarNomesClientes();
    setTab("painel-sapatos");
  }

  async function salvarNovoPlano(p) {
    await criarPlano({
      cliente: p.cliente,
      vendedor: p.vendedor,
      quantidade: p.quantidade,
      dataVenda: p.dataPedido,
      valorReceber: p.aReceber.valor,
      statusPagamentoVenda: p.aReceber.statusPagamento,
      pagamentoDividido: p.pagamentoDividido,
      valorEntrada: p.valorEntrada,
      statusEntrada: p.statusEntrada,
      valorRestante: p.valorRestante,
      statusRestante: p.statusRestante,
      valorFabiana: p.pagoFabiana.valor,
      formaPagamento: p.formaPagamento,
      medidas: p.medidas,
      descricao: p.descricao,
      tecidos: p.tecidos,
      observacoes: p.observacoes,
    });
    await recarregarNomesClientes();
    setTab("planos-assinatura");
  }

  async function converterPedidoEmPlano(p) {
    await criarPlano({
      cliente: p.cliente,
      vendedor: p.vendedor,
      quantidade: p.quantidade,
      qtEntregue: p.qtEntregue,
      dataVenda: p.dataPedido,
      valorReceber: p.aReceber.valor,
      statusPagamentoVenda: p.aReceber.statusPagamento,
      pagamentoDividido: p.pagamentoDividido,
      valorEntrada: p.valorEntrada,
      statusEntrada: p.statusEntrada,
      valorRestante: p.valorRestante,
      statusRestante: p.statusRestante,
      valorFabiana: p.pagoFabiana.valor,
      formaPagamento: p.formaPagamento,
      medidas: p.medidas,
      descricao: p.descricao,
      tecidos: p.tecidos,
      observacoes: p.observacoes,
    });
    await removerPedido(p.id);
    await recarregarNomesClientes();
    setSelecionado(null);
    setTab("planos-assinatura");
  }

  // tecidoIndices (opcional): quais itens da lista de tecidos do plano (já
  // lançada com código, fornecedor etc.) viram o pedido deste mês — pedido
  // do Tales pra poder escolher (inclusive mais de um, ex: 2 camisas pro
  // mesmo cliente nesse mês), em vez de misturar tudo numa emissão só.
  // Sem índices (plano antigo, sem tecido discriminado por item), mantém o
  // comportamento de sempre: manda a lista inteira, quantidade 1.
  async function emitirPedidoDoPlano(plano, tecidoIndices) {
    const indices = tecidoIndices == null ? [] : Array.isArray(tecidoIndices) ? tecidoIndices : [tecidoIndices];
    const itensSelecionados = indices.map((i) => plano.tecidos?.[i]).filter(Boolean);
    const quantidade = itensSelecionados.length ? itensSelecionados.reduce((s, it) => s + (Number(it.qtd) || 1), 0) : 1;
    const { id } = await criarPedido({
      cliente: plano.cliente,
      vendedor: plano.vendedor,
      dataPedido: hojeISO(),
      previsaoEntrega: "",
      quantidade,
      status: "Aguardando Produção",
      qtEntregue: 0,
      // A venda já foi contada na data da venda do plano — a emissão mensal
      // só controla produção/entrega, não gera receita nova.
      aReceber: { valor: "", statusPagamento: "Pendente" },
      pagamentoDividido: false,
      valorEntrada: "",
      statusEntrada: "Pendente",
      valorRestante: "",
      statusRestante: "Pendente",
      formaPagamento: plano.formaPagamento,
      recompra: true,
      assinatura: false,
      origemPlanoId: plano.id,
      pagoFabiana: { valor: plano.valorFabiana, statusPagamento: "Pendente" },
      pagamentoFabianaDividido: false,
      valorEntradaFabiana: "",
      statusEntradaFabiana: "Pendente",
      valorRestanteFabiana: "",
      statusRestanteFabiana: "Pendente",
      medidas: plano.medidas,
      descricao: plano.descricao,
      tecidos: itensSelecionados.length
        ? itensSelecionados
        : plano.tecidos && plano.tecidos.length
          ? plano.tecidos
          : [{ codigo: "", qtd: 1, numero: "", fornecedor: "", comprado: false }],
      observacoes: plano.observacoes,
    });
    for (const i of indices) await atualizarTecidoPlano(plano.id, i, "emitido", true);
    await atualizarCampoPlano(plano.id, "qtEntregue", (plano.qtEntregue || 0) + quantidade);
    await recarregarNomesClientes();
    irPara(id);
  }

  // Gera (ou atualiza) a despesa da Fabiana em Contas a Pagar — ação
  // manual, disparada só pelo botão "Gerar no Contas a Pagar" na ficha
  // do pedido (pedido explícito do Tales: o cálculo automático de antes
  // — disparado sozinho ao mudar status/quantidade — ficava confuso e
  // difícil de acompanhar). O dono escolhe quantas camisas está pagando
  // agora e o valor; a baixa (marcar como paga) continua sendo feita só
  // em Contas a Pagar, de onde o status volta sozinho pro pedido
  // (sincronizarPagamentoFabiana, abaixo).
  async function gerarDespesaFabianaDoPedido(pedidoId, { quantidade, valor }) {
    const pedido = pedidos.find((p) => p.id === pedidoId);
    if (!pedido) return;
    const valorNum = parseFloat(valor) || 0;
    if (valorNum <= 0) return;
    const qtdNum = parseInt(quantidade, 10) || parseInt(pedido.quantidade, 10) || 1;
    try {
      const existente = despesas.find((d) => d.pedidoId === pedidoId);
      if (existente) {
        const resultado = await atualizarValorTotalDespesa(existente.id, valorNum, qtdNum);
        await sincronizarPagamentoFabiana(resultado);
      } else {
        const nomeCosteira = pedido.costureira || "Fabiana";
        await criarDespesa({
          descricao: `Mão de obra ${nomeCosteira} — ${pedido.cliente}`,
          categoria: "Salários",
          fornecedor: nomeCosteira,
          valor: valorNum,
          frete: 0,
          vencimento: hojeISO(),
          recorrente: false,
          linha: "Camisaria",
          valorCamisaria: "",
          valorAlfaiataria: "",
          pedidoId,
          quantidadeCamisas: qtdNum,
        });
      }
      await atualizarSubcampo(pedidoId, "pagoFabiana", "valor", valorNum.toFixed(2));
      await atualizarSubcampo(pedidoId, "pagoFabiana", "qtdCamisas", qtdNum);
    } catch (e) {
      setErroAutomacao(`Não consegui gerar a despesa da Fabiana (${e.message}). Lance manualmente em Contas a Pagar dessa vez.`);
    }
  }

  // Sincroniza o status de pagamento da Fabiana no pedido com a despesa
  // vinculada em Contas a Pagar — só na direção despesa→pedido, e só no
  // resultado final: pagamento parcial em Contas a Pagar não mexe no
  // pedido, só quando a despesa fica totalmente paga (aí marca "Pago"
  // no pedido) ou volta a não estar mais totalmente paga (reabriu — aí
  // volta pra "Pendente"). Assim o dono só precisa dar baixa uma vez,
  // em Contas a Pagar, e não precisa mais espelhar isso no pedido.
  async function sincronizarPagamentoFabiana(resultado) {
    if (!resultado?.pedidoId) return;
    const novoStatus = resultado.status === "Pago" ? "Pago" : "Pendente";
    await atualizarSubcampo(resultado.pedidoId, "pagoFabiana", "statusPagamento", novoStatus);
  }

  async function marcarPagaDespesa(id) {
    const resultado = await marcarPaga(id);
    await sincronizarPagamentoFabiana(resultado);
  }

  async function atualizarValorPagoDespesa(id, novoValorPago, dataPagamento, valorPagoCamisaria, valorPagoAlfaiataria) {
    const resultado = await atualizarValorPago(id, novoValorPago, dataPagamento, valorPagoCamisaria, valorPagoAlfaiataria);
    await sincronizarPagamentoFabiana(resultado);
  }

  // Reabre a despesa da Fabiana vinculada a esse pedido — atalho direto
  // do próprio pedido, sem precisar ir em Contas a Pagar procurar nas
  // "Últimas Pagas". Cobre o caso de "marquei como pago sem querer, não
  // paguei ela de verdade": zera o valor pago da despesa (mesma conta
  // do botão "Reabrir" de lá) e o pedido sincroniza sozinho de volta
  // pra Pendente. Se o pedido nunca teve despesa gerada (nunca clicou
  // em "Gerar no Contas a Pagar"), não tem o que reabrir — só corrige o
  // status aqui pra não ficar "Pago" sem despesa nenhuma por trás.
  async function reabrirPagamentoFabianaDoPedido(pedidoId) {
    const despesa = despesas.find((d) => d.pedidoId === pedidoId);
    if (despesa) {
      await atualizarValorPagoDespesa(despesa.id, 0);
      return;
    }
    await atualizarSubcampo(pedidoId, "pagoFabiana", "statusPagamento", "Pendente");
  }

  // Medida é campo solto demais pra passar por atualizarSubcampo (que só
  // conhece aReceber/pagoFabiana) — teria o update pro Supabase ignorado
  // em silêncio (nenhuma coluna mapeada) enquanto o estado local parecia
  // salvo normalmente. Mesmo padrão já usado em atualizarMedidaPeca
  // (alfaiataria): monta o objeto `medidas` inteiro e grava via
  // atualizarCampo, que sabe gravar a coluna "medidas" (JSON).
  function atualizarMedidaPedido(pedidoId, label, valor) {
    const pedido = pedidos.find((p) => p.id === pedidoId);
    const medidas = { ...(pedido?.medidas || {}), [label]: valor };
    atualizarCampo(pedidoId, "medidas", medidas);
  }

  // Mesmo problema da medida: "descricao" (características da camisa —
  // gola, punho etc.) também é coluna JSON inteira, não subcampo de
  // aReceber/pagoFabiana — tinha o mesmo risco de update silenciosamente
  // ignorado via atualizarSubcampo.
  function atualizarDescricaoPedido(pedidoId, label, valor) {
    const pedido = pedidos.find((p) => p.id === pedidoId);
    const descricao = { ...(pedido?.descricao || {}), [label]: valor };
    atualizarCampo(pedidoId, "descricao", descricao);
  }

  async function atualizarCampoPedido(pedidoId, campo, valor) {
    await atualizarCampo(pedidoId, campo, valor);
  }

  async function atualizarSubcampoPedido(pedidoId, grupo, sub, valor) {
    await atualizarSubcampo(pedidoId, grupo, sub, valor);
  }

  const acoesPedido = {
    onCampo: atualizarCampoPedido,
    onGerarDespesaFabiana: gerarDespesaFabianaDoPedido,
    onSub: atualizarSubcampoPedido,
    onMedida: atualizarMedidaPedido,
    onDescricao: atualizarDescricaoPedido,
    onPausar: pausarPedido,
    onRetomar: retomarPedido,
    onReabrirPagamentoFabiana: reabrirPagamentoFabianaDoPedido,
    onRemover: (id) => {
      removerPedido(id);
      setSelecionado(null);
    },
    onAddTecido: adicionarTecido,
    onTecido: atualizarTecido,
    onConverterPlano: converterPedidoEmPlano,
    estoqueTecidos,
    onDarBaixaEstoque: darBaixaEstoque,
    onDesfazerBaixaEstoque: desfazerBaixa,
    modelosCamisa,
    onCriarModeloCamisa: adicionarModelo,
    custoAviamentosPorPecaBase: custoPorPecaBase,
    despesas,
    onRenomearCliente: renomearClienteGlobal,
    clientesBase,
    nomesClientes,
    onIndicadorVinculado: recarregarNomesClientes,
    modoApresentacao,
  };

  function atualizarMedidaPeca(pecaId, secKey, label, valor) {
    const peca = pecas.find((p) => p.id === pecaId);
    const medidas = { ...(peca?.medidas || {}), [secKey]: { ...(peca?.medidas?.[secKey] || {}), [label]: valor } };
    atualizarCampoPeca(pecaId, "medidas", medidas);
  }
  function atualizarCaracteristicaPeca(pecaId, label, valor) {
    const peca = pecas.find((p) => p.id === pecaId);
    const caracteristicas = { ...(peca?.caracteristicas || {}), [label]: valor };
    atualizarCampoPeca(pecaId, "caracteristicas", caracteristicas);
  }
  function atualizarResponsavelSecaoPeca(pecaId, secKey, nome) {
    const peca = pecas.find((p) => p.id === pecaId);
    const responsaveisSecoes = { ...(peca?.responsaveisSecoes || {}), [secKey]: nome };
    atualizarCampoPeca(pecaId, "responsaveisSecoes", responsaveisSecoes);
  }

  const mediaDiasProducaoAlfaiataria = useMemo(() => mediaDiasProducaoComFallback(pecas), [pecas]);
  const mediaDiasPorTipoAlfaiataria = useMemo(() => {
    const cache = new Map();
    return (tipoPeca) => {
      if (!cache.has(tipoPeca)) cache.set(tipoPeca, mediaDiasProducaoPorTipo(pecas, tipoPeca));
      return cache.get(tipoPeca);
    };
  }, [pecas]);
  const pecasAbertasAlfaiataria = useMemo(() => pecas.filter((p) => p.status !== "Entregue"), [pecas]);
  const previsoesFilaAlfaiataria = useMemo(
    () => projetarPrevisoesFilaPorEquipe(pecasAbertasAlfaiataria, (p) => mediaDiasPorTipoAlfaiataria(p.tipoPeca), equipe),
    [pecasAbertasAlfaiataria, mediaDiasPorTipoAlfaiataria, equipe]
  );

  const acoesPeca = {
    pecasTodas: pecas,
    equipe,
    onCampo: atualizarCampoPeca,
    onPausar: pausarPeca,
    onRetomar: retomarPeca,
    onDesfazerInicio: desfazerInicioPeca,
    mediaDiasPorTipo: mediaDiasPorTipoAlfaiataria,
    previsoesFila: previsoesFilaAlfaiataria,
    onMedida: atualizarMedidaPeca,
    onCaracteristica: atualizarCaracteristicaPeca,
    onResponsavelSecao: atualizarResponsavelSecaoPeca,
    onRemover: (id) => {
      removerPeca(id);
      setSelecionadaPeca(null);
    },
    onDuplicar: async (id) => {
      const { id: novoId } = await duplicarPeca(id);
      irParaPeca(novoId);
    },
    onAddTecido: adicionarTecidoPeca,
    onTecido: atualizarTecidoPeca,
    modelosAlfaiataria,
    onCriarModeloAlfaiataria: adicionarModeloAlfaiataria,
    estoqueTecidos,
    onDarBaixaEstoque: darBaixaEstoque,
    onDesfazerBaixaEstoque: desfazerBaixa,
    custoAviamentosPorPecaBase: custoPorPecaBase,
    onRenomearCliente: renomearClienteGlobal,
    clientesBase,
    nomesClientes,
    onIndicadorVinculado: recarregarNomesClientes,
    onAbrirProvador: (cliente) => setProvadorModal({ origem: "alfaiataria", id: selecionadaPeca, cliente }),
    modoApresentacao,
  };

  // Mantém o handler do postMessage (registrado uma vez, ver useEffect lá em
  // cima) com acesso ao que ele precisa pra "Enviar para o pedido": os
  // updaters de campo, o upload da imagem e o modal aberto no momento —
  // tudo via ref, pra não precisar reinscrever o listener a cada render.
  provadorStateRef.current.atualizarCampoPedido = atualizarCampoPedido;
  provadorStateRef.current.atualizarCampoPeca = atualizarCampoPeca;
  provadorStateRef.current.enviarConfiguracao = enviarConfiguracaoProvador;
  provadorStateRef.current.modal = provadorModal;
  provadorStateRef.current.fecharModal = () => setProvadorModal(null);

  return (
    <div style={{ background: CANVAS, minHeight: "100vh", fontFamily: "'Inter', sans-serif", color: INK }}>
      <button
        type="button"
        onClick={() => setModoApresentacao((v) => !v)}
        title="Esconde custo e margem (informações gerenciais) enquanto estiver ligado — útil na frente do cliente."
        className="flex items-center gap-1.5"
        style={{
          position: "fixed",
          top: 12,
          right: 12,
          zIndex: 50,
          padding: "8px 14px",
          borderRadius: 999,
          border: "none",
          fontSize: 12,
          fontWeight: 700,
          cursor: "pointer",
          boxShadow: "0 2px 10px rgba(0,0,0,0.25)",
          background: modoApresentacao ? "#9C2B2B" : "#FFFFFF",
          color: modoApresentacao ? "#FFFFFF" : INK,
        }}
      >
        {modoApresentacao ? <EyeOff size={14} /> : <Eye size={14} />}
        {modoApresentacao ? "Modo cliente — ligado" : "Modo cliente"}
      </button>
      <div className="flex min-h-screen">
        <aside style={{ background: INK, width: 220, flexShrink: 0 }} className="hidden md:flex flex-col">
          <div className="px-6 pt-8 pb-6">
            <div className="flex items-center gap-2">
              <Ruler size={20} color={BRASS} />
              <span className="fx-serif" style={{ color: "#F0EEEA", fontSize: 18, fontWeight: 600 }}>
                Schuck
              </span>
            </div>
            <div style={{ color: "#8593A3", fontSize: 11, letterSpacing: 1 }} className="mt-1 uppercase">
              Controle de Pedidos
            </div>
          </div>
          <nav className="flex-1 px-3 overflow-y-auto">
            {GRUPOS_NAV.map((grupo, grupoIdx) => {
              const itensGrupo = NAV.filter((n) => n.grupo === grupo);
              const aberto = gruposAbertos.has(grupo);
              return (
                <div key={grupo} className="mb-2">
                  <button
                    onClick={() =>
                      setGruposAbertos((prev) => {
                        const proximo = new Set(prev);
                        if (proximo.has(grupo)) proximo.delete(grupo);
                        else proximo.add(grupo);
                        return proximo;
                      })
                    }
                    className="w-full flex items-center justify-between px-3 py-2"
                  >
                    <span style={{ color: "#6E7883", fontSize: 10.5, fontWeight: 600, letterSpacing: 1.6 }} className="uppercase">
                      {String(grupoIdx + 1).padStart(2, "0")} / {grupo}
                    </span>
                    {aberto ? <ChevronDown size={13} color="#6E7883" /> : <ChevronRight size={13} color="#6E7883" />}
                  </button>
                  {aberto &&
                    itensGrupo.map((item, i) => {
                      const active = tab === item.id;
                      // Subgrupo (ex: Fabi/Aline/Cleci dentro de Camisaria) — um
                      // rotulozinho só quando muda em relação ao item anterior,
                      // pra agrupar visualmente sem virar outro nível clicável.
                      const subgrupoAnterior = i > 0 ? itensGrupo[i - 1].subgrupo : undefined;
                      const mostrarSubgrupo = item.subgrupo && item.subgrupo !== subgrupoAnterior;
                      return (
                        <React.Fragment key={item.id}>
                          {mostrarSubgrupo && (
                            <div style={{ color: "#4E5964", fontSize: 10, fontWeight: 700, letterSpacing: 1, padding: "6px 12px 2px" }} className="uppercase">
                              {item.subgrupo}
                            </div>
                          )}
                          <button
                            onClick={() => {
                              setTab(item.id);
                              setSelecionado(null);
                              setSelecionadaPeca(null);
                            }}
                            className="w-full text-left px-3 py-2"
                            style={{
                              background: active ? "rgba(240,238,234,0.05)" : "transparent",
                              color: active ? "#F0EEEA" : "#9199A3",
                              fontSize: 13.5,
                              fontWeight: active ? 600 : 400,
                              paddingLeft: item.subgrupo ? 20 : 12,
                              transition: "all .15s",
                            }}
                          >
                            {item.label}
                          </button>
                        </React.Fragment>
                      );
                    })}
                </div>
              );
            })}
          </nav>
          <button onClick={sair} className="mx-3 mb-2 flex items-center gap-3 px-3 py-2.5 rounded" style={{ color: "#A9B4C0", fontSize: 13, fontWeight: 500 }}>
            <LogOut size={15} /> Sair
          </button>
          <div className="px-6 py-5" style={{ color: "#6B7A8C", fontSize: 11 }}>
            {saving || savingPecas || savingPlanos ? "Salvando…" : "Sincronizado"}
          </div>
        </aside>

        <div className="md:hidden fixed bottom-0 left-0 right-0 z-20" style={{ background: INK, borderTop: `1px solid ${INK_SOFT}` }}>
          <div className="flex justify-around py-2">
            {NAV_PRIMARIA.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setTab(item.id);
                    setSelecionado(null);
                    setSelecionadaPeca(null);
                    setMostrarMais(false);
                  }}
                  className="flex flex-col items-center gap-0.5 px-2 py-1"
                >
                  <Icon size={18} color={active ? BRASS : "#8593A3"} />
                  <span style={{ fontSize: 9, color: active ? "#FFF" : "#8593A3" }}>{item.label}</span>
                </button>
              );
            })}
            <button onClick={() => setMostrarMais(true)} className="flex flex-col items-center gap-0.5 px-2 py-1">
              <Menu size={18} color={NAV_SECUNDARIA.some((n) => n.id === tab) ? BRASS : "#8593A3"} />
              <span style={{ fontSize: 9, color: NAV_SECUNDARIA.some((n) => n.id === tab) ? "#FFF" : "#8593A3" }}>Mais</span>
            </button>
          </div>
        </div>

        {mostrarMais && (
          <div className="md:hidden" style={{ position: "fixed", inset: 0, background: "rgba(22,33,46,0.6)", zIndex: 30 }} onClick={() => setMostrarMais(false)}>
            <div
              style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: INK, borderRadius: "16px 16px 0 0", padding: "20px 12px 28px" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ color: "#8593A3", fontSize: 11, textTransform: "uppercase", letterSpacing: 1, padding: "0 12px 12px" }}>Mais opções</div>
              {NAV_SECUNDARIA.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setTab(item.id);
                      setSelecionado(null);
                      setSelecionadaPeca(null);
                      setMostrarMais(false);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-3 rounded"
                    style={{ background: active ? INK_SOFT : "transparent", color: active ? "#FFF" : "#A9B4C0", fontSize: 15, fontWeight: 500 }}
                  >
                    <Icon size={18} /> {item.label}
                  </button>
                );
              })}
              <button onClick={sair} className="w-full flex items-center gap-3 px-3 py-3 rounded" style={{ color: "#A9B4C0", fontSize: 15, fontWeight: 500 }}>
                <LogOut size={18} /> Sair
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 px-5 md:px-10 py-8 pb-24 md:pb-8" style={{ maxWidth: 1100 }}>
          <div className="mb-5">
            <BuscaGlobal pedidos={pedidos} pecas={pecas} irPara={irPara} irParaPeca={irParaPeca} />
          </div>
          {erroAutomacao && (
            <div className="mb-4 px-4 py-3 rounded flex items-start justify-between gap-3" style={{ background: "#F6E3D9", color: "#9C4A1E" }}>
              <div className="flex items-start gap-2">
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} /> <span>{erroAutomacao}</span>
              </div>
              <button onClick={() => setErroAutomacao(null)} style={{ fontSize: 12, fontWeight: 600, flexShrink: 0 }}>
                fechar
              </button>
            </div>
          )}
          {(erro || erroPecas || erroPlanos) && (
            <div className="mb-4 px-4 py-3 rounded" style={{ background: "#F6E3D9", color: "#9C4A1E" }}>
              <div className="flex items-start gap-2">
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} /> <span>{erro || erroPecas || erroPlanos}</span>
              </div>
              <button
                onClick={() => {
                  limparErro();
                  recarregar();
                }}
                className="mt-2"
                style={{ background: "#9C4A1E", color: "#FFF", padding: "6px 14px", borderRadius: 6, fontSize: 12, fontWeight: 600 }}
              >
                Recarregar dados
              </button>
            </div>
          )}
          {loading ? (
            <div style={{ color: "#6E7883" }}>Carregando…</div>
          ) : (
            <>
              {tab === "dashboard" && (
                <Dashboard
                  pedidos={pedidos}
                  pecas={pecas}
                  despesas={despesas}
                  estoqueTecidos={estoqueTecidos}
                  irPara={irPara}
                  irParaTab={setTab}
                  onMarcarTecido={(id, valor) => atualizarCampoPedido(id, "statusTecido", valor)}
                />
              )}
              {tab === "painel-camisaria-fabiana" && (
                <Dashboard
                  pedidos={pedidos.filter((p) => (p.costureira || "Fabiana") === "Fabiana")}
                  pecas={pecas}
                  despesas={despesas}
                  estoqueTecidos={estoqueTecidos}
                  irPara={irPara}
                  irParaTab={setTab}
                  onMarcarTecido={(id, valor) => atualizarCampoPedido(id, "statusTecido", valor)}
                  eyebrow="Visão geral — camisaria"
                  titulo="Painel Camisaria Fabiana"
                  nomeCosteira="Fabiana"
                  mostrarExtras={false}
                />
              )}
              {tab === "painel-camisaria-cleci" && (
                <Dashboard
                  pedidos={pedidos.filter((p) => p.costureira === "Cleci")}
                  pecas={pecas}
                  despesas={despesas}
                  estoqueTecidos={estoqueTecidos}
                  irPara={irPara}
                  irParaTab={setTab}
                  onMarcarTecido={(id, valor) => atualizarCampoPedido(id, "statusTecido", valor)}
                  eyebrow="Visão geral — camisaria"
                  titulo="Painel Camisaria Cleci"
                  nomeCosteira="Cleci"
                  mostrarExtras={false}
                />
              )}
              {tab === "painel-camisaria-aline" && (
                <Dashboard
                  pedidos={pedidos.filter((p) => p.costureira === "Aline")}
                  pecas={pecas}
                  despesas={despesas}
                  estoqueTecidos={estoqueTecidos}
                  irPara={irPara}
                  irParaTab={setTab}
                  onMarcarTecido={(id, valor) => atualizarCampoPedido(id, "statusTecido", valor)}
                  eyebrow="Visão geral — camisaria"
                  titulo="Painel Camisaria Aline"
                  nomeCosteira="Aline"
                  mostrarExtras={false}
                />
              )}
              {tab === "novo" && (
                <NovoPedido
                  onSalvar={salvarNovoPedido}
                  onSalvarPlano={salvarNovoPlano}
                  nomesClientes={nomesClientes}
                  clientesBase={clientesBase}
                  pedidos={pedidos}
                  estoqueTecidos={estoqueTecidos}
                  modelosCamisa={modelosCamisa}
                  onCriarModeloCamisa={adicionarModelo}
                  custoAviamentosPorPecaBase={custoPorPecaBase}
                  modoApresentacao={modoApresentacao}
                />
              )}
              {tab === "estoque-camisaria" && (
                <EstoqueCamisaria
                  estoque={estoqueTecidos}
                  movimentos={movimentosEstoque}
                  precosHistorico={precosHistorico}
                  consumoPorTecido={consumoPorTecido}
                  pedidos={pedidos}
                  pecas={pecas}
                  planos={planos}
                  onCadastrar={cadastrarTecido}
                  onRegistrarCompra={registrarCompra}
                  onAtualizarValorMetro={atualizarValorMetro}
                  onAtualizarPrecoVenda={atualizarPrecoVenda}
                  onRemover={removerEstoque}
                  custoAviamentosPorPecaBase={custoPorPecaBase}
                />
              )}
              {tab === "pedidos" && (
                <Pedidos
                  pedidos={pedidos.filter((p) => (p.costureira || "Fabiana") === "Fabiana")}
                  titulo="Pedidos Fabi"
                  selecionado={selecionado}
                  setSelecionado={fecharOuAbrirPedido}
                  {...acoesPedido}
                />
              )}
              {tab === "pedidos-aline" && (
                <Pedidos
                  pedidos={pedidos.filter((p) => p.costureira === "Aline")}
                  titulo="Pedidos Aline"
                  selecionado={selecionado}
                  setSelecionado={fecharOuAbrirPedido}
                  {...acoesPedido}
                />
              )}
              {tab === "pedidos-cleci" && (
                <Pedidos
                  pedidos={pedidos.filter((p) => p.costureira === "Cleci")}
                  titulo="Pedidos Cleci"
                  selecionado={selecionado}
                  setSelecionado={fecharOuAbrirPedido}
                  {...acoesPedido}
                />
              )}
              {tab === "pedidos-deivid" && (
                <Pedidos
                  pedidos={pedidos.filter((p) => (p.vendedor || "").trim().toLowerCase().includes("deivid"))}
                  titulo="Pedidos Deivid"
                  nomeCronograma="Deivid"
                  selecionado={selecionado}
                  setSelecionado={fecharOuAbrirPedido}
                  {...acoesPedido}
                />
              )}
              {tab === "doacoes" && (
                <Doacoes pedidos={pedidos} selecionado={selecionado} setSelecionado={fecharOuAbrirPedido} {...acoesPedido} />
              )}
              {tab === "entregues-deivid" && !loadingPecas && (
                <Entregues
                  pedidos={pedidos.filter((p) => (p.vendedor || "").trim().toLowerCase().includes("deivid"))}
                  pecas={[]}
                  irPara={irPara}
                  irParaPeca={irParaPeca}
                  titulo="Entregues Deivid"
                  ocultarToggleTipo
                />
              )}
              {tab === "modelos-camisa" && (
                <ModelosCamisa
                  modelos={modelosCamisa}
                  loading={loadingModelosCamisa}
                  pedidos={pedidos}
                  onAdicionar={adicionarModelo}
                  onCampo={atualizarModelo}
                  onRemover={removerModelo}
                  custoAviamentosPorPecaBase={custoPorPecaBase}
                />
              )}
              {tab === "entregues" && !loadingPecas && <Entregues pedidos={pedidos} pecas={pecas} irPara={irPara} irParaPeca={irParaPeca} />}
              {tab === "clientes" && (
                <Clientes clientes={clientes} irParaPedido={irPara} irParaPeca={irParaPeca} onCadastrar={cadastrarClienteManual} recarregarClientes={recarregarNomesClientes} />
              )}
              {tab === "ranking-indicacao" && <RankingIndicacao clientesBase={clientesBase} />}
              {tab === "contas-a-pagar" && (
                <ContasAPagar
                  pedidos={pedidos}
                  pecas={pecas}
                  planos={planos}
                  despesas={despesas}
                  previsoes={previsoes}
                  notas={notasVendaFutura}
                  onCriarDespesa={criarDespesa}
                  onMarcarPaga={marcarPagaDespesa}
                  onAtualizarValorPago={atualizarValorPagoDespesa}
                  onAtualizarDespesa={atualizarDespesa}
                  onAtualizarVencimentoDespesa={atualizarVencimentoDespesa}
                  onRemoverDespesa={removerDespesa}
                  onCriarPrevisao={criarPrevisao}
                  onAtualizarPrevisao={atualizarPrevisao}
                  onRemoverPrevisao={removerPrevisao}
                  onCriarNota={criarNota}
                  onRemoverNota={removerNota}
                  irParaPedido={irPara}
                  irParaPeca={irParaPeca}
                  irParaPlano={irParaPlano}
                />
              )}
              {tab === "contas-a-receber" && (
                <ContasAReceber
                  pedidos={pedidos}
                  pecas={pecas}
                  planos={planos}
                  onAtualizarPedidoCampo={atualizarCampo}
                  onAtualizarPedidoSubcampo={atualizarSubcampo}
                  onAtualizarPecaCampo={atualizarCampoPeca}
                  onAtualizarPlanoCampo={atualizarCampoPlano}
                  irParaPedido={irPara}
                  irParaPeca={irParaPeca}
                  irParaPlano={irParaPlano}
                />
              )}
              {tab === "contabilidade" && (
                <Contabilidade
                  pedidos={pedidos}
                  pecas={pecas}
                  planos={planos}
                  pedidosSapatos={pedidosSapatos}
                  despesas={despesas}
                  onAtualizarDespesa={atualizarDespesa}
                  irParaPedido={irPara}
                  irParaPeca={irParaPeca}
                  irParaPlano={irParaPlano}
                />
              )}
              {tab === "compras" && (
                <Compras
                  pedidos={pedidos}
                  pecas={pecas}
                  planos={planos}
                  onTecidoPedido={atualizarTecido}
                  onTecidoPeca={atualizarTecidoPeca}
                  onTecidoPlano={atualizarTecidoPlano}
                  irParaPedido={irPara}
                  irParaPeca={irParaPeca}
                  irParaPlano={irParaPlano}
                  estoqueTecidos={estoqueTecidos}
                  onDarBaixaEstoque={darBaixaEstoque}
                  onDesfazerBaixaEstoque={desfazerBaixa}
                  consumoPorTecido={consumoPorTecido}
                />
              )}
              {tab === "painel-alfaiataria" && !loadingPecas && (
                <DashboardAlfaiataria pecas={pecas} irPara={irParaPeca} equipe={equipe} custoAviamentosPorPecaBase={custoPorPecaBase} />
              )}
              {tab === "alfaiataria" && !loadingPecas && (
                <PedidoAlfaiataria
                  onCriar={salvarNovaPeca}
                  nomesClientes={nomesClientes}
                  clientesBase={clientesBase}
                  pecas={pecas}
                  equipe={equipe}
                  custoAviamentosPorPecaBase={custoPorPecaBase}
                  estoqueTecidos={estoqueTecidos}
                  modelosAlfaiataria={modelosAlfaiataria}
                  onCriarModeloAlfaiataria={adicionarModeloAlfaiataria}
                  modoApresentacao={modoApresentacao}
                />
              )}
              {tab === "orcamento" && !loadingPecas && (
                <Orcamento
                  pecas={pecas}
                  equipe={equipe}
                  custoAviamentosPorPecaBase={custoPorPecaBase}
                  modelosAlfaiataria={modelosAlfaiataria}
                  onCriarModeloAlfaiataria={adicionarModeloAlfaiataria}
                  modelosCamisa={modelosCamisa}
                  onCriarModeloCamisa={adicionarModelo}
                  estoqueTecidos={estoqueTecidos}
                  modoApresentacao={modoApresentacao}
                />
              )}
              {tab === "provador" && (
                <div style={{ height: "calc(100vh - 170px)", minHeight: 480, borderRadius: 10, overflow: "hidden", border: "1px solid #E7E0D2" }}>
                  <iframe
                    src="/provador/index.html"
                    title="Provador de Tecidos"
                    style={{ width: "100%", height: "100%", border: "none" }}
                  />
                </div>
              )}
              {provadorModal && (
                <div
                  style={{
                    position: "fixed",
                    inset: 0,
                    background: "rgba(20,27,45,.72)",
                    zIndex: 60,
                    display: "flex",
                    flexDirection: "column",
                    padding: 16,
                  }}
                >
                  <div className="flex items-center justify-between mb-2" style={{ flexShrink: 0 }}>
                    <span style={{ color: "#FFF", fontSize: 13, fontWeight: 600 }}>
                      Provador de Tecidos — {provadorModal.cliente || "pedido"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setProvadorModal(null)}
                      style={{ background: "#FFF", color: INK, padding: "7px 14px", borderRadius: 8, fontSize: 12, fontWeight: 600 }}
                    >
                      Fechar
                    </button>
                  </div>
                  <div style={{ flex: 1, background: "#FFF", borderRadius: 10, overflow: "hidden" }}>
                    <iframe
                      src={`/provador/index.html?attach=1&peca=${provadorModal.origem === "camisa" ? "camisa" : "blazer"}`}
                      title="Provador de Tecidos — enviar para o pedido"
                      style={{ width: "100%", height: "100%", border: "none" }}
                    />
                  </div>
                </div>
              )}
              {tab === "pedidos-alfaiataria" && !loadingPecas && (
                <PedidosAlfaiataria pecas={pecas} selecionada={selecionadaPeca} setSelecionada={fecharOuAbrirPeca} {...acoesPeca} />
              )}
              {tab === "painel-sapatos" && !loadingPedidosSapatos && (
                <PainelSapatos
                  pedidos={pedidosSapatos}
                  modelos={modelosSapatos}
                  onAtualizarCampo={atualizarCampoPedidoSapato}
                  onRemoverPedido={removerPedidoSapato}
                  onAdicionarModelo={adicionarModeloSapato}
                  onAtualizarModelo={atualizarModeloSapato}
                  onRemoverModelo={removerModeloSapato}
                />
              )}
              {tab === "novo-pedido-sapatos" && (
                <PedidoSapatos onCriar={salvarNovoPedidoSapato} nomesClientes={nomesClientes} modelos={modelosSapatos} />
              )}
              {tab === "cerebro" && (
                <Cerebro notas={notasCerebro} onCriar={criarNotaCerebro} onAtualizarCampo={atualizarCampoNotaCerebro} onRemover={removerNotaCerebro} />
              )}
              {tab === "agente-conciliador" && (
                <AgenteConciliador
                  despesas={despesas}
                  pedidos={pedidos}
                  pecas={pecas}
                  pedidosSapatos={pedidosSapatos}
                  planos={planos}
                  onMarcarDespesaPaga={atualizarValorPagoDespesa}
                  onAtualizarSubcampoPedido={atualizarSubcampo}
                  onAtualizarCampoPeca={atualizarCampoPeca}
                  onAtualizarCampoPlano={atualizarCampoPlano}
                />
              )}
              {tab === "agentes-ia" && (
                <AgentesIA
                  pedidos={pedidos}
                  pecas={pecas}
                  despesas={despesas}
                  custoAviamentosPorPecaBase={custoPorPecaBase}
                  estoqueTecidos={estoqueTecidos}
                  clientes={clientes}
                  equipe={equipe}
                  irParaPedido={irPara}
                  irParaPeca={irParaPeca}
                />
              )}
              {tab === "mapa-relacoes" && <MapaRelacoes despesas={despesas} />}
              {tab === "controle-producao" && !loadingPecas && (
                <ControleProducao
                  pecas={pecas}
                  onCampo={atualizarCampoPeca}
                  onPausar={pausarPeca}
                  onRetomar={retomarPeca}
                  onDesfazerInicio={desfazerInicioPeca}
                  onReordenar={reordenarProducao}
                  mediaDiasProducao={mediaDiasProducaoAlfaiataria}
                  mediaDiasPorTipo={mediaDiasPorTipoAlfaiataria}
                  previsoesFila={previsoesFilaAlfaiataria}
                  equipe={equipe}
                  irParaPeca={irParaPeca}
                />
              )}
              {tab === "calendario-provas" && !loadingPecas && (
                <CalendarioProvas
                  pecas={pecas}
                  onAtualizarProva={async (id, dataProva, horaProva) => {
                    await atualizarCampoPeca(id, "dataProva", dataProva);
                    await atualizarCampoPeca(id, "horaProva", horaProva);
                  }}
                  onAbrir={irParaPeca}
                />
              )}
              {tab === "historico-producao" && !loadingPecas && (
                <HistoricoProducao
                  pecas={pecas}
                  equipe={equipe}
                  mostrarMargem
                  custoAviamentosPorPecaBase={custoPorPecaBase}
                  receitaMesOutraLinha={receitaMesCamisaria}
                />
              )}
              {tab === "equipe" && (
                <Equipe equipe={equipe} loading={loadingEquipe} onAdicionar={adicionarMembro} onCampo={atualizarMembro} onRemover={removerMembro} />
              )}
              {tab === "custos-atelie" && !loadingPecas && (
                <CustosAtelie pecas={pecas} equipe={equipe} custoAviamentosPorPecaBase={custoPorPecaBase} receitaMesOutraLinha={receitaMesCamisaria} />
              )}
              {tab === "tecidos-alfaiataria" && (
                <TecidosAlfaiataria
                  modelos={modelosAlfaiataria}
                  loading={loadingModelosAlfaiataria}
                  onAdicionar={adicionarModeloAlfaiataria}
                  onCampo={atualizarModeloAlfaiataria}
                  onRemover={removerModeloAlfaiataria}
                  onImportar={importarModelosAlfaiataria}
                />
              )}
              {tab === "custos-camisaria" && !loading && (
                <CustosCamisaria pedidos={pedidos} planos={planos} receitaMesOutraLinha={receitaMesAlfaiataria} custoAviamentosPorPecaBase={custoPorPecaBase} />
              )}
              {tab === "fornecedores" && (
                <Fornecedores
                  fornecedores={fornecedores}
                  loading={loadingFornecedores}
                  onAdicionar={adicionarFornecedor}
                  onCampo={atualizarFornecedor}
                  onRemover={removerFornecedor}
                />
              )}
              {tab === "aviamentos" && (
                <Aviamentos
                  itens={aviamentos}
                  loading={loadingAviamentos}
                  fornecedores={fornecedores}
                  onAdicionar={adicionarAviamento}
                  onCampo={atualizarAviamento}
                  onRemover={removerAviamento}
                />
              )}
              {tab === "planos-assinatura" && !loadingPlanos && (
                <PlanosAssinatura
                  planos={planos}
                  onCampo={atualizarCampoPlano}
                  onMedida={atualizarMedidaPlano}
                  onDescricao={atualizarDescricaoPlano}
                  onAddTecido={adicionarTecidoPlano}
                  onTecido={atualizarTecidoPlano}
                  onRemover={removerPlano}
                  onEmitir={emitirPedidoDoPlano}
                />
              )}
              {tab === "relatorio" && <Relatorio pedidos={pedidos} planos={planos} />}
              {tab === "relatorio-alfaiataria" && !loadingPecas && <RelatorioAlfaiataria pecas={pecas} />}
              {tab === "consolidado" && !loadingPecas && !loadingPlanos && (
                <Consolidado
                  pedidos={pedidos}
                  pecas={pecas}
                  planos={planos}
                  irPara={irPara}
                  irParaPeca={irParaPeca}
                  custoAviamentosPorPecaBase={custoPorPecaBase}
                  equipe={equipe}
                />
              )}
              {tab === "pedidos-vendidos" && !loadingPecas && !loading && (
                <PedidosVendidos
                  pedidos={pedidos}
                  pecas={pecas}
                  planos={planos}
                  custoAviamentosPorPecaBase={custoPorPecaBase}
                  equipe={equipe}
                  irPara={irPara}
                  irParaPeca={irParaPeca}
                />
              )}
              {tab === "comparativo-mensal" && !loadingPecas && !loading && (
                <ComparativoMensal pedidos={pedidos} pecas={pecas} planos={planos} custoAviamentosPorPecaBase={custoPorPecaBase} equipe={equipe} />
              )}
              {tab === "dre" && !loadingPecas && !loading && (
                <DRE pedidos={pedidos} pecas={pecas} planos={planos} despesas={despesas} equipe={equipe} custoAviamentosPorPecaBase={custoPorPecaBase} />
              )}
              {tab === "resultado-mensal" && !loadingPecas && !loading && (
                <ResultadoMensal pedidos={pedidos} pecas={pecas} planos={planos} despesas={despesas} equipe={equipe} custoAviamentosPorPecaBase={custoPorPecaBase} />
              )}
              {tab === "metas" && !loadingPecas && (
                <Metas pedidos={pedidos} pecas={pecas} planos={planos} despesas={despesas} equipe={equipe} custoAviamentosPorPecaBase={custoPorPecaBase} />
              )}
              {tab === "vendedor" && !loading && (
                <VendedorGestao
                  pedidos={pedidos}
                  clientesBase={clientesBase}
                  irParaPedido={irPara}
                  onCampo={atualizarCampoPedido}
                  custoAviamentosPorPecaBase={custoPorPecaBase}
                  despesas={despesas}
                  criarDespesa={criarDespesa}
                  atualizarValorTotalDespesa={atualizarValorTotalDespesa}
                />
              )}
              {tab === "backup" && <Backup pedidos={pedidos} onImportar={criarPedido} />}
              {tab === "config" && <Configuracoes despesas={despesas} onCriarDespesa={criarDespesa} />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
