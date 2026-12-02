# ARCHITECTURE.md — CajuFinance

## 1. Objetivo e status

Arquitetura do front-end mobile entregue pelo CajuFinance. As responsabilidades e os contratos abaixo correspondem à implementação revisada na E11.

## 2. Limites arquiteturais

Toda a lógica financeira é executada no aplicativo. O escopo exclui back-end, servidor, banco de dados, APIs externas, autenticação remota, integração bancária, Open Finance, operações reais, IA generativa e funcionalidades conversacionais. Os registros são persistidos localmente via AsyncStorage por conta.

Stack aprovada: React Native, Expo, TypeScript, Expo Router, Context API, useReducer, AsyncStorage, React Native StyleSheet, Lucide React Native, React Native Gifted Charts, Jest, React Native Testing Library, Git e GitHub.

## 3. Estrutura do repositório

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
├── assets/                 # recursos do aplicativo Expo
├── docs/references/         # referência visual da equipe
├── tests/                  # suítes de domain, state e screens
└── src/
    ├── app/                # única árvore de rotas e layouts do Expo Router
    ├── screens/            # telas dos módulos financeiros
    ├── components/         # componentes visuais reutilizáveis
    ├── domain/
    │   ├── models/         # entidades e tipos do domínio
    │   ├── services/       # operações sobre coleções e agregação monetária
    │   └── rules/          # cálculos e validações financeiras
    ├── persistence/        # leitura e gravação via AsyncStorage
    ├── state/              # estado compartilhado e operações locais
    ├── theme/              # tokens visuais aprovados
    └── assets/             # imagens e ícones aprovados
