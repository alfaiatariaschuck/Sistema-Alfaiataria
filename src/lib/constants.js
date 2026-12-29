// Identidade visual alinhada ao site (schuckalfaiataria.com.br): quase-preto
// + papel + um único acento azul-acinzentado apagado, no lugar do
// dourado/creme anterior. Troca só de cor — nenhum componente/gráfico
// mudou de lugar ou de comportamento.
export const INK = "#15161A";
export const INK_SOFT = "#2B2E33";
export const CANVAS = "#F0EEEA";
export const CARD = "#FFFFFF";
export const BRASS = "#7E8B98";
export const BRASS_SOFT = "#DDE2E7";
export const LINE = "#DAD7D0";
export const TEXT_MUTED = "#6E7883";

// Cores de comparação (2 séries categóricas) — validadas com o
// verificador de paleta do skill de dataviz (blue/orange, slots 1-2 da
// paleta de referência): passam piso de croma, contraste e separação
// por daltonismo. As cores da marca (BRASS/INK_SOFT) não passam o piso
// de croma pra uso categórico, por isso essa dupla à parte.
export const COR_REFERENCIA = "#eb6834";
export const COR_REAL = "#2a78d6";

// Segunda categoria nos gráficos de 2 séries que usam azul como
// primeira (Camisaria x Alfaiataria, Novo x Recompra etc) — é o
// dourado antigo da marca, mantido só aqui porque já era a metade
// validada (com o azul) contra confusão por daltonismo. BRASS virou a
// cor de identidade/UI depois da repintura — não reaproveitar BRASS
// pra categoria de gráfico, senão fica azul-contra-azul.
export const COR_CATEGORIA_B = "#A9793E";

// "Doação" sozinho é valor legado (pedidos antigos importados) — pra
// pedido novo, usar "Entregue Doação"/"Entregue Uso Pessoal": já
// nascem fechados (saem da fila) e sem gerar receita, sem precisar de
// dois passos (marcar Entregue e depois lembrar que era de graça).
export const STATUS = ["Aguardando Produção", "Em Produção", "Prova", "Pronto", "Entregue Parcial", "Entregue", "Entregue Doação", "Entregue Uso Pessoal", "Doação"];

// Status de tecido manual (3 etapas), controlado pelo Tales/equipe por
// pedido — não é calculado sozinho, é uma escolha direta. "aguardando"
// vem primeiro porque é o estado inicial de todo pedido novo.
export const STATUS_TECIDO = [
  { valor: "aguardando", label: "Aguardando tecido", bg: "#FBDCC0", fg: "#A65A12" },
  { valor: "parcial", label: "Tecido parcial", bg: "#FCEFC7", fg: "#8A6A0C" },
  { valor: "completo", label: "Tecido completo", bg: "transparent", fg: "#2C6E31" },
];

// Alfaiataria tem etapas próprias, mais granulares (corte, provas,
// ajustes, acabamento) — usadas no formulário/detalhe da peça e no
// acompanhamento público do cliente.
export const STATUS_ALFAIATARIA = [
  "Aguardando Produção",
  "Molde",
  "Corte",
  "Prova na Tela",
  "Ajuste 1",
  "Prova na Caixa",
  "Ajuste 2",
  "Prova Final",
  "Finalização",
  "Entregue Parcial",
  "Entregue",
];

// Categorias sugeridas do Cérebro (base de anotações) — só sugestão
// inicial pro datalist, o campo aceita qualquer texto novo digitado.
export const CATEGORIAS_CEREBRO_SUGERIDAS = [
  "Camisaria",
  "Alfaiataria",
  "Sapatos",
  "Vendas",
  "Marketing",
  "Fornecedores",
  "Financeiro",
  "Equipe",
  "Marca",
];

