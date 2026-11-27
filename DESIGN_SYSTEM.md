# CajuFinance — Design System

Versão 1.0 — referência visual aprovada em E01. Ajustes de contraste, legibilidade e acessibilidade devem preservar a identidade visual.

## 1. Identidade e referências

- Estilo aprovado pelo usuário: fintech premium, moderna, elegante, intuitiva, exclusivamente em tema claro.
- Logotipo oficial em `src/assets/brand/logo-cajufinance.jpeg`, com caju laranja, folhas verdes, seta ascendente e elementos gráficos em verde e amarelo.
- Referência visual em `docs/references/dashboard-reference.jpeg`. Orienta a hierarquia e os espaçamentos, o fundo claro, o card principal verde profundo, os destaques dourados em gráficos, os cards arredondados, os atalhos com ícones, os cards verdes de contas, os cards laranja de cartões e a barra com quatro abas.
- Manter a referência como material de design fora dos recursos da interface. Implementar a interface com componentes React Native e com os requisitos aprovados, sem usar a imagem como fundo ou reproduzir nomes, valores, informações bancárias, avatar, barra do navegador ou funcionalidades ilustradas fora do escopo.
- Verde profundo predomina na interface; laranja identifica a marca e dourado destaca informações pontuais. Preservar espaço em branco e evitar excesso de gradientes, sombras e ornamentos.

## 2. Tokens de cor

Tokens aprovados como referência visual, sujeitos a ajustes de acessibilidade.

| Token | HEX | Aplicação |
|---|---|---|
| primary | #14543B | Botões primários, navegação ativa, cards |
| primaryDeep | #103D2C | Card de saldo e contraste |
| brandOrange | #E66A32 | Identidade e detalhes decorativos |
| orangeAccessible | #A83D16 | Texto ou botão laranja com contraste |
| gold | #E9B43C | Gráficos, metas e destaques |
| background | #F7F8F2 | Fundo geral |
| surface | #FFFFFF | Cards e formulários |
| leaf | #78A95B | Detalhes gráficos |
| success | #237344 | Receitas e feedback positivo em fundo claro |
| danger | #C24138 | Despesas e erros em fundo claro |
| text | #173D30 | Texto principal |
| textMuted | #63736B | Texto secundário |
| border | #DCE4DA | Divisores e bordas decorativas |
| controlBorder | #84938A | Contorno de controles quando necessário |
| onPrimary | #FFFFFF | Texto sobre verde profundo |
| incomeOnDark | #B7E49D | Receita sobre card escuro |
| expenseOnDark | #FFD0C5 | Despesa sobre card escuro |

Não usar branco pequeno sobre laranja vivo ou dourado sem verificar contraste. Preferir texto escuro sobre dourado. Para cards laranja com texto branco, utilizar orangeAccessible como fundo sólido ou variante validada. Cor não deve ser o único indicador de estado.

### Combinações para o tema claro

| Uso | Combinação | Contraste calculado |
| --- | --- | --- |
| Texto e texto secundário | `text` e `textMuted` sobre `background` | 11,26:1 e 4,69:1 |
| Botão principal e card de saldo | `onPrimary` sobre `primary` e sobre `primaryDeep` | 8,89:1 e 12,17:1 |
| Botão laranja e destaque dourado | Branco sobre `orangeAccessible` e `text` sobre `gold` | 6,28:1 e 6,33:1 |
| Feedback textual | `success` e `danger` sobre `background` | 5,45:1 e 4,79:1 |
| Contorno de controle | `controlBorder` sobre `background` e `surface` | 3,02:1 e 3,22:1 |
| Contorno de foco | `primary` sobre `background` | 8,33:1 |
| Indicadores no card escuro | `incomeOnDark` e `expenseOnDark` sobre `primaryDeep` | 8,46:1 e 8,74:1 |

Branco sobre `brandOrange` (3,24:1) ou `gold` (1,90:1) fica abaixo da meta para texto normal. Usar essas cores como detalhes decorativos ou com primeiro plano validado. Reservar `border` para divisores decorativos. Os valores acima são de cores sólidas; verificar o contraste na tela quando houver transparência ou sobreposição.

## 3. Tipografia

Usar inicialmente a fonte nativa da plataforma (sem instalar fontes). Preferir números tabulares quando suportados. Tamanhos em unidades lógicas do React Native, com escala de fonte do sistema habilitada.