```

O Expo Router usa uma única árvore em `src/app/`. O grupo `(tabs)` contém Início, Transações, Metas e Relatórios. O grupo `(complementares)` mantém listagens auxiliares, formulários e o histórico de metas na pilha raiz. As rotas compõem as telas de `src/screens/`. A configuração do Jest em `package.json` descobre as três áreas de teste.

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

A persistência lê e grava um snapshot local versionado, com as coleções financeiras e a sequência de identificadores. O estado coordena a restauração e valida os dados pelo domínio antes de publicá-los. As telas recebem estados explícitos de restauração e gravação, descritos na seção 11.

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

### Mapa de rotas com autenticação local

A pilha raiz em `src/app/_layout.tsx` abriga o grupo `(tabs)` com `Tabs` do Expo Router e o grupo `(complementares)`, apresentado sem barra inferior. Os grupos organizam os layouts sem acrescentar segmentos aos caminhos.

| Destino | Caminhos e entradas |
| --- | --- |
| Entrada e cadastro | `/login` e `/cadastro`, disponíveis sem sessão. |
| Perfil | `/perfil`, acessível pelo cabeçalho do Início com sessão ativa. |
| Abas | `/` (Início), `/transacoes`, `/metas` e `/relatorios` |
| Listagens complementares | `/contas`, `/cartoes` e `/orcamentos`, acessíveis pelo Início |
| Faturas | `/cartoes/[id]/faturas`, acessível na listagem de cartões de crédito. |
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

Na E04.3.1, `domain/services` reúne funções que operam sobre os contratos já validados pelas fábricas. `FinancialCollections` contém seis coleções somente leitura e usa `TransactionData`. A criação do conjunto copia e congela os arrays e verifica IDs duplicados por coleção. Os prefixos validados distinguem os tipos. As consultas recebem coleções de registros previamente validados e com IDs únicos. A validação integral de dados externos fica para as etapas de validação global e persistência.

Os resolutores conferem conta de cartão, origem de transação, conta efetiva e vínculos de movimentos de metas. Uma compra por cartão retorna a conta vinculada e preserva o registro original como única despesa. `sumMoneyExact` valida cada parcela em centavos, acumula em `BigInt` e retorna `Money` após verificar a faixa final. Os serviços são independentes da interface, do armazenamento e do relógio.

Na E04.3.2, as validações de proposta reutilizam as fábricas. O histórico da conta considera transações de origem direta ou por cartão e movimentos vinculados à conta. A validação de cartão verifica sua conta e o histórico de compras antes de aceitar uma troca de vínculo. A validação de transação recebe a data civil atual explicitamente. Os filtros são combinados por interseção e preservam a ordem original. Esses serviços verificam as regras do recorte da E04.3.2. A autorização de uma mutação depende também das invariantes globais e das reservas das etapas seguintes.

Saldos individuais e patrimônio consolidado agregam diretamente o saldo inicial e as parcelas assinadas das transações. Cada resultado solicitado tem uma única verificação de faixa final. Um subtotal de receitas, despesas ou saldo individual pode ultrapassar a faixa mesmo quando o resultado de outro cálculo é representável.

Na E04.3.3, a validação de orçamento usa a fábrica e verifica a unicidade da categoria de despesa por mês, ignorando o próprio ID nas edições. O cálculo de consumo percorre uma vez as transações validadas, selecionando despesas pela categoria e pelo mês civil da data. Compras por cartão seguem o mesmo critério das despesas diretas. Limite, consumo, restante e excesso usam centavos inteiros. O percentual é derivado com escala inteira em `BigInt` antes da conversão para `number` e pode ultrapassar 100%. A comparação monetária usa centavos e o excesso tem caráter informativo, conforme E04-D06.

Na E04.3.4, contribuições e retiradas formam saldos líquidos por par conta–meta. As reservas da conta somam todos os pares, e o acumulado da meta reúne suas contas. Cada par deve ser não negativo. O saldo disponível é o saldo total menos a reserva da conta. A cobertura de reservas ativas pode ser verificada isoladamente para uso na E04.3.5. Saldos, reservas e progresso usam intermediários exatos. A data atual é recebida pelo serviço de validação de novos movimentos, que usa a data-base da conta e aceita correções por novo movimento compensatório. O progresso é derivado e o prazo é informativo.

`validateFinancialState` reconstrói coleções pelas fábricas e valida IDs, referências, datas civis, data-base da conta, ciclos de fatura, orçamentos e reservas. A restauração independe da data atual do aparelho. O limite do dia atual é aplicado ao criar ou alterar transações e ao registrar novos movimentos de meta e pagamentos. A cobertura é conferida no estado resultante com precisão inteira. Cada consulta de indicador verifica separadamente a faixa monetária da saída solicitada.

`validateProposedState` compara a proposta com um estado atual já validado. Preserva o vínculo de cartão com compras e o histórico de movimentos, bloqueia exclusão de dependências e aplica a regra de data corrente a novas contribuições e retiradas. Em um lote, novos movimentos são verificados na ordem da sequência dos IDs sobre as demais coleções propostas. `deleteFinancialRecord` remove somente o registro indicado e submete o resultado à mesma validação. Os serviços retornam coleções imutáveis ou erros estruturados. Estado global, sequência persistente, codec e confirmações visuais ficam nas etapas correspondentes.

Não solicitar credenciais, CVV ou número completo de cartão. Não transmitir registros financeiros a serviços externos. Mensagens de erro devem ser compreensíveis e não expor dados sensíveis.

## 9. Interface e qualidade

As telas reutilizam componentes de formulário, botões e estados vazios conforme DESIGN_SYSTEM.md. Os relatórios usam React Native Gifted Charts. O seletor de relatórios aplica datas civis inclusivas, usa as mesmas regras de soma do dashboard e apresenta despesas por categoria, receitas e despesas e o resultado mensal dos meses com lançamentos. Os valores permanecem em centavos até a formatação ou conversão para o gráfico.

Manter funções de domínio testáveis independentemente da interface. Validar tipagem, regras financeiras, formulários, navegação e atualização dos indicadores. Rastrear CT-01 a CT-10 e RNF-05 a RNF-09. Jest e React Native Testing Library estão aprovados. Os critérios acadêmicos específicos seguem pendentes. Registrar somente verificações efetivamente executadas; não declarar aprovação em plataformas não testadas.

## 10. Decisões que condicionam a implementação

Consultar REQUIREMENTS.md e PROGRESS.md para as decisões consolidadas. Os contratos, as regras financeiras e a estratégia de estado e persistência foram aprovados em E04-D01 a E04-D13. O estado da E04.4 usa objetos simples e imutáveis. Na E04.5, a restauração via AsyncStorage valida o snapshot versionado antes de habilitar escrita e o coordenador serializa as gravações. O snapshot armazena as coleções financeiras e a sequência. Totais e catálogo são obtidos do domínio. O reducer permanece puro e a recuperação segue E04-D13.

## 11. Contratos públicos do estado financeiro

O layout raiz monta um único `FinancialProvider` para as rotas financeiras da conta autenticada. O provedor encapsula o dispatch, ordena comandos e encaminha ao coordenador de persistência somente estados publicados pelo React. O reducer verifica a base e a sequência, sem efeitos externos. As ações, os seletores e o codec usam as regras do domínio. A representação compartilhada pelo provedor e pelo codec em `financial-state.ts` depende apenas do domínio, o que mantém o grafo de dependências acíclico.

| Hook | Retorno |
| --- | --- |
| `useFinancialRestoration()` | `Readonly<{ availability: FinancialAvailability; retry: () => boolean }>` |
| `useFinancialState()` | `FinancialState`, com coleções imutáveis e `lastSequence`. Pagamentos de fatura aparecem quando registrados. |
| `useFinancialCommands()` | `(command: FinancialCommand) => Promise<FinancialCommandResult>` |
| `useFinancialPersistence()` | `Readonly<{ persistence: FinancialPersistenceStatus; retry: () => boolean }>` |

As telas devem consultar `availability` antes de apresentar dados. `restoring` indica leitura em andamento, `ready` libera a leitura e os comandos e `failed` carrega um erro de armazenamento, snapshot, domínio ou restauração inesperada. Os hooks requerem o provedor. O retorno booleano de `retry()` indica se a tentativa foi iniciada.

Os comandos `create`, `update` e `delete` operam sobre `account`, `card`, `transaction`, `budget` e `goal`. Criação e edição recebem `input` sem ID e metadados. Edição e exclusão recebem o ID tipado do registro. `record-movement` recebe tipo, meta, conta e valor. O provedor atribui a data civil, os metadados e os IDs nas operações aplicáveis.

| Resultado do comando | Significado |
| --- | --- |
| `applied` | Estado publicado em memória, retornado em `state`. A situação da gravação é consultada pelo hook de persistência. |
| `rejected` | Validação recusada com `DomainError`, que inclui `code`, `field`, `kind` e `message`. |
| `unavailable` | Restauração em curso (`restoring`) ou com falha (`restore-failed`). |
| `failed` | Provedor desmontado (`unmounted`), proposta sem publicação (`not-applied`) ou falha inesperada (`unexpected`, com `error: unknown`). |

A persistência pode estar `unavailable` durante a restauração, `pending` enquanto a revisão aguarda gravação, `synced` com `hasSnapshot` indicando se há snapshot, ou `failed` com `WRITE_FAILED`. Os três estados do coordenador incluem `confirmedRevision` e `persistedRevision`. Uma falha de serialização ou escrita mantém em memória a revisão recuperável. Componentes e telas usam os hooks para interpretar esses estados sem acessar o AsyncStorage.

Os seletores recebem `FinancialState` como primeiro argumento, com exceção dos seletores do catálogo. IDs seguem o tipo do registro e valores monetários retornam em centavos.

| Seletores | Argumentos após o estado e retorno |
| --- | --- |
| `selectRecords`, `selectRecordById` | Chave da coleção e, na busca, ID correspondente. Retornam a coleção ou o registro opcional. |
| `selectAccountBalance`, `selectAccountReserve`, `selectAvailableBalance`, `selectAccountIncome`, `selectAccountExpenses` | ID da conta → `Money`. |
| `selectCardAccount`, `selectTransactionAccount` | ID do cartão ou da transação → `Account`. |
| `selectTransactions`, `selectTransactionTotal` | Filtros opcionais → `readonly TransactionData[]`. Para o total, tipo explícito e filtros sem `type` → `Money`. |
| `selectCategories()`, `selectCategoryById(id: CategoryId)` | `readonly Category[]` e `Category \| undefined`, respectivamente. |
| `selectBudgetByCategoryAndPeriod`, `selectBudgetUsage` | Categoria e mês → `Budget \| undefined`. ID do orçamento → `BudgetUsage`. |
| `selectGoalMovements`, `selectGoalReserve`, `selectGoalProgress` | ID da meta → histórico somente leitura ou `GoalProgress`, conforme o seletor. A reserva recebe IDs da conta e da meta e retorna `Money`. |
| `selectNetWorth` | Somente o estado → `Money`. |

Buscas opcionais devolvem `undefined`. Consultas que exigem referências e cálculos fora da faixa podem lançar `DomainError`, incluindo `MISSING_REFERENCE` e `MONEY_OVERFLOW`. A auditoria e a matriz de evidências estão na seção 48 de [PROGRESS.md](PROGRESS.md).

## 12. Autenticação local e importação

| Dependência aprovada | Versão instalada | Função |
| --- | --- | --- |
| `expo-secure-store` | `58.0.3` | Sessão local e verificador por conta, protegidos pelo armazenamento seguro nativo. |
| `expo-crypto` | `58.0.9` | Geração aleatória nativa do identificador e do salt individual de 16 bytes. |
| `@noble/hashes` | `2.4.0` | Argon2id para senhas novas e scrypt para verificadores existentes. Ambos são JavaScript com saída de 32 bytes. |

As versões nativas seguem a matriz do Expo SDK 58 e estão incluídas no Expo Go. A biblioteca usa `TextEncoder`, fornecido pelo Hermes no React Native 0.88. Senhas novas usam Argon2id com 19 MiB, duas iterações e paralelismo 1, conforme a OWASP. Verificadores anteriores sem o campo de algoritmo usam scrypt com N = 2¹⁵, r = 8 e p = 3. O login legado verifica a senha e salva a sessão. A migração ocorre em uma tarefa separada após a abertura da rota privada e a restauração financeira. O verificador migrado usa Argon2id e um novo salt de 16 bytes. A gravação só substitui o verificador original quando ele ainda corresponde ao que foi autenticado. O SecureStore recebe algoritmo, salt e verificador. O identificador de sessão fica em uma chave separada. [Expo SecureStore](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/) · [Expo Crypto](https://docs.expo.dev/versions/v58.0.0/sdk/crypto/) · [APIs de codificação do Expo](https://docs.expo.dev/versions/v58.0.0/sdk/expo/#encoding-apis) · [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)

- `src/auth/local-auth.ts` serializa o cadastro, a validação de credenciais e as mutações de perfil por processo. Nome, e-mail normalizado e identificador são guardados no AsyncStorage. O e-mail é exclusivo entre as contas da instalação. A edição de dados mantém o identificador. A restauração verifica a existência do perfil e do verificador antes de liberar o acesso.
- O layout raiz protege as rotas com `Stack.Protected`. `FinancialSession` cria um provedor financeiro identificado pela conta autenticada. O AsyncStorage usa uma chave de snapshot e um coordenador de gravação por conta. Ao sair, a sessão persistida é removida e o navegador autenticado é desmontado.
- `src/persistence/legacy-import.ts` valida o snapshot anterior e consulta o mesmo coordenador de gravação do provedor financeiro. Um snapshot salvo ou uma revisão recuperável em memória ocupa o destino. A confirmação mantém a posse temporária do coordenador durante a gravação do marcador pendente, a cópia e o registro da conclusão. Se houver interrupção, apenas a mesma conta pode retomar. A fonte é preservada. Para importar, escolha uma conta vazia.
- Na restauração, um verificador ausente ou inválido encerra apenas a sessão daquela conta. O aplicativo preserva o perfil e os dados financeiros e permite a entrada em outra conta. Uma falha nativa ao ler o SecureStore mantém a opção de tentar novamente.
- As versões assíncronas das duas derivações permitem que timers e interface avancem durante o cálculo. O limite de memória da biblioteca é 24 MiB para Argon2id e 40 MiB para scrypt. Se uma ação da interface passar de 20 segundos, o indicador dá lugar a um aviso. A operação continua aguardando a resposta e o envio duplicado permanece bloqueado até a confirmação ou falha.
- Cadastro e login executam uma derivação por tentativa válida. O cadastro obtém o identificador e o salt em uma chamada de aleatoriedade. A restauração lê sessão e perfil em paralelo e valida a estrutura do verificador, com zero derivações. A troca de senha requer verificar a senha atual e derivar o novo verificador.
- No Expo Go, foi relatada uma tentativa de login de aproximadamente 60 segundos. O tempo após o último ajuste e a etapa responsável no aparelho ainda não foram confirmados. O diagnóstico de desenvolvimento mede fila, derivação, SecureStore, restauração financeira e ativação da rota privada. [Instruções](README.md#validação-manual-final-no-expo-go)
- A conta é local à instalação e usa SecureStore no Android e no iOS. A versão web apresenta uma orientação para abrir o aplicativo no celular. O e-mail serve de identificador local, não há verificação por mensagem nem recuperação remota de senha. O AsyncStorage não criptografa os dados de perfil e financeiros. A separação vale dentro da aplicação e depende do isolamento do sistema operacional. Desinstalação, limpeza do aplicativo ou restauração parcial podem interromper o acesso aos dados locais.

## 13. Crédito e faturas simuladas

- O tipo omitido em antigos cartões mantém o comportamento de débito. Cartões de crédito têm limite positivo e dias de fechamento e vencimento entre 1 e 31. Tipo, conta vinculada e dias de faturamento ficam protegidos enquanto existirem compras vinculadas. Nome e limite continuam editáveis se o novo limite cobrir todo o crédito utilizado.
- Cada compra vai para a primeira data de fechamento igual ou posterior à data da compra. Compras no dia do fechamento entram no ciclo que termina naquele dia. O dia configurado é ajustado ao último dia do mês quando necessário. O vencimento é a primeira data configurada posterior ao fechamento, no mesmo mês quando possível. A fatura fica aberta até o fim do dia do fechamento e vencida após o dia de vencimento. O total de faturas ainda não pagas é o limite utilizado.
- O comando `pay-invoice` deriva o valor das compras do ciclo no estado atual. Uma fatura fechada ou vencida pode ser paga integralmente quando a conta vinculada tem saldo disponível suficiente após considerar as reservas. O comando grava um registro imutável na data civil atual e rejeita uma segunda baixa do mesmo ciclo. Alterações que mudariam o total de uma fatura já paga são bloqueadas.
- O pagamento altera caixa e limite. A compra original permanece como despesa na data e categoria em que foi registrada. Assim, o saldo bancário só diminui na baixa, os orçamentos e relatórios contam apenas a compra e o patrimônio já considera a dívida em aberto.
- O snapshot versão 2 inclui cartões de crédito e a coleção opcional de pagamentos. A versão 1 continua válida para dados sem crédito. As duas versões passam pelas mesmas validações de integridade e usam a chave financeira por usuário da E05. Todas as operações ocorrem localmente.

## 14. Exemplos de POO no código

| Conceito | Exemplo para a apresentação |
| --- | --- |
| Classes e objetos | A classe [`Transaction`](src/domain/models/transaction.ts#L38) representa uma transação validada. [`Transaction.create`](src/domain/models/transaction.ts#L45) constrói um objeto da classe após validar a origem, a categoria, a data e o valor. |
| Abstração | O contrato [`FinancialStorage`](src/persistence/financial-storage.ts#L5) oferece leitura e gravação de snapshots. O [coordenador](src/persistence/financial-save-queue.ts#L27) opera sobre essas duas ações. A escolha de chave e backend pertence ao adaptador. |
| Encapsulamento | [`Transaction`](src/domain/models/transaction.ts#L39) guarda o estado em `#data`, congela os dados e usa um construtor privado. [`isExpense` e `toData`](src/domain/models/transaction.ts#L68) expõem o comportamento e a visão serializável. |
| Herança | [`DomainError`](src/domain/errors/domain-error.ts#L29) e [`FinancialStorageError`](src/persistence/financial-storage.ts#L24) estendem a classe `Error`. Cada subclasse inicializa a classe-base com `super` e acrescenta informações próprias. |
| Polimorfismo estrutural | O [`FinancialProvider`](src/state/financial-provider.tsx#L178) recebe qualquer objeto que satisfaça `FinancialStorage`. Em execução, o [coordenador](src/persistence/financial-save-queue.ts#L49) chama `write` ou `read` na implementação recebida. O aplicativo usa [AsyncStorage](src/persistence/financial-storage.ts#L15) e os [testes de persistência](tests/state/financial-persistence.test.tsx) usam um armazenamento controlado com o mesmo contrato. |