// Fluxo de status do pedido de sapatos (parceria com fornecedor externo) —
// bem mais simples que a produção própria: o Tales só acompanha o pedido
// passando pelo fornecedor até chegar e ser entregue/retirado.
export const STATUS_SAPATOS = ["Pedido registrado", "Enviado ao fornecedor", "A caminho", "Chegou (retirar)", "Entregue"];

// Tipo de saída da peça de Alfaiataria — separado da etapa de produção
// (status) de propósito: uma peça em permuta/doação/uso próprio passa
// pelas MESMAS etapas (Molde, Corte, Provas...) que uma venda normal, só
// que no fim ninguém paga por ela. Antes isso virava um "status" à parte
// (Doação substituindo a etapa), o que escondia em que pé da produção a
// peça estava — por isso agora é um campo próprio, independente.
export const TIPOS_SAIDA_PECA = ["Venda", "Doação", "Permuta", "Uso próprio"];

// Costureiras da camisaria — fonte única. Cada uma tem pedido atribuído
// via campo "costureira", um painel individual (Shell.jsx) e entra no
// comparativo agregado (ComparativoCosteiras). Trocar o time aqui é
// suficiente — os seletores de pedido e os painéis seguem essa lista.
export const COSTUREIRAS = ["Fabiana", "Cleci", "Aline"];

// Meta de capacidade produtiva por costureira (camisas/mês) — pedido do
// Tales (28/12/2026): "não adianta eu botar 80, 90 na Fabi, porque a
// capacidade produtiva dela é 70 por mês". Usado pro aviso de quanto já
// foi comprometido do mês dela (NovoPedido) e no comparativo agregado
// (ComparativoCosteiras, só visão do Tales).
export const META_PRODUCAO_COSTUREIRA = { Fabiana: 70, Cleci: 35, Aline: 35 };

// Tipos de saída que consomem tecido/mão de obra de verdade mas não são
// venda pra cliente pagante — não contam em faturamento, quantidade
// vendida nem meta, mas o custo de produção continua contando normal (a
// peça foi feita do mesmo jeito). "Doação" é presente dado a alguém,
// "Permuta" é troca por outro bem/serviço (sem dinheiro entrando) e "Uso
// próprio" é o dono usando pra ele mesmo.
export const TIPOS_SAIDA_SEM_VENDA = ["Doação", "Permuta", "Uso próprio"];

export const STATUS_STYLE = {
  "Aguardando Produção": { bg: "#F6E3D9", fg: "#9C4A1E" },
  "Em Produção": { bg: "#FCEFC7", fg: "#8A6A0C" },
  Prova: { bg: "#E9E1F5", fg: "#5B3E96" },
  Corte: { bg: "#FCEFC7", fg: "#8A6A0C" },
  "1ª Prova": { bg: "#E9E1F5", fg: "#5B3E96" },
  Ajustes: { bg: "#FCEFC7", fg: "#8A6A0C" },
  "2ª Prova": { bg: "#E9E1F5", fg: "#5B3E96" },
  Acabamento: { bg: "#D9EEF5", fg: "#1E6E8C" },
  Pronto: { bg: "#DCEBDD", fg: "#2C6E31" },
  Molde: { bg: "#EFE1CC", fg: "#8A6A0C" },
  "Prova na Tela": { bg: "#E9E1F5", fg: "#5B3E96" },
  "Ajuste 1": { bg: "#FCEFC7", fg: "#8A6A0C" },
  "Prova na Caixa": { bg: "#E9E1F5", fg: "#5B3E96" },
  "Ajuste 2": { bg: "#FCEFC7", fg: "#8A6A0C" },
  "Prova Final": { bg: "#D8CBEA", fg: "#4A2E80" },
  Finalização: { bg: "#DCEBDD", fg: "#2C6E31" },
  "Entregue Parcial": { bg: "#D9EEF5", fg: "#1E6E8C" },
  Entregue: { bg: "#DCE4EE", fg: "#2E4A6B" },
  Doação: { bg: "#F5DCE8", fg: "#9C2E63" },
  Permuta: { bg: "#E1EBDD", fg: "#3E6B2E" },
  "Uso próprio": { bg: "#E3E7F5", fg: "#3E4F96" },
  "Entregue Doação": { bg: "#F5DCE8", fg: "#9C2E63" },
  "Entregue Uso Pessoal": { bg: "#E3E7F5", fg: "#3E4F96" },
};

