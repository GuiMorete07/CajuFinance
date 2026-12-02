# DATA_MODELS.md — CajuFinance

## 1. Finalidade e status

As decisões E04-D01 a E04-D14 foram aprovadas na E04.1. A E04.2 implementa entidades e validações locais em `src/domain/`. A E04.3 aplicará as regras que dependem do conjunto de registros. O modelo descreve contratos TypeScript para um aplicativo front-end com persistência local via AsyncStorage.

## 2. Contratos e invariantes locais

Os registros editáveis têm `createdAt` e `updatedAt` UTC obrigatórios e em ordem cronológica. Todos os campos da tabela são obrigatórios, exceto os marcados com `?`. A validação aceita entradas desconhecidas, seleciona os campos do contrato e reconstrói os valores validando-os novamente. Os retornos são somente leitura e congelados.

| Entidade | Campos próprios | Garantia local da E04.2 |
| --- | --- | --- |
| Account | `id: EntityId<'account'>`, `name: string`, `openingBalance: Money`, `openingDate: LocalDate`, `type?: AccountType` | Nome aparado e preenchido, saldo inicial inteiro seguro, data civil válida e tipo predefinido, se informado. |
| Card | `id: EntityId<'card'>`, `name: string`, `accountId: EntityId<'account'>`, `type?: 'debit' ou 'credit'`. No crédito, `creditLimit: Money`, `closingDay` e `dueDay`. | Nome obrigatório, conta vinculada, limite positivo e dias de 1 a 31 no crédito. O tipo omitido em snapshots antigos equivale a débito. |
| Transaction | `id: EntityId<'transaction'>`, `type: TransactionType`, `amount: Money`, `date: LocalDate`, `categoryId: CategoryId`, `source: FinancialSource`, `description?: string` | Valor positivo e data válidos, categoria existente e compatível, origem discriminada. Receita exige conta. Descrição aparada, quando preenchida. |
| Category | `id: CategoryId`, `name: string`, `type: 'income' ou 'expense'` | Catálogo fixo e imutável, sem metadados de edição. |
| Budget | `id: EntityId<'budget'>`, `categoryId: CategoryId`, `period: YearMonth`, `limit: Money` | Período civil válido, categoria de despesa e limite positivo. |
| Goal | `id: EntityId<'goal'>`, `name: string`, `targetAmount: Money`, `dueDate?: LocalDate` | Nome aparado e preenchido, alvo positivo e prazo válido, se informado. |
| GoalMovement | `id: EntityId<'goal-movement'>`, `goalId: EntityId<'goal'>`, `accountId: EntityId<'account'>`, `kind: 'contribution' ou 'withdrawal'`, `amount: Money`, `date: LocalDate` | Formato das duas referências, tipo conhecido, valor positivo e data válida. Somente `createdAt` como metadado. |
| InvoicePayment | `id: EntityId<'invoice-payment'>`, `cardId`, `accountId`, `closingDate: LocalDate`, `date: LocalDate`, `amount: Money` | Um pagamento integral imutável por cartão e fechamento. O valor coincide com as compras da fatura. Somente `createdAt` como metadado. |

