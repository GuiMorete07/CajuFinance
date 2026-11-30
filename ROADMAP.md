# ROADMAP.md — CajuFinance

## 1. Finalidade

Planejamento técnico incremental do aplicativo mobile acadêmico CajuFinance. Consultar AGENTS.md, README.md, REQUIREMENTS.md, ARCHITECTURE.md, DESIGN_SYSTEM.md e DATA_MODELS.md antes de cada tarefa. Este roteiro é uma proposta de sequência, não um cronograma acadêmico realizado nem autorização para programar.

O escopo permanece exclusivamente front-end, com React Native e TypeScript como direção técnica, sem banco de dados, servidor, integração bancária, pagamentos reais ou IA generativa. Funcionalidades conversacionais estão excluídas. A persistência local via AsyncStorage está aprovada.

## 2. Etapas de desenvolvimento

| ID | Etapa | Entregas previstas | Dependências / aceite |
| --- | --- | --- | --- |
| E00 | Contextualização | Oito arquivos de contexto e revisão integrada | Presença dos arquivos confirmada; achados e pendências registrados em PROGRESS.md |
| E01 | Aprovação técnica | Consolidar escopo, stack, regras e detalhamentos pendentes | Aprovar decisões aplicáveis antes de cada tarefa afetada |
| E02 | Ambiente | Inspecionar repositório; configurar base Expo/React Native/TypeScript e scripts aplicáveis | Autorização específica, versões verificadas e execução básica no ambiente disponível |
| E03 | Fundação visual e navegação | Tokens, componentes básicos, estados vazios e árvore única do Expo Router | Validar rotas e componentes disponíveis; CT-01 completo em E11 |
| E04 | Domínio, estado e persistência | Modelos, validações, Context API/useReducer e integração local via AsyncStorage | Aplicar os contratos e as regras aprovadas, incluindo E04-D12/D13 na integração do snapshot e da recuperação. Cobrir os testes DM e CT-10. |
| E05 | Contas e cartões | Cadastro e listagem manuais; edição, exclusão e filtros conforme regras aprovadas | RF-02/03/10, RN-01, CT-02/03; DP-02/03. DP-06 para operações afetadas e CT-09 |
| E06 | Transações e categorias | Receitas/despesas, vínculos, categorias distintas e operações aprovadas | E04/E05 e catálogo aprovado; RF-04/05/10, CT-03/04; CT-09 conforme DP-06 |
| E07 | Orçamentos | Limites mensais por categoria de despesa e consumo | RF-06, RN-04, CT-05; detalhamento DP-04 e E06; operações conforme DP-06 |
| E08 | Metas | Cadastro e progresso com contribuições vinculadas ao saldo de contas | RF-07, RN-05, CT-06; DP-05 e E04/E05; E06 se o fluxo aprovado depender de transações |
| E09 | Dashboard | Saldo, receitas, despesas e progresso de orçamentos e metas | E06/E07/E08; validar totais e vazios com registros de teste (CT-08) |
| E10 | Relatórios | Distribuição de despesas e evolução financeira | E06/E09, períodos, métricas e gráficos detalhados; CT-07 e CT-08 |
| E11 | Integração e avaliação | Testes integrados, revisão visual, acessibilidade, privacidade e correções | RF-01 a 10, RNF-01 a 09, CT-01 a 10 e casos DM; critérios acadêmicos conforme DP-10 |
| E12 | Entrega acadêmica | Instruções de execução, evidências reais, revisão de documentação e preparação da demonstração | Aceite da equipe; alterações acadêmicas e publicação somente com autorização |

As etapas E04 a E10 podem ser divididas em tarefas menores. E04 pode evoluir junto aos módulos, sem implementar regras ainda indefinidas. A estrutura visual inicial do dashboard pode surgir em E03, mas só será considerada funcional em E09 após integração dos cálculos. Testes devem ocorrer durante todas as etapas, não apenas em E11.

### Divisão aprovada da E03

| Tarefa | Entrega e aceite |
| --- | --- |
| E03.1 | Validar o mapa de rotas, a estrutura das abas e a estratégia de retorno. |
| E03.2 | Implementar os tokens visuais, validar o logotipo original e a referência visual, e documentar seus usos. |
| E03.3 | Criar os componentes reutilizáveis básicos e seus estados visuais. |
| E03.4 | Implementar a navegação e as telas iniciais em pt-BR, incluindo o logotipo oficial no cabeçalho do Início. Os formulários funcionais entram nas etapas dos respectivos módulos. |
| E03.5 | Validar aparência, navegação e acessibilidade nas plataformas disponíveis, com evidências das verificações realizadas. |

### Divisão aprovada da E04