// Etapas mostradas no link de acompanhamento público (o "rastreio" que o
// cliente recebe) — cada uma com o % de conclusão que aparece na barra
// de progresso. "Entregue Parcial"/"Entregue"/"Doação" não entram aqui
// porque são tratadas à parte (pedido já finalizado).
export const ETAPAS_ACOMPANHAMENTO_CAMISARIA = [
  { status: "Aguardando Produção", label: "Aguardando produção", percentual: 15 },
  { status: "Em Produção", label: "Em produção", percentual: 55 },
  { status: "Prova", label: "Prova", percentual: 80 },
  { status: "Pronto", label: "Pronto para retirada", percentual: 100 },
];

export const ETAPAS_ACOMPANHAMENTO_ALFAIATARIA = [
  { status: "Aguardando Produção", label: "Aguardando produção", percentual: 0 },
  { status: "Molde", label: "Molde", percentual: 15 },
  { status: "Corte", label: "Corte do tecido", percentual: 28 },
  { status: "Prova na Tela", label: "Prova na tela", percentual: 40 },
  { status: "Ajuste 1", label: "Ajuste", percentual: 52 },
  { status: "Prova na Caixa", label: "Prova na caixa", percentual: 65 },
  { status: "Ajuste 2", label: "Ajuste final", percentual: 78 },
  { status: "Prova Final", label: "Prova final", percentual: 90 },
  { status: "Finalização", label: "Finalização", percentual: 100 },
];

export const PAG_STYLE = {
  Pendente: { bg: "#F6E3D9", fg: "#9C4A1E" },
  Parcial: { bg: "#D9EEF5", fg: "#1E6E8C" },
  Recebido: { bg: "#DCEBDD", fg: "#2C6E31" },
  Pago: { bg: "#DCEBDD", fg: "#2C6E31" },
};

export const FORMAS_PAGAMENTO = ["Cartão de Crédito", "PIX", "Dinheiro", "Transferência", "Boleto"];

// Canal por onde o cliente chegou até a Schuck — preenchido na primeira
// venda dele (fica salvo no cadastro do cliente, não em cada pedido).
export const ORIGENS_CLIENTE = ["Indicação", "Google", "Instagram", "Campanha Instagram (tráfego pago)", "Facebook", "Prospecção ativa", "Outro"];

// Prêmios do Ranking de Indicação — por peça (camisa + peça de
// alfaiataria contam igual) somada de TODOS os pedidos/peças já
// fechados pelos clientes que essa pessoa indicou, acumulado (não zera
// por mês). Definido com o Tales e a Ana — sujeito a novas faixas
// depois de 20.
export const FAIXAS_INDICACAO = [
  { chave: "premio_5", pecas: 5, label: "Voucher R$345 pra gastar na Schuck Alfaiataria (metade de uma camisa nacional)" },
  { chave: "premio_10", pecas: 10, label: "Camisa sob medida — tecido nacional (cortesia)" },
  { chave: "premio_15", pecas: 15, label: "Camisa sob medida — tecido italiano Frota e Zanone" },
  { chave: "premio_20", pecas: 20, label: "Camisa sob medida — tecido Cavalli" },
];

export const LINHA_STYLE = {
  Camisaria: { bg: "#EFE1CC", fg: "#A9793E" },
  Alfaiataria: { bg: "#E9E1F5", fg: "#5B3E96" },
  Assinatura: { bg: "#DCEBDD", fg: "#2C6E31" },
};

