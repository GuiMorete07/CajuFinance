# ARCHITECTURE.md — CajuFinance

## 1. Objetivo e status

Proposta de arquitetura modular para o front-end mobile do CajuFinance, baseada em AGENTS.md, README.md, REQUIREMENTS.md e nas seções 3.1–3.3 e 4 dos documentos acadêmicos. Este arquivo não autoriza iniciar a implementação. A estrutura proposta deverá ser validada pela equipe e adaptada à configuração real do React Native.

## 2. Limites arquiteturais

Toda a lógica será executada no aplicativo. O escopo exclui back-end, servidor, banco de dados, APIs externas, autenticação real, integração bancária, Open Finance, operações reais, IA generativa e funcionalidades conversacionais. A persistência local via AsyncStorage foi aprovada.

Stack aprovada: React Native, Expo, TypeScript, Expo Router, Context API, useReducer, AsyncStorage, React Native StyleSheet, Lucide React Native, React Native Gifted Charts, Jest, React Native Testing Library, Git e GitHub.

## 3. Estrutura lógica proposta

```text
CajuFinance/
├── AGENTS.md
├── README.md
├── REQUIREMENTS.md
├── ARCHITECTURE.md
├── DESIGN_SYSTEM.md
├── DATA_MODELS.md
├── ROADMAP.md
├── PROGRESS.md
└── src/                    # estrutura lógica, criada por etapas
    ├── app/                # única árvore de rotas e layouts do Expo Router
    ├── screens/            # telas dos módulos financeiros
    ├── components/         # componentes visuais reutilizáveis
    ├── domain/
    │   ├── models/         # entidades e tipos do domínio
    │   └── rules/          # cálculos e validações financeiras
    ├── persistence/        # leitura e gravação via AsyncStorage
    ├── state/              # estado compartilhado e operações locais
    ├── theme/              # tokens visuais aprovados
    ├── utils/              # formatação e funções auxiliares
    └── assets/             # imagens e ícones aprovados
```

O Expo Router define o ponto de entrada e usa uma única árvore de rotas em `src/app/`, confirmada na base do SDK 58. Rotas e layouts compõem as telas de `src/screens/`, que podem usar a API de navegação sem importar módulos de rota. Criar módulos e pastas conforme forem necessários. A organização dos testes será confirmada na configuração.

## 4. Responsabilidades e dependências

| Camada | Responsabilidade | Dependências permitidas |
| --- | --- | --- |
| Telas | Compor interface, receber entradas e apresentar resultados | Componentes, estado, API do Expo Router, tema e utilitários |
| Componentes | Exibir informações e emitir eventos de interação | Tema, utilitários e tipos necessários |
| Rotas e layouts | Organizar acesso às telas e compor provedores onde necessário | Expo Router, telas e provedores |
| Estado | Manter registros em Context API, coordenar operações e atualizações com useReducer | Modelos, regras do domínio e adaptador de persistência |
| Persistência | Ler e gravar o formato local; devolver dados ou erros ao estado | AsyncStorage e contratos de dados necessários |
| Domínio | Representar entidades, validar dados e calcular indicadores | TypeScript/JavaScript e funções puras necessárias |
| Tema e utilitários | Padronizar estilos e formatação | Sem dependência de telas ou estado |

A persistência lê e grava registros e trata erros de armazenamento. O estado coordena a restauração e encaminha os dados às validações de domínio antes de publicar os registros. Tratar falhas de leitura e gravação sem anunciar sucesso indevido. O formato dos dados e a recuperação de falhas aguardam detalhamento.

O domínio não deve depender de React Native, navegação ou componentes visuais. Evitar dependências circulares. Componentes não devem duplicar cálculos financeiros. Não introduzir camadas de servidor, repositórios de banco ou abstrações sem necessidade demonstrada.

## 5. Fluxo de dados

```mermaid
flowchart TD
    A[Interação do usuário] --> B[Tela e formulário]
    B --> C[Operação de estado]
    C --> D[Validação e regras do domínio]
    D -->|Inválido| E[Mensagem de erro na interface]
    D -->|Válido| F[Atualização dos registros compartilhados]
    F --> P[Persistência local via AsyncStorage]
    F --> G[Indicadores derivados dos registros]
    G --> H[Dashboard, relatórios, orçamentos e metas]
```

Manter uma fonte de verdade para os registros financeiros. Indicadores derivados devem ser recalculados a partir dos registros, sem duplicar totais em estados independentes. Estado temporário de formulários pode permanecer na própria tela. Uma operação inválida não deve alterar os registros. Exemplos fictícios devem ser identificados e não misturados a dados reais.

Context API e useReducer foram aprovados. O reducer mantém atualizações puras e imutáveis. Leitura e gravação ficam fora do reducer. Definir antes da integração como ordenar gravações, tratar falhas e restabelecer registros válidos sem sobrescrever dados indevidamente.

## 6. Módulos e navegação

| Módulo lógico | Requisitos | Responsabilidade |
| --- | --- | --- |
| Dashboard | RF-08 | Apresentar indicadores consolidados e acesso aos fluxos aprovados |
| Contas e cartões | RF-02, RF-03 | Cadastro e listagem de registros manuais |
| Transações e categorias | RF-04, RF-05 | Registro de receitas/despesas e associação a categorias |
| Orçamentos | RF-06 | Limites e consumo por categoria |
| Metas | RF-07 | Objetivos de economia e progresso |
| Relatórios | RF-09 | Distribuição de despesas e evolução financeira |
| Navegação e formulários | RF-01, RF-10 | Acesso às telas e validação das entradas |

### Mapa aprovado na E03.1

