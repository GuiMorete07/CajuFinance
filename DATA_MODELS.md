# DATA_MODELS.md — CajuFinance

## 1. Finalidade e status

Proposta de modelagem do domínio financeiro em TypeScript, alinhada a AGENTS.md, README.md, REQUIREMENTS.md, ARCHITECTURE.md e DESIGN_SYSTEM.md e às seções de POO e funcionalidades do Projeto Integrador. Os documentos acadêmicos identificam seis entidades, mas não especificam todos os seus atributos e regras. Os campos e contratos abaixo são propostas para aprovação, não código implementado nem decisões financeiras definitivas.

Não criar banco de dados, tabelas físicas, back-end, APIs, autenticação ou integração bancária. AsyncStorage foi aprovado para persistência local, isolada do domínio. Não iniciar programação pela leitura deste documento.

## 2. Convenções técnicas propostas

- Identificadores de código em inglês, consistentes com os nomes dos componentes; interface em português brasileiro.
- `EntityId`: string única e estável no conjunto de registros, gerada localmente. Estratégia de geração a definir sem dependências não aprovadas.
- `Money`: number representando centavos inteiros seguros (`Number.isSafeInteger`). Valores de movimentação e limites devem ser positivos; saldos podem ser negativos. Converter entradas decimais sem acumular erros de ponto flutuante. Exemplo: R$ 125,90 corresponde a 12590 centavos.
- `LocalDate`: string de data civil válida no formato YYYY-MM-DD, sem conversão implícita para UTC. Validar calendário, não apenas formato.
- `TransactionType`: união literal `'income' | 'expense'`.
- `FinancialSource`: união discriminada `{ kind: 'account'; id: EntityId } | { kind: 'card'; id: EntityId }`. Exatamente um vínculo por transação; combinações permitidas dependem de DP-03.
- Usar BRL e pt-BR na apresentação. A formatação detalhada de datas continua pendente.
- Usar tipagem explícita, sem `any` injustificado; não usar strings formatadas como valores de cálculo.

## 3. Entidades e atributos candidatos (DP-02)

Todos os campos listados são candidatos mínimos; obrigatoriedade definitiva depende da equipe. Campos condicionais não devem ser implementados antes da decisão indicada.

| Entidade | Atributos propostos | Responsabilidade |
| --- | --- | --- |
| Account (Conta) | id: EntityId; name: string; openingBalance: Money (DP-03) | Identificar uma conta manual e representar seu saldo inicial se aprovado. |
| Card (Cartão) | id: EntityId; name: string; accountId: EntityId (vínculo aprovado) | Identificar um cartão manual vinculado a uma conta existente. Outros campos e regras dependem de DP-02/03. |
| Transaction (Transação) | id: EntityId; type: TransactionType; amount: Money; date: LocalDate; categoryId: EntityId; source: FinancialSource | Representar uma receita ou despesa válida e seu vínculo financeiro. |
| Category (Categoria) | id: EntityId; name: string; tipo compatível com TransactionType (representação proposta) | Classificar receitas e despesas com categorias predefinidas distintas. O catálogo inicial aguarda aprovação. |
| Budget (Orçamento) | id: EntityId; categoryId: EntityId; limit: Money; mês de referência (representação pendente) | Representar limite mensal associado a uma categoria de despesa. |
| Goal (Meta) | id: EntityId; name: string; targetAmount: Money | Representar um objetivo de economia. Origem do valor acumulado depende de DP-05. |

Descrição de transação, instituição, tipo de conta, prazo da meta, limite de cartão e outros campos não são obrigatórios por este documento. Não solicitar agência, número de conta, número completo de cartão, CVV, senha ou credenciais reais. Não copiar dados da interface fictícia.

## 4. Relacionamentos lógicos

```mermaid
flowchart LR
    A[Conta] ---|conta vinculada| C[Cartão]
    A ---|vínculo direto| T[Transação]
    C[Cartão] ---|vínculo alternativo| T
    K[Categoria] ---|classifica| T
    K ---|define categoria| B[Orçamento]
    T -.->|despesas elegíveis| B
    A -.->|contribuições vinculadas ao saldo| G[Meta]
```

- Uma categoria pode classificar várias transações; cada transação possui uma categoria existente.
- Uma conta ou cartão pode estar associado a várias transações. Cada transação tem exatamente uma origem financeira. Para uma compra, essa origem é o cartão e a conta afetada é obtida pelo vínculo do cartão.
- Um orçamento referencia uma categoria existente. A quantidade de orçamentos por categoria/período depende de DP-04.
- Cada cartão referencia uma conta existente. Uma compra referencia o cartão como origem e afeta o saldo da conta vinculada sem criar outra despesa. Contribuições a metas se vinculam ao saldo das contas. A separação entre saldo disponível e valor reservado, sem registrar contribuições como despesas, continua como proposta.
- Relacionamentos são referências por identificador em memória, não chaves estrangeiras de banco de dados.

## 5. POO e organização do domínio

Localização proposta: `src/domain/models/` para entidades e contratos; `src/domain/rules/` para cálculos e validações. O domínio não depende de React Native, telas, navegação ou estado.