export const FORNECEDORES_TECIDO = ["Imperiale", "Wtext", "LS Tecidos", "Markbel", "Erlu", "Dab Dab", "Cataguases", "LYC do Brasil"];

export const CATEGORIAS_DESPESA = [
  "Aluguel",
  "Água/Luz/Internet",
  "Impostos",
  "Material/Tecido avulso",
  "Aviamento Alfaiataria",
  "Aviamento Camisaria",
  "Embalagens",
  "Transporte",
  "Frete",
  "Manutenção",
  "Salários",
  "Comissões",
  "Pró-labore",
  "Plano de Saúde",
  "Contador",
  "Sistemas",
  "Marketing",
  "Investimento",
  "Dívida Antiga/Renegociação",
  "Outros",
];

export const TIPOS_PECA = ["Traje", "Costume", "Casaco", "Bomber", "Calça", "Colete", "Blazer", "Outro"];

// Tipos que contam pra avaliação de premiação (parecer jurídico de Joanna
// Conzatti, 08/11/2026: blazer/paletó/casaco/bomber — aqui "Traje" e
// "Costume" entram também porque já incluem o paletó na composição).
// Calça e Colete vendidos avulsos NÃO contam — ticket e tempo de produção
// bem menores, não representam o trabalho de alfaiate em si.
export const TIPOS_PECA_ELEGIVEIS_PREMIACAO = ["Traje", "Costume", "Casaco", "Bomber", "Blazer"];

// Peças-base (aba Aviamentos) que compõem cada tipo de peça vendido —
// confirmado batendo com os valores de aviamentos que o Tales já tinha
// fechado (ex: Costume = Paletó+Calça = R$267,86 exato). "Outro" fica
// sem composição — não dá pra saber o que é sem perguntar.
export const COMPOSICAO_AVIAMENTOS = {
  Blazer: ["Paletó"],
  Costume: ["Paletó", "Calça"],
  Traje: ["Paletó", "Calça", "Colete"],
  Casaco: ["Casaco"],
  Bomber: ["Bomber"],
  Calça: ["Calça"],
  Colete: ["Colete"],
};

// Estimativa inicial de dias corridos de produção por tipo de peça,
// baseada no histórico REAL da planilha do Ícaro (aba "Histórico de
// Pedidos Entregues" — início real até entrega real, já incluindo
// prova, agenda do cliente etc). Usada só enquanto aquele tipo ainda
// não acumulou 3+ entregas reais no PRÓPRIO sistema (ver
// mediaDiasProducaoPorTipo em helpers.js), que aí passa a calcular a
// média automaticamente e esses números somem de vista. Tem
// prioridade sobre a conta por horas abaixo, que é só o tempo de
// trabalho manual — sempre otimista, porque não inclui espera nenhuma.
// Traje/Blazer/Casaco/Bomber vieram de só 1-2 entregas reais (pouca
// amostra, mas ainda assim mais realista que a conta por horas —
// Calça, por exemplo, tem 6 entregas reais com média de 21 dias
// corridos, bem longe das ~2h de trabalho de máquina puro).
export const DIAS_REFERENCIA_TIPO_PECA = {
  Traje: 33,
  Blazer: 19,
  Casaco: 13,
  Bomber: 28,
};

// Horas de desenvolvimento por tipo de peça (aba PARÂMETROS da planilha
// "Controle de Produção" do Ícaro, seção "TIPO DE PEÇA" — Referência
// Mercado, alfaiate médio-experiente ~3 anos) — tempo de trabalho
// manual, sem contar espera de prova/agenda do cliente. Convertido em
// dias corridos dividindo pela capacidade de produção
// (HORAS_PRODUTIVAS_POR_DIA_PADRAO) — é isso que entra na conta da
// previsão pros tipos que não têm um número direto de dias em
// DIAS_REFERENCIA_TIPO_PECA acima. Atualizado em 04/09 com os valores
// reais da planilha (antes todos os trajes/costumes/etc estavam
// lumped em 23h genérico, e Colete/Calça bem superestimados).
// Bomber não tem entrada própria na planilha — mantido como o Costume
// até confirmar com o Tales.
export const HORAS_REFERENCIA_TIPO_PECA = {
  Costume: 23.5,
  // 32h confirmado pelo Ícaro (mapeamento de processo com o Tales,
  // 24/10/2026) — valor anterior (26,5h) estava desatualizado.
  Traje: 32,
  Blazer: 16,
  Casaco: 16,
  Bomber: 23.5,
  Colete: 3,
  Calça: 5,
};