| Papel | Tamanho | Peso | Altura de linha sugerida |
|---|---:|---:|---:|
| Saldo principal | 36 | 700 | 44 |
| Título de tela | 28 | 700 | 36 |
| Título de seção | 22 | 700 | 28 |
| Valor de card | 24 | 700 | 32 |
| Corpo | 16 | 400 | 24 |
| Botão | 16 | 600 | 22 |
| Rótulo | 14 | 500 | 20 |
| Legenda | 12 | 400 | 18 |

Permitir quebra e adaptação de valores grandes; não truncar valores monetários essenciais. Não usar texto minúsculo para informações críticas.

## 4. Espaçamento e forma

- Escala de espaçamento: 4, 8, 12, 16, 20, 24, 32 e 40.
- Margem horizontal de tela: 20 (adaptável a telas estreitas); intervalo entre seções: 24; padding de cards: 16–24.
- Raios: 12 para campos, 16 para botões, 20 para cards comuns, 28 para card principal; circular para ícones quando apropriado.
- Área de toque mínima proposta: 48 × 48 unidades lógicas.
- Sombras discretas, bordas suaves e superfícies limpas. Gradientes opcionais apenas se houver suporte aprovado; fallback sólido obrigatório.
- Respeitar áreas seguras, teclado, rolagem, diferentes larguras e escala de texto. Não fixar alturas que cortem conteúdo.

Na implementação inicial de `src/theme`, bordas decorativa e de controle têm 1 unidade, e a borda de foco tem 2. O raio para elementos arredondados é 999. A sombra de superfície usa verde profundo, deslocamento (0, 2), opacidade 0,08 e raio 6 no iOS, e elevação 2 no Android. Esses ajustes seguem a diretriz de sombras discretas e serão conferidos com os componentes renderizados.

## 5. Componentes reutilizáveis

| Componente sugerido | Diretriz |
|---|---|
| ScreenContainer | Fundo claro, área segura, espaçamento consistente |
| SectionHeader | Título verde escuro e ação apenas quando prevista |
| PrimaryButton | Fundo verde, texto branco, estados pressionado/desabilitado |
| SecondaryButton | Fundo claro, texto verde e contorno identificável |
| FormField | Rótulo persistente, entrada, ajuda e erro textual |
| BalanceCard | Verde profundo, saldo destacado, indicadores de receita/despesa |
| FinancialCard | Contas em verde, cartões em laranja acessível; dados manuais |
| QuickAction | Ícone simples e rótulo visível |
| TransactionItem | Categoria, descrição quando prevista, valor e tipo identificáveis |
| ProgressCard | Meta ou orçamento, valor e progresso textual e gráfico |
| ChartCard | Título, gráfico, legenda e alternativa textual |
| EmptyState | Mensagem clara e ação pertinente, se prevista |
| BottomNavigation | Ícones e rótulos, estado ativo em verde |

Nomes são sugestões de implementação, não exigência de criar todos os arquivos agora. Não duplicar cálculos financeiros nos componentes. Estados de erro, foco, pressionado e desabilitado devem ser distinguíveis. Feedback de sucesso somente após operação efetiva.

## 6. Organização das telas

### Dashboard (RF-08)
- Cabeçalho com identidade CajuFinance, sem exigir perfil ou autenticação.
- Card principal verde profundo com saldo consolidado, receitas e despesas.
- Gráfico dourado de evolução como proposta visual, condicionado à confirmação do conteúdo do dashboard e do período; não desenhar tendência fictícia como resultado real.
- Atalhos de receita, despesa, metas e relatórios inspirados na referência.
- Seção de contas e cartões; cards podem ser organizados horizontalmente se houver acesso claro a todos os itens.
- Exibir também consumo de orçamento e progresso de metas, conforme requisitos.

### Demais módulos
- Contas e cartões (RF-02/03): listagem e formulário de cadastro manual; sem credenciais, CVV ou número completo de cartão.
- Transações e categorias (RF-04/05): registros legíveis, identificação de receita/despesa e formulário validado.
- Orçamentos (RF-06): categoria, limite, consumo e estado textual; excesso não deve ser indicado apenas por cor.
- Metas (RF-07): nome, valores e progresso conforme regra aprovada.
- Relatórios (RF-09): distribuição de despesas e evolução financeira com legendas e valores reais dos registros locais.
- Formulários (RF-10): rótulos, validação junto ao campo e feedback claro.