| Tarefa | Entrega e aceite |
| --- | --- |
| E04.1 | Analisar o domínio e aprovar E04-D01 a E04-D14. |
| E04.2 | Implementar entidades, contratos, invariantes locais e testes unitários. |
| E04.3 | Aplicar regras, cálculos e validações entre registros. Testar operações e resultados derivados. |
| E04.3.1 | Definir contratos de coleções, integridade referencial e agregações exatas. |
| E04.3.2 | Implementar regras de contas, cartões, transações e saldos. |
| E04.3.3 | Implementar regras e cálculos de orçamentos. |
| E04.3.4 | Implementar regras e cálculos de metas e reservas. |
| E04.3.5 | Integrar validação global e exclusões e revisar as regras entre registros. |
| E04.4 | Implementar Context API, reducer, ações e seletores, com testes de imutabilidade e transições. |
| E04.5 | Integrar AsyncStorage com formato validado, recuperação e testes de falha. |
| E04.6 | Consolidar testes de integração, recuperação e cobertura a partir dos testes incrementais. |
| E04.7 | Revisar contratos, integração, documentação e evidências DM e CT. |

## 3. Decisões e bloqueios

A stack, a persistência local, a direção visual e as regras centrais aprovadas em E01 estão registradas em PROGRESS.md. A DP-10 continua aberta para o detalhamento dos critérios acadêmicos.

Registrar decisões aprovadas nos documentos pertinentes e em PROGRESS.md. Uma pendência bloqueia a tarefa que depende dela, não necessariamente todas as demais. Não inventar respostas nem considerar aprovação implícita.

## 4. Procedimento por tarefa

1. Ler os documentos relevantes e inspecionar a estrutura real e o estado do Git.
2. Identificar etapa, requisitos, dependências e critérios de aceite.
3. Apresentar plano curto; solicitar aprovação quando houver mudança de escopo, arquitetura, dependências ou decisão pendente.
4. Após autorização explícita, implementar somente a tarefa solicitada.
5. Executar verificações pertinentes conforme scripts e ambiente existentes: tipagem, lint, testes e execução mobile quando disponíveis.
6. Registrar resultados observados, arquivos alterados, limitações e falhas em PROGRESS.md; corrigir e retestar conforme autorização.
7. Aguardar orientação antes de iniciar outra etapa. Não fazer commits, pushes ou publicação sem autorização.

## 5. Critérios de conclusão

Uma tarefa só pode ser marcada como concluída quando os critérios aplicáveis forem atendidos e houver evidência verificável. Código criado não equivale a funcionalidade validada. Se uma verificação não puder ser executada, registrar como não executada e informar os passos para validação posterior.

A entrega deve apresentar navegação funcional, registros manuais, cálculos consistentes, formulários validados, dashboard e relatórios derivados dos dados, interface conforme DESIGN_SYSTEM.md e aplicação demonstrável de POO. Não utilizar números fixos como substitutos de cálculos. Dados de demonstração devem ser identificados como fictícios.

## 6. Cronograma e acompanhamento

Este roadmap define ordem e dependências, sem datas ou durações inventadas. O cronograma Gantt acadêmico deve ser atualizado separadamente com atividades reais, responsáveis e datas confirmadas pela equipe. Não tratar o cronograma antigo como comprovação de execução.

PROGRESS.md será o registro vivo das etapas, tarefas, decisões, testes, bloqueios e evidências. A existência dos arquivos de contexto não comprova implementação do aplicativo. O Codex deve verificar o estado real do projeto antes de registrar progresso.

## 7. Próxima ação

A E11 e a E12 originais permanecem no histórico técnico. Depois da apresentação, a equipe aprovou uma sequência complementar. Os identificadores abaixo são desse ciclo e não substituem as etapas de mesmo número da tabela original.

| Etapa complementar | Entrega registrada | Evidência |
| --- | --- | --- |
| E03 | Campos de data com máscara, calendário e competência mensal | Seção 57 de PROGRESS.md |
| E04 | Correções de layout e atualização dos relatórios | Seção 58 de PROGRESS.md |
| E05 | Autenticação, perfil, sessão e importação única da base anterior | Seções 59–60 de PROGRESS.md |
| E06 | Cartões de crédito, limites, ciclos de cobrança e baixa simulada | Seção 61 de PROGRESS.md |
| E07 | Consolidação, testes e correções da autenticação | Seções 62–65 de PROGRESS.md |
| E08 | Revisão documental e publicação da versão consolidada | Seção 66 de PROGRESS.md |

Os registros do ciclo complementar foram datados em 30/11/2026. A validação em Android e iOS, a medição do login após as correções e a DP-10 permanecem pendentes. O cronograma acadêmico pode usar os registros como evidência de sequência, com as datas e responsabilidades que a equipe tiver confirmado.