// Capacidade de produção padrão (horas produtivas por dia) usada pra
// converter horas de desenvolvimento em dias corridos — 8h, conforme
// confirmado pelo Tales (não 6h).
export const HORAS_PRODUTIVAS_POR_DIA_PADRAO = 8;

// Quantos dias antes de uma data limite de evento (casamento, formatura
// etc.) já vale acender o alerta de risco — mesmo que a produção ainda
// esteja "no prazo" pela previsão normal, um evento rígido chegando
// perto merece atenção redobrada.
export const DIAS_ALERTA_EVENTO = 20;

// Medidas de alfaiataria, agrupadas por seção (evita colisão de campos
// com o mesmo nome, ex: "Comprimento" existe em corpo e em calça).
export const MEDIDAS_ALFAIATARIA = {
  corpo: {
    titulo: "Medidas (corpo)",
    campos: [
      { label: "Caída do Ombro" },
      { label: "Ombro" },
      { label: "Tórax" },
      { label: "Cintura" },
      { label: "Quadril" },
      { label: "Comprimento" },
      { label: "Altura Cintura" },
      { label: "Altura Quadril" },
      { label: "Meio Costas" },
      { label: "Giro de Cava" },
      { label: "Gola" },
      { label: "Manga" },
      { label: "Bíceps" },
    ],
  },
  calca: {
    titulo: "Medidas (calça)",
    campos: [
      { label: "Cós" },
      { label: "Comprimento" },
      { label: "Gancho" },
      { label: "Entreperna" },
      { label: "Coxa" },
      { label: "Gancho Total" },
      { label: "Joelho" },
    ],
  },
  colete: {
    titulo: "Medidas (colete)",
    campos: [
      { label: "Comprimento Frente" },
      { label: "Comprimento Costas" },
    ],
  },
};

// Quais seções de medida aparecem, dependendo do tipo de peça escolhido
export const PECA_SECOES = {
  Traje: ["corpo", "calca", "colete"],
  Costume: ["corpo", "calca", "colete"],
  Blazer: ["corpo"],
  Casaco: ["corpo"],
  Bomber: ["corpo"],
  Calça: ["calca"],
  Colete: ["colete"],
  Outro: ["corpo"],
};

// Características — aparecem para peças que incluem a seção "corpo" (paletó/blazer/traje)
export const CARACTERISTICAS_TRAJE = [
  { label: "Botões", opcoes: ["1 botão", "2 botões"], obs: "pode ser traje de um ou dois botões" },
  { label: "Lapela", opcoes: ["Bico", "Reta", "Xale"], obs: "todas as opções de lapela ficam disponíveis pra escolha" },
  { label: "Pesponto", opcoes: ["Com", "Sem"] },
  { label: "Construção", opcoes: ["Fullcanvas", "Half Canvas", "Fusionado"], obs: "todas as opções possíveis" },
  { label: "Detalhes da Calça", opcoes: ["Barra italiana", "Uma prega", "Duas pregas", "Sem prega", "Cós alto"], obs: "pode incluir mais de uma opção" },
  { label: "Colete", opcoes: ["Com", "Sem"] },
];