A pilha raiz em `src/app/_layout.tsx` abriga o grupo `(tabs)` com `Tabs` do Expo Router e o grupo `(complementares)`, apresentado sem barra inferior. Os grupos organizam os layouts sem acrescentar segmentos aos caminhos.

| Destino | Caminhos e entradas |
| --- | --- |
| Abas | `/` (Início), `/transacoes`, `/metas` e `/relatorios` |
| Listagens complementares | `/contas`, `/cartoes` e `/orcamentos`, acessíveis pelo Início |
| Cadastros | `/contas/nova`, `/cartoes/novo`, `/orcamentos/novo`, `/transacoes/nova` e `/metas/nova`, acessíveis pelo módulo correspondente |
| Edição | `/<modulo>/[id]/editar` para os cinco módulos com cadastro, conforme as operações aplicáveis e as regras aprovadas |

Voltar ou cancelar retorna à origem. Um acesso direto sem histórico retorna à listagem ou aba do módulo. Uma rota desconhecida oferece retorno ao Início. A edição de registro inexistente informa o problema e oferece retorno ao módulo. Cadastro e edição compartilham o formulário de cada módulo.

A E03 entregou as quatro abas e as listagens complementares iniciais. Os formulários funcionais e as rotas dinâmicas entram nas etapas dos módulos. Filtros ficam nas listagens e a exclusão parte de uma ação contextual com confirmação, conforme DP-06 e E04-D04/D08. As exclusões de escopo do REQUIREMENTS.md continuam aplicáveis.

## 7. Modelagem e Programação Orientada a Objetos

Entidades previstas: Conta, Cartão, Transação, Categoria, Orçamento e Meta. Definir atributos, relacionamentos, invariantes e responsabilidades em DATA_MODELS.md após as decisões pertinentes. São modelos em código, não tabelas de banco de dados.

Usar classes de domínio quando houver comportamento e invariantes que justifiquem sua existência, tipos/interfaces para contratos e componentes funcionais React para a interface. Separar encapsulamento das regras financeiras da apresentação. Abstração, encapsulamento, herança e polimorfismo devem ser aplicados quando pertinentes; a identificação dos cinco pilares exigidos e a forma de demonstrá-los dependem do material do professor (DP-10). Não inventar um quinto pilar nem forçar hierarquias artificiais. Registrar exemplos reais de aplicação no código para a documentação acadêmica.

## 8. Regras financeiras e tratamento de erros

Centralizar operações entre registros em `domain/rules`, usando os contratos de `domain/models` e os códigos de `domain/errors`. As fórmulas de saldo, orçamento e reservas e a representação em centavos foram aprovadas em E04-D02 a D09 e estão em `DATA_MODELS.md`.

Na E04.2, fábricas validam os campos de cada entidade, e `Transaction` encapsula um contrato imutável, com reconstrução validada e saída serializável. Os formatos de referência são verificados na criação. A existência dos registros relacionados, os limites de datas contra a conta efetiva, as reservas, as exclusões e os resultados agregados pertencem à E04.3. O domínio permanece independente de React, React Native, navegação e persistência.

E04-D16 define que a E04.3 deve validar os centavos de entrada, convertê-los para `BigInt` e manter a precisão inteira durante toda a agregação. Antes de expor o resultado, a regra deve conferir a faixa de inteiros seguros, converter para `number` quando possível ou emitir erro estruturado. Assim, `MAX_SAFE_INTEGER + 2 − 2` é representável independentemente da ordem dos registros. Os helpers de adição e subtração da E04.2 continuam verificando cada resultado individual. Contratos serializáveis, estado global, atributos persistidos, snapshots do AsyncStorage e JSON continuam usando somente `number` para dinheiro.

E04-D17 aceita registros simples do ambiente atual e objetos com protótipo nulo, que também podem representar mapas de dados próprios. As fábricas validam uma cópia sem protótipo, obtida por descritores, e rejeitam arrays, nulos, instâncias com outros protótipos e acessores, inclusive em origens aninhadas. As fábricas continuam retornando apenas os campos validados e congelados. A inspeção de descritores não constitui isolamento de objetos JavaScript ativos, como proxies.

Não solicitar credenciais, CVV ou número completo de cartão. Não transmitir registros financeiros a serviços externos. Mensagens de erro devem ser compreensíveis e não expor dados sensíveis.

## 9. Interface e qualidade

Reutilizar componentes de formulário, botões, cartões de indicadores e estados vazios conforme DESIGN_SYSTEM.md. Aplicar o sistema visual aprovado e a biblioteca React Native Gifted Charts. O detalhamento dos gráficos permanece pendente. Considerar áreas seguras, teclado, rolagem, contraste e acessibilidade básica (RNF-01 a RNF-04).

Manter funções de domínio testáveis independentemente da interface. Validar tipagem, regras financeiras, formulários, navegação e atualização dos indicadores. Rastrear CT-01 a CT-10 e RNF-05 a RNF-09. Jest e React Native Testing Library estão aprovados. Os critérios acadêmicos específicos seguem pendentes. Registrar somente verificações efetivamente executadas; não declarar aprovação em plataformas não testadas.

## 10. Decisões que condicionam a implementação

Consultar REQUIREMENTS.md e PROGRESS.md para as decisões consolidadas. Os contratos, as regras financeiras e a estratégia de estado e persistência foram aprovados em E04-D01 a E04-D13. Em E04.4, o estado usará objetos simples e imutáveis. Em E04.5, o adaptador AsyncStorage lerá um snapshot versionado, validará o conjunto antes de habilitar escrita e serializará gravações. Totais e catálogo não entram no snapshot. O reducer permanece puro e a recuperação segue E04-D13.

## 11. Próximos passos

Revisar a implementação local da E04.2 e aguardar autorização para os serviços da E04.3. Executar testes incrementalmente conforme E04-D14.