| Classe candidata | Comportamento proposto |
| --- | --- |
| Account | Validar identificação e saldo inicial, se aprovado. |
| Card | Validar identificação manual. |
| Transaction | Validar valor, data e tipo; expor consultas como `isExpense()`. |
| Category | Validar nome e identificação. |
| Budget | Validar limite e categoria; delegar cálculo de consumo às regras. |
| Goal | Validar nome e valor-alvo; delegar cálculo de progresso às regras. |

Usar construtores ou fábricas para garantir invariantes, atributos privados ou somente leitura quando pertinentes e métodos com responsabilidade clara. Interfaces e tipos representam contratos. Não criar setters irrestritos e aplicar as regras aprovadas de edição e exclusão por operação.

- Abstração: representar apenas informações necessárias ao domínio financeiro.
- Encapsulamento: proteger invariantes e evitar alterações inválidas de atributos.
- Herança e polimorfismo: avaliar somente quando houver comportamento comum e substituição coerente; não criar hierarquias artificiais.
- A lista dos cinco pilares exigidos pelo professor permanece pendente (DP-10). Não inventar o quinto nem declarar aplicação de pilares sem código verificável.

## 6. Estado compartilhado

Proposta de contrato conceitual, não implementação:

```ts
interface FinanceState {
  accounts: readonly Account[];
  cards: readonly Card[];
  transactions: readonly Transaction[];
  categories: readonly Category[];
  budgets: readonly Budget[];
  goals: readonly Goal[];
}
```

Manter uma fonte de verdade. Atualizar coleções de forma imutável; se forem usadas instâncias de classes, preservar seus invariantes e protótipos, evitando cópias por spread que eliminem métodos. Não duplicar saldo, totais ou progresso em estados independentes. Estado temporário de formulários permanece separado. Context API e useReducer foram aprovados. A persistência via AsyncStorage é separada do domínio e do reducer. O formato persistido e a restauração validada de dados, inclusive de invariantes de classes quando adotadas, ainda precisam ser detalhados.

## 7. Regras de cálculo e indicadores derivados

| Indicador | Regra ou condição |
| --- | --- |
| Receitas | Soma dos valores das transações do tipo income elegíveis no período aprovado. |
| Despesas | Soma dos valores das transações do tipo expense elegíveis no período aprovado. |
| Saldo consolidado | A compra de cartão reduz imediatamente o saldo da conta vinculada e integra as despesas uma única vez. O limite do cartão não entra no patrimônio. Saldo inicial e fórmula patrimonial completa aguardam detalhamento. |
| Consumo do orçamento | Soma das despesas elegíveis da categoria no mês correspondente, inclusive compras de cartão registradas uma única vez (RN-04). |
| Percentual do orçamento | Consumo / limite × 100. Precisão, arredondamento e tratamento de valores excedentes dependem do detalhamento de DP-04. |
| Progresso da meta | Valor acumulado segundo DP-05 / valor-alvo × 100. Não inventar contribuições. |
| Distribuição de despesas | Agrupar despesas elegíveis por categoria; percentual sobre total de despesas, tratando total zero. |
| Evolução financeira | Agregar registros por intervalo e métrica aprovados (DP-03/04). |

Os indicadores de dashboard e relatórios devem compartilhar regras e critérios de período. Não exibir NaN ou Infinity. Tratar ausência de registros com estado vazio ou zero quando matematicamente adequado. Não substituir decisões pendentes por números fictícios. O design deve apresentar o excesso de forma textual, conforme o tratamento de excedentes que for aprovado.

## 8. Validação e integridade

- Rejeitar nomes obrigatórios vazios, valores não finitos, centavos não inteiros ou fora do intervalo seguro, datas inválidas e tipos desconhecidos.
- Rejeitar referências inexistentes, identificadores duplicados e vínculos incompatíveis com as regras aprovadas.
- Validar antes de alterar o estado; uma operação inválida não altera registros nem indicadores.
- Limites e valores-alvo devem ser positivos para evitar divisão por zero. Saldo inicial, se aprovado, pode ser zero ou negativo.
- Validar somas para evitar estouro do intervalo de inteiros seguros.
- Exibir mensagens compreensíveis em português, sem expor dados sensíveis.
- Preservar referências ao editar ou excluir registros e recalcular indicadores afetados. Exclusão automática em cascata está excluída. Filtros e regras para registros referenciados aguardam aprovação.

## 9. Testes planejados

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
| DM-12 | Tentar criar cartão com conta inexistente ou alterar registro com referência incompatível | Rejeição sem alterar os registros. Validar exclusão de referências após aprovação da política. |

Casos planejados, não executados. Complementam os casos CT de REQUIREMENTS.md. Jest e React Native Testing Library estão aprovados; critérios acadêmicos dependem de DP-10.

## 10. Decisões pendentes antes de implementar

Consultar REQUIREMENTS.md e PROGRESS.md para os detalhamentos pendentes por decisão. Centavos inteiros, estratégia de IDs, data civil e identificadores em inglês permanecem propostas técnicas. A exclusão das funcionalidades conversacionais foi aprovada.

## 11. Próxima etapa

Seguir o ROADMAP.md e aprovar os detalhamentos que bloqueiam cada módulo. A configuração inicial de E02 depende de autorização.