A identidade financeira da conta local é um identificador aleatório estável, separado de nome e e-mail. Perfis e snapshots usam AsyncStorage. O SecureStore guarda apenas o identificador de sessão e os verificadores com salt e algoritmo. A importação registra o titular uma única vez e conserva a fonte. Os pagamentos de fatura pertencem ao snapshot financeiro do usuário, sem duplicar as transações de compra. [Arquitetura da persistência](ARCHITECTURE.md#12-autenticação-local-e-importação)

### Regras aprovadas por decisão

| ID | Regra e etapa de aplicação |
| --- | --- |
| E04-D01 | Contas têm nome obrigatório, saldo inicial, data-base e metadados. Tipo opcional: Conta corrente, Poupança, Carteira ou Outra. Nomes iguais são aceitos com IDs distintos. |
| E04-D02 | O saldo inicial representa o início da data-base e pode ser positivo, zero ou negativo. Transações na data-base entram no cálculo. Saldo inicial fica fora das receitas. A movimentação do caixa segue a modalidade da despesa e as regras de baixa da E06. Edição de valor ou data-base revalida histórico e reservas. Saldo negativo é permitido quando não comprometer reserva ativa. |
| E04-D03 | Cartão tem nome e vínculo obrigatório com conta. A conta vinculada só pode mudar enquanto não houver compras. A E06 pós-apresentação manteve o débito imediato para débito e introduziu a cobrança em fatura para crédito. |
| E04-D04 | Transação usa origem exclusiva de conta ou cartão. Receita usa conta; despesa usa qualquer uma das duas origens. Na criação ou edição, a data fica entre a data-base da conta efetiva e o dia atual, inclusive. A restauração preserva datas civis válidas a partir da data-base sem compará-las com o relógio do aparelho. Edição e exclusão validam o estado resultante. Filtros combinam por interseção período inclusivo, tipo, categoria, conta efetiva e cartão quando pertinente. |
| E04-D05 | Catálogo em código com IDs fixos e tipos distintos, sem criação, edição ou exclusão pelo usuário. Reembolsos são receitas manuais sem vínculo automático com despesa anterior. O catálogo fica fora do snapshot. |
| E04-D06 | Orçamento é único por categoria de despesa e mês civil. Consumo soma despesas elegíveis. Restante = máximo de limite menos consumo e zero. Excedente = máximo de consumo menos limite e zero. Percentual = consumo dividido pelo limite × 100, inclusive acima de 100%. O limite visual da barra pode ser 100%. Excedente não bloqueia a despesa. |
| E04-D07 | Movimento de meta na data corrente reserva saldo disponível ou libera a reserva da mesma combinação de meta e conta. A contribuição não supera o disponível, e a retirada não supera a reserva. Nenhuma operação deixa reserva ativa sem cobertura. Alcançar ou superar o alvo conclui a meta. Retirar ou mudar o alvo pode reabri-la. Prazo é informativo. |
| E04-D08 | Após confirmação explícita, excluir definitivamente a meta e apenas seus movimentos em uma única transição validada, desde que a reserva esteja zerada em cada conta vinculada. Metas sem histórico podem ser excluídas. Com reserva ativa, orientar o resgate integral por conta. Preservar saldos, receitas, despesas, patrimônio e demais metas, sem deixar referências órfãs. Bloquear a exclusão de conta referenciada por cartão, transação ou movimento e de cartão com compras. Excluir transação apenas com estado resultante válido. Excluir orçamento mantém despesas. Permitir retirada parcial e corrigir movimentos por lançamento compensatório explícito. |
| E04-D09 | Dinheiro em centavos inteiros seguros serializáveis como `number`. Rejeitar entradas inválidas, mais de duas casas e resultados de operações fora da faixa. Arredondamento de percentuais é de apresentação. Comparações de limite e meta usam os valores em centavos. |
| E04-D10 | Datas financeiras em `YYYY-MM-DD`, meses em `YYYY-MM` e metadados em ISO UTC. IDs locais com prefixo por tipo e sequência global persistível, sem reutilização após exclusão. O catálogo usa namespace separado. Geração fora do reducer. |
| E04-D11 | Classes para invariantes e comportamento justificados; tipos discriminados e funções puras para os demais contratos. Futuro estado com objetos imutáveis e fábricas para reconstrução validada. Herança e polimorfismo apenas quando houver caso técnico. Requisitos acadêmicos dos cinco pilares seguem em DP-10. |
| E04-D12 | AsyncStorage com snapshot versionado e sequência por usuário. Validação integral antes da hidratação e fila serial de escrita. A E06 lê a versão 1 e usa a versão 2 quando há crédito. Totais derivados e catálogo ficam fora do snapshot. |
| E04-D13 | Chave ausente inicia vazia. Falha de leitura, dado inválido ou versão futura impede sobrescrita. Permitir nova tentativa em falha transitória e exigir confirmação para reiniciar. Migração com falha preserva o original. Cópia anterior permanece proposta futura. |
| E04-D14 | Testes desde a E04.2 e durante cada subtarefa. E04.6 consolida integração, recuperação de falhas e cobertura. |
| E04-D16 | Validar os centavos inteiros seguros de entrada, converter para `BigInt` e agregar com precisão inteira na E04.3. Verificar os limites seguros do resultado final antes de converter para `number`. Emitir erro estruturado quando a saída não for representável. |
| E04-D17 | Validar em execução o tipo dos IDs e aceitar somente registros de dados próprios, inclusive na origem aninhada da transação. Verificar o limite monetário textual antes de converter para `number`. |

## 3. Catálogo fixo

- Receitas: Salário, Trabalho autônomo, Rendimentos, Reembolsos e Outras receitas.
- Despesas: Alimentação, Moradia, Transporte, Saúde, Educação, Lazer, Compras, Serviços e assinaturas e Outras despesas.

Os IDs começam com `cat:` e são constantes em `src/domain/models/category.ts`. Referências de conta, cartão e meta seguem o padrão `tipo:sequência`. O alocador local recebe o último número emitido e retorna o novo ID e o próximo valor da sequência. A manutenção de uma sequência única entre operações e sessões entra nas etapas de estado e persistência.

## 4. Indicadores derivados e validações entre registros

- Saldo total da conta = saldo inicial + receitas − despesas diretas e no débito − pagamentos simulados de faturas. Compras no crédito formam dívida até o pagamento.
- Saldo reservado da conta = contribuições − retiradas vinculadas à conta. Saldo disponível = saldo total − reservado.
- Patrimônio consolidado = soma dos saldos totais − dívida de cartões em aberto. Acumulado da meta = contribuições − retiradas vinculadas à meta. Reserva e liberação não geram receitas, despesas ou consumo de orçamento.
- Percentual de orçamento e progresso de metas são derivados dos registros. Dashboard e relatórios devem usar as mesmas regras de agregação. Períodos e métricas detalhadas dos relatórios seguem para E09/E10.

A E04.2 valida o formato dos IDs, a origem permitida e a categoria do catálogo. A existência das contas, cartões e metas referenciados, a conta efetiva da compra, a janela de datas, a unicidade do orçamento, a ausência de IDs duplicados, as reservas, os saldos agregados e as políticas de exclusão dependem dos serviços da E04.3. A validação da hidratação dependerá das mesmas regras na E04.5. Os saldos, os totais, a reserva e o progresso não são atributos persistidos.

## 5. Representação técnica na E04.2

- `Money` aceita centavos inteiros seguros. O parser pt-BR aceita vírgula decimal com até duas casas e sinal negativo, sem agrupadores de milhares. As fábricas exigem positividade nos contextos aplicáveis. Soma e subtração verificam os limites de segurança.
- `LocalDate` e `YearMonth` preservam a data como texto e validam calendário. Metadados UTC são representados com milissegundos, acrescentados quando omitidos na entrada. O domínio não utiliza relógio real para criar registros.
- `Transaction` encapsula dados mediante fábrica, fornece `isExpense()` e expõe um objeto imutável por `toData()`. A reconstrução chama a fábrica novamente. Outras entidades usam contratos e fábricas. O estado futuro compõe os objetos por ID.
- `DomainError` distingue dados inválidos de violações de invariantes e fornece código, campo e mensagem. As regras globais adicionarão os códigos necessários na E04.3.

## 6. Rastreabilidade dos testes

| Caso | Cenário | Resultado esperado |
| --- | --- | --- |
| DM-01 | Valor R$ 0,10 + R$ 0,20 em centavos | 30 centavos, sem erro de arredondamento. |
| DM-02 | Transação com valor zero, negativo ou inválido | Rejeição sem alterar estado. |
| DM-03 | Data inexistente ou categoria/vínculo inexistente | Rejeição sem alterar estado. |
| DM-04 | Despesas elegíveis de 3000 e 2000 centavos; orçamento de 10000 | Consumo 5000 e progresso 50%, para despesas elegíveis no mesmo mês. |
| DM-05 | Orçamento excedido | Indicação textual de excesso; resultado numérico e apresentação conforme detalhamento aprovado. |
| DM-06 | Meta de 10000 centavos com acumulado aprovado de 2500 | Progresso 25%, após DP-05. |
| DM-07 | Coleções vazias | Sem NaN, Infinity ou gráficos fictícios. |
| DM-08 | Registrar compra de 3000 centavos no cartão de uma conta com saldo de 10000 centavos, sem outras movimentações | Saldo da conta reduzido imediatamente para 7000 e soma de despesas aumentada em 3000 uma única vez. |
| DM-09 | Mesmos registros e período em dashboard e relatório | Totais coerentes. |
| DM-10 | Registrar despesas elegíveis da mesma categoria em meses distintos | O orçamento considera apenas o mês correspondente; validar fronteiras após detalhamento de DP-04. |
| DM-11 | Usar categoria de tipo incompatível na transação ou categoria de receita no orçamento | Rejeição sem alterar os registros. |
| DM-12 | Tentar criar cartão com conta inexistente ou alterar registro com referência incompatível | Rejeição sem alterar os registros. Validar também as restrições de exclusão aprovadas em E04-D08 na E04.3. |

A seção 48 de [PROGRESS.md](PROGRESS.md) vincula os critérios DM-01 a DM-12 às suítes de domínio e estado e indica as validações visuais pendentes. O CT-10 tem evidência automatizada de persistência. A durabilidade nativa de registros será verificada na E05.

## 7. Próxima etapa

Os contratos e invariantes da E04 estão integrados ao estado global e à persistência. Os módulos de interface passam a consumir esses contratos a partir da E05, quando autorizada.