export const MEDIDA_REGRAS = {
  Colarinho: { ajuste: 0 },
  "Ombro I": { ajuste: 2, divisor: 2 },
  "Ombro P": { ajuste: 2 },
  Manga: { ajuste: -7 },
  Bíceps: { ajuste: 4, divisor: 2 },
  "Punho D": { ajuste: 5 },
  "Punho E": { ajuste: 5 },
  "Compr.": { ajuste: 2.5 },
  Frente: { ajuste: 2, divisor: 2, extra: 2 },
  Tórax: { ajuste: 12, divisor: 4, extra: 2 },
  "C. alta": { ajuste: 12, divisor: 4, extra: 2 },
  "C. baixa": { ajuste: 12, divisor: 4, extra: 2 },
  Quadril: { ajuste: 11, divisor: 4, extra: 2 },
};

export const MEDIDA_LABELS = Object.keys(MEDIDA_REGRAS);

// Nome exibido na tela/ficha/PDF — a chave interna (usada pra guardar a
// medida e calcular a fórmula) continua "Ombro I"/"Ombro P" pra não
// perder as medidas já salvas nos pedidos existentes.
export const MEDIDA_ROTULO_EXIBICAO = {
  "Ombro I": "Ombro a Ombro",
  "Ombro P": "Ombro Parcial",
  "Punho D": "Punho Direito",
  "Punho E": "Punho Esquerdo",
  "Compr.": "Comprimento",
  "C. alta": "Cintura Alta",
  "C. baixa": "Cintura Baixa",
};
export function rotuloMedida(label) {
  return MEDIDA_ROTULO_EXIBICAO[label] || label;
}

// Cada campo pode ter "opcoes" (vira seleção com opção de digitar "Outro") ou não (texto livre)
// "campo" é a chave (camelCase) usada quando a característica vive por
// item de Tecido (um por camisa, não mais um bloco só pro pedido
// inteiro — pedido do Tales, 14/11/2026); "label" continua existindo
// pros lugares que ainda usam o bloco único antigo (Vendedor, Planos de
// Assinatura), sem quebrar nada lá.
// Colarinho e Punho usam as mesmas nomenclaturas do Provador de Tecidos
// da Ana, pra não ter dois nomes diferentes pra mesma coisa. "Vista"
// substitui o antigo "Frente" — cada opção já informa sempre entretela/
// estrutura/pesponto (tabela passada pelo Tales, 14/11/2026), pra
// produção nunca precisar adivinhar isso de outro lugar.
export const DESC_CAMPOS = [
  { campo: "pesponto", label: "Pesponto", opcoes: ["Fino", "Largo", "Sem"] },
  { campo: "colarinho", label: "Colarinho", opcoes: ["Gola Padre", "Clássico-Francês", "Americano", "Italiano", "Mandarim", "Club Collar"] },
  { campo: "colarinhoObs", label: "Colarinho - Observação" }, // texto livre, ao lado do estilo
  { campo: "punho", label: "Punho", opcoes: ["Reto", "Redondo", "Chanfrado", "Duplo"] },
  { campo: "monograma", label: "Monograma" },
  { campo: "manga", label: "Manga", opcoes: ["Longa", "Curta"] },
  {
    campo: "vista",
    label: "Vista",
    opcoes: [
      "Lisa — Entretela + Estrutura + Pesponto",
      "Lisa — Entretela + Estrutura, sem Pesponto",
      "Lisa — Entretela, sem Estrutura, com Pesponto",
      "Lisa — Entretela, sem Estrutura, sem Pesponto",
      "Coberta — sem Entretela",
      "Coberta — Entretela + Estrutura",
    ],
  },
];
export const DESC_LABELS = DESC_CAMPOS.map((c) => c.label);

export const inputStyle = {
  width: "100%",
  padding: "8px 10px",
  borderRadius: 6,
  border: `1px solid ${LINE}`,
  background: "#FCFAF5",
  fontSize: 14,
  color: INK,
  outline: "none",
};