### Navegação aprovada (RF-01)
Barra inferior com Início, Transações, Metas e Relatórios, usando `Tabs` do Expo Router. Contas, Cartões e Orçamentos têm entradas claramente identificadas no Início e abrem na pilha raiz, com a barra inferior oculta. Usar ícones e rótulos visíveis, destaque verde e estado de seleção acessível. O mapa e a estratégia de retorno constam em ARCHITECTURE.md. Não incluir login, perfil, chatbot ou configurações não aprovadas. Ocultar saldo, filtros de 7/30 dias e detalhes de fatura vistos na imagem não estão incluídos pela imagem. Os filtros básicos aprovados serão definidos separadamente em DP-06.

## 7. Gráficos e indicadores

- Evolução: linha dourada sobre verde profundo ou linha verde sobre fundo claro, com eixos/legendas legíveis.
- Distribuição: usar verde, laranja, dourado e variantes distinguíveis, com legenda textual e valores por categoria.
- Receitas: verde e identificação textual; despesas: vermelho e identificação textual. Não inferir sinal ou cálculo a partir da cor.
- Metas e orçamentos: barras de progresso com valor numérico; tratar limite excedido e ausência de dados.
- Sem dados: mostrar estado vazio, não inventar valores. Dados demonstrativos, se autorizados, devem ser identificados como fictícios.
- Usar formatação monetária BRL e interface pt-BR. Detalhes da apresentação de datas, períodos, conteúdo do dashboard e especificação dos gráficos continuam pendentes. As fórmulas seguem DATA_MODELS.md e as decisões de negócio aplicáveis.

## 8. Logotipo e iconografia

O arquivo original em `src/assets/brand/logo-cajufinance.jpeg` deve ser preservado integralmente. Na E03.4, aplicar a marca no cabeçalho do Início com `Image` do React Native e referência estática por `require` literal. Usar fundo claro, margem de respiro conforme os tokens e uma caixa dimensionada proporcionalmente, com `resizeMode="contain"` para preservar o desenho inteiro. Quando o título acessível já anunciar CajuFinance, tratar a imagem como decorativa. Quando a imagem for a única identificação da marca, fornecer o rótulo acessível “CajuFinance”. O ícone do aplicativo e a splash ficam fora dessa aplicação.

Usar ícones simples de traço consistente, com rótulos e acessibilidade. Lucide React Native está aprovada para a iconografia, condicionada à verificação de compatibilidade antes da instalação.

## 9. Acessibilidade e qualidade

- Meta proposta: contraste de pelo menos 4,5:1 para texto normal e 3:1 para texto grande e controles relevantes, seguindo critérios WCAG como referência de projeto, sem alegar certificação.
- Verificar contraste nas combinações efetivamente renderizadas, inclusive gradientes e estados.
- Fornecer accessibilityLabel e accessibilityRole quando pertinentes; ordem de leitura lógica e indicação de seleção.
- Não depender somente de cor, ícone ou gráfico para comunicar informações.
- Testar escala de fonte, teclado, rolagem, áreas de toque, telas estreitas e estados vazios/erro.

## 10. Implementação futura

Centralizar tokens em `src/theme` conforme ARCHITECTURE.md. Usar React Native StyleSheet, componentes reutilizáveis e Expo Router. Usar React Native Gifted Charts quando os gráficos forem autorizados. Instalar somente as dependências necessárias à tarefa autorizada e após conferir compatibilidade. Tema exclusivamente claro.

## 11. Critérios de aceitação visual

- [ ] Telas respeitam a identidade clara, verde/laranja/dourado e tokens aprovados.
- [ ] Componentes e estados mantêm consistência entre módulos.
- [ ] Todos os módulos previstos são acessíveis pela navegação aprovada.
- [ ] Valores e gráficos refletem registros e regras reais, não a imagem fictícia.
- [ ] Formulários, estados vazios e erros são legíveis e acessíveis.
- [ ] Não há corte de conteúdo em telas e escalas de fonte testadas.
- [ ] Nenhum recurso fora do escopo foi introduzido por causa das referências.

## 12. Decisões pendentes e próximos passos

Direção visual, tema claro, tokens, tipografia, espaçamentos, componentes de referência e mapa de rotas foram aprovados. O logotipo oficial está disponível e sua aplicação visual está planejada para a E03.4. Ainda devem ser definidos a apresentação de datas, os gráficos e as plataformas de teste. Os resultados de acessibilidade devem ser verificados nas telas renderizadas.
