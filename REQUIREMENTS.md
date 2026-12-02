# REQUIREMENTS.md — CajuFinance

## 1. Finalidade e status

Este documento especifica os requisitos previstos para o front-end mobile acadêmico do CajuFinance. Deve ser consultado em conjunto com `AGENTS.md` e `README.md`. Nenhum requisito é considerado implementado ou testado apenas por estar documentado.

Base: artigo e Projeto Integrador enviados pela equipe (seções 1.2, 1.3, 3, 5 e 6), com as orientações posteriores da equipe. Os identificadores e critérios abaixo organizam os requisitos existentes; detalhes não definidos nas fontes permanecem pendentes de aprovação.

## 2. Escopo

Aplicativo de gestão financeira pessoal, com registros manuais, navegação, formulários, cálculos e visualizações executados no front-end. Público-alvo: pessoas que desejam organizar suas finanças pessoais, sem nicho específico.

Stack aprovada conforme README.md e ARCHITECTURE.md. Versões e instalação devem ser verificadas na etapa autorizada.

## 3. Requisitos funcionais (RF)

Todos os requisitos desta seção pertencem ao escopo essencial previsto. Os critérios de aceite são condições para validação futura, não resultados de testes.

| ID | Requisito | Critério de aceite |
| --- | --- | --- |
| RF-01 | Navegação entre telas | Todas as telas aprovadas são acessíveis pelos fluxos definidos, sem rotas quebradas. |
| RF-02 | Cadastro e visualização de contas | Uma conta com campos obrigatórios válidos pode ser registrada e aparece na listagem. Não há conexão bancária. |
| RF-03 | Cartões de débito e crédito | Cadastrar, consultar, editar e excluir cartões conforme os vínculos. Para crédito, informar limite e dias de fechamento e vencimento, consultar limites derivados e registrar o pagamento integral simulado de uma fatura fechada. |
| RF-04 | Registro de receitas e despesas | Uma movimentação válida contém valor, data, tipo e vínculo à conta ou cartão, conforme as regras aprovadas; aparece nos registros e atualiza os indicadores pertinentes. |
| RF-05 | Categorização de transações | Cada transação usa uma categoria predefinida existente, compatível com receita ou despesa. Somente categorias de despesa podem ser usadas em orçamentos. |
| RF-06 | Orçamentos mensais por categoria de despesa | O usuário define um limite mensal e visualiza o consumo derivado das despesas elegíveis da categoria no mês correspondente. |
| RF-07 | Metas de economia | O usuário define uma meta e visualiza o progresso derivado das contribuições e retiradas vinculadas às reservas das contas, conforme E04-D07. |
| RF-08 | Dashboard financeiro | Exibe saldo consolidado, receitas, despesas e progresso de orçamentos e metas, coerentes com os registros do aplicativo. |
| RF-09 | Relatórios visuais | Exibe distribuição de despesas por categoria e evolução financeira, com valores coerentes com os registros e períodos aprovados. |
| RF-10 | Validação de formulários | Campos obrigatórios ausentes ou inválidos impedem o registro e recebem mensagens compreensíveis; entradas válidas são aceitas. |
| RF-11 | Entrada e sessão local | Cadastro valida os campos e o e-mail único. Login valida a senha. A sessão persiste, protege as rotas e é encerrada no logout. |
| RF-12 | Perfil | Exibe nome, e-mail e iniciais. Permite alterar nome, e-mail e senha, com confirmação da senha atual para trocar a credencial. |
| RF-13 | Entrada de datas e competência | Campos civis aceitam máscara DD/MM/AAAA e calendário no Android e iOS. Orçamentos usam MM/AAAA e seleção de mês e ano. |
| RF-14 | Faturas de crédito | Agrupa compras por ciclo, exibe total, vencimento e situação e permite uma baixa integral simulada por fatura encerrada. |

Nos módulos pertinentes, cadastro, visualização, edição, exclusão e filtros básicos estão aprovados. Alterações e exclusões válidas atualizam indicadores afetados e preservam referências. Aplicam-se E04-D04 para filtros de transação e E04-D08 para integridade e exclusão. A exclusão definitiva de uma meta inclui apenas seu histórico e exige confirmação e reserva zerada em cada conta vinculada. Exclusões automáticas em cascata para os demais registros e categorias personalizáveis estão excluídas.

## 4. Regras de negócio (RN)

| ID | Regra | Requisitos relacionados |
| --- | --- | --- |
| RN-01 | Contas e cartões são registros informados manualmente; não representam conexão ou saldo consultado em instituições financeiras. | RF-02, RF-03 |
| RN-02 | Uma movimentação deve possuir valor monetário válido e positivo, data válida, tipo (receita ou despesa), categoria e vínculo financeiro conforme o modelo aprovado. | RF-04, RF-05, RF-10 |
| RN-03 | O débito reduz imediatamente o saldo da conta vinculada. No crédito, a compra consome limite e entra nas despesas na data da compra. O pagamento integral simulado debita o caixa e devolve o limite correspondente em operação única. A compra continua sendo uma única despesa no dashboard, nos relatórios e nos orçamentos. | RF-03, RF-04, RF-06, RF-08, RF-09 |
| RN-04 | Consumo do orçamento é a soma das despesas elegíveis da categoria no mês correspondente, na mesma unidade monetária do limite. | RF-06, RF-08 |
| RN-05 | O progresso da meta relaciona o acumulado ao valor-alvo. Contribuições e retiradas alteram a reserva da conta sem alterar receitas, despesas ou patrimônio, conforme E04-D07. | RF-07, RF-08 |
| RN-06 | Dashboard e relatórios devem derivar dos mesmos registros e critérios de agregação; não usar indicadores fixos desconectados dos dados. | RF-08, RF-09 |
| RN-07 | Cálculos devem tratar arredondamento monetário, ausência de registros e divisão por zero. Não exibir NaN ou Infinity. | RF-06 a RF-09 |
| RN-08 | Dados fictícios usados em demonstrações devem ser identificados como exemplos. Nenhuma operação movimenta dinheiro real. | Todos |
| RN-09 | Cada conta local tem snapshot próprio. Apenas uma conta vazia pode importar a base anterior, mediante confirmação. O logout desmonta o estado financeiro da sessão. | RF-11, RF-12 |
| RN-10 | O dia de fechamento pertence ao ciclo que termina naquele dia. Datas de faturamento usam o último dia do mês quando necessário. A baixa exige saldo disponível e nunca é registrada duas vezes. | RF-03, RF-14 |
| RN-11 | Filtros de relatórios usam limites inclusivos e preservam o último período válido diante de erro de entrada. Períodos vazios exibem o estado correspondente. | RF-09, RF-13 |

Cartões cadastrados devem referenciar uma conta existente. Uma compra é vinculada ao cartão, e as regras de domínio identificam a conta afetada por esse vínculo.

As decisões aprovadas E04-D01 a E04-D14 detalham os contratos e as regras em `DATA_MODELS.md`. O registro de aprovação está em `PROGRESS.md`. Os critérios CT referem-se às etapas correspondentes de validação funcional ou integrada.

## 5. Requisitos não funcionais (RNF)

| ID | Requisito | Critério de verificação |
| --- | --- | --- |
| RNF-01 | Usabilidade | Navegação compreensível, rótulos claros e feedback de sucesso ou erro nos formulários. |
| RNF-02 | Consistência visual | Telas seguem os componentes e padrões aprovados em `DESIGN_SYSTEM.md`. |
| RNF-03 | Acessibilidade básica | Textos legíveis, contraste adequado, controles identificáveis e áreas de toque apropriadas. |
| RNF-04 | Adequação mobile | Telas utilizáveis nas dimensões de dispositivo escolhidas para validação, sem conteúdo essencial inacessível por teclado ou rolagem. |
| RNF-05 | Manutenibilidade | Componentes reutilizáveis, tipos explícitos e regras de negócio separadas da apresentação conforme arquitetura aprovada. |
| RNF-06 | Confiabilidade | Entradas inválidas são tratadas e fluxos essenciais não apresentam falhas bloqueantes nos testes realizados. |
| RNF-07 | Privacidade | Proteger a sessão e o verificador da senha local via SecureStore. Manter credenciais bancárias, números completos de cartão e CVV fora dos formulários. Manter os dados financeiros no dispositivo. |
| RNF-08 | Compatibilidade | Usar React Native; validar nos dispositivos/plataformas efetivamente disponíveis e registrar limitações. |
| RNF-09 | Rastreabilidade | Associar funcionalidades e testes aos IDs deste documento e registrar resultados reais em `PROGRESS.md` quando disponível. |

Os critérios de acessibilidade, privacidade e qualidade operacional detalham as diretrizes do AGENTS.md. Não há metas numéricas de desempenho nem matriz de dispositivos aprovadas; não inventar resultados ou certificações.

## 6. Exclusões obrigatórias

- Back-end, servidores e bancos de dados, inclusive bancos locais.
- Firebase, Supabase e serviços equivalentes.
- Integração bancária, Open Finance, pagamentos e transferências reais.
- Autenticação remota, APIs externas e IA generativa.
- Assistente financeiro, chatbot, funcionalidades conversacionais e categorias personalizáveis.
- Pagamento real de faturas, parcelamento, juros e liquidação parcial.

Persistir os registros financeiros via AsyncStorage, separados pelo identificador da conta local. Tratar falhas de leitura e gravação e dados inválidos. A E05 pós-apresentação aprova conta local com sessão persistente, perfil editável, confirmação da senha atual para alterá-la e senha armazenada somente como verificador derivado. A base anterior pode ser importada uma vez, mediante confirmação para uma conta vazia. Identificar exemplos fictícios.

## 7. Decisões e detalhamentos pendentes

| ID | Situação e detalhamento | Impacto |
| --- | --- | --- |
| DP-01 | Assistente e funcionalidades conversacionais excluídos. | Escopo |
| DP-02 | Campos e catálogo inicial aprovados em E04-D01, D03, D04, D05, D06 e D07. | Modelagem e formulários |
| DP-03 | Data-base e saldo inicial, vínculo de cartão e origem da transação aprovados em E04-D02, D03 e D04. | Saldo e cartões |
| DP-04 | Unicidade mensal, consumo e excedente aprovados em E04-D06. Precisão em D09. A E10 entrega filtro por datas inclusivas, despesas por categoria, comparação de receitas e despesas e resultado mensal dos lançamentos. | Agregações e indicadores |
| DP-05 | Reserva por conta, retirada e preservação do patrimônio aprovadas em E04-D07. | Progresso e saldo |
| DP-06 | Filtros de transação e política de integridade e exclusão aprovados em E04-D04 e D08. A interface os aplica nos módulos pertinentes. | Operações e integridade |
| DP-07 | AsyncStorage, contrato do snapshot e recuperação aprovados em E04-D12 e D13. | Persistência local |
| DP-08 | Stack aprovada. Datas e sequência de IDs em E04-D10, representação do estado em D11 e testes incrementais em D14. Verificar compatibilidade por etapa. | Ambiente e dependências |
| DP-09 | Design system, tema claro, pt-BR, BRL e mapa de navegação da E03.1 aprovados. Validar acessibilidade nas plataformas escolhidas, detalhes de datas e especificação dos gráficos. | Interface e validação |
| DP-10 | Cinco pilares de POO e critérios de Avaliação de Software pendentes; não bloqueiam E02. | Modelagem e avaliação acadêmica |

O Codex deve sinalizar decisões que bloqueiem uma tarefa e aguardar aprovação, sem preencher lacunas silenciosamente.

## 8. Validação funcional mínima planejada

| Caso | Cenário | Resultado esperado |
| --- | --- | --- |
| CT-01 | Navegar pelas telas aprovadas | Fluxos acessíveis e sem falhas de navegação. |
| CT-02 | Registrar conta e cartão com dados válidos | Registros exibidos corretamente. |
| CT-03 | Enviar formulário incompleto ou inválido | Registro rejeitado com mensagem clara. |
| CT-04 | Registrar receita e despesa com categoria e vínculo válidos | Indicadores atualizados conforme regras aprovadas. |
| CT-05 | Registrar despesa elegível para um orçamento | Consumo atualizado uma vez no mês correspondente, sem incluir despesas de outro mês. |
| CT-06 | Atualizar uma meta conforme fluxo aprovado | Progresso consistente com as contribuições. |
| CT-07 | Comparar dashboard e relatórios com registros de teste | Totais e agrupamentos coerentes. |
| CT-08 | Abrir telas sem registros | Estado vazio compreensível e cálculos válidos. |
| CT-09 | Editar ou excluir registro conforme regras aprovadas e aplicar filtro básico | Indicadores afetados atualizados, referências íntegras e lista filtrada conforme critérios aprovados. |
| CT-10 | Reiniciar com dados salvos e simular falhas de leitura/gravação ou dados inválidos | Registros válidos restaurados; falhas tratadas sem carregar conteúdo inválido nem informar sucesso indevido. |

Todos os casos estão planejados, não executados. Os dados de teste e resultados numéricos esperados serão definidos após aprovação das regras financeiras. Registrar ambiente, resultado observado e falhas; retestar correções. Complementar os critérios após orientação da professora Hinata.

A seção 48 de [PROGRESS.md](PROGRESS.md) vincula CT-01 a CT-10 às verificações da E04 e indica as validações pendentes nas telas e no dispositivo.

## 9. Matriz final de rastreabilidade

A E11 recebeu aceite manual geral no Expo Go. A confirmação do responsável foi feita para a etapa como um todo. As referências abaixo indicam as evidências específicas registradas e os pontos que dependem de detalhamento. [PROGRESS.md](PROGRESS.md)

| Requisito | Critérios | Evidência |
| --- | --- | --- |
| RF-01 | CT-01 | Mapa de rotas, testes de abertura e retorno e roteiro integrado da E11. |
| RF-02 | CT-02, CT-09 | Suíte de contas e cartões e aprovação manual da E05, 8/8. |
| RF-03 | CT-02, CT-09 | Cadastro, vínculo obrigatório, edição e bloqueio de exclusão após vínculo verificados na E05. |
| RF-04 | CT-04, CT-09 | Suíte de transações e aprovação manual da E06, 5/5. O débito único por cartão foi verificado. |
| RF-05 | CT-03, CT-04 | Catálogo predefinido e compatibilidade do tipo verificados nas suítes de domínio e transações. |
| RF-06 | CT-05, CT-09 | Suíte de orçamentos verifica atualização, recorte mensal, excesso e preservação de despesas. Roteiro da E11. |
| RF-07 | CT-06, CT-09 | Suíte de metas verifica contribuição, retirada, saldo, progresso, histórico e integridade. Roteiro da E11. |
| RF-08 | CT-04, CT-07, CT-08 | Suíte do dashboard verifica indicadores, reservas, atualização e estados vazios. Roteiro da E11. |
| RF-09 | CT-07, CT-08 | Suíte de relatórios verifica totais consistentes com o dashboard, filtro, agrupamento e dados dos gráficos. Renderização incluída no roteiro da E11. |
| RF-10 | CT-03, CT-09 | Suítes de formulários verificam rejeição, mensagens e preservação de dados digitados. |
| Persistência local | CT-10 | Suítes de snapshot, armazenamento, restauração e fila verificam gravação, recuperação e falhas. A durabilidade de contas e cartões integra a aprovação da E05. A reabertura integrada consta no roteiro da E11. |

| Requisito não funcional | Evidência e limites |
| --- | --- |
| RNF-01 | Rotas, retornos e feedback em formulários revisados na E11. |
| RNF-02 | Identidade visual e componentes reutilizados na revisão da E11. |
| RNF-03 | Rótulos, toque e legendas revisados. O resultado por leitor de tela e configuração de fonte não foi discriminado no aceite manual. |
| RNF-04 | Áreas seguras, teclado e rolagem contemplados na implementação e no roteiro. O aceite geral não discrimina dimensões ou plataformas. |
| RNF-05 | Domínio, estado, apresentação e persistência com responsabilidades descritas em ARCHITECTURE.md. Tipagem aprovada. |
| RNF-06 | Testes de domínio, estado e interface aprovados, com rejeição de entradas inválidas, recuperação e proteção contra duplicidade. |
| RNF-07 | Senhas locais usam Argon2id ou o scrypt legado com salt individual e verificadores no SecureStore. Dados financeiros permanecem no dispositivo, separados por conta. |
| RNF-08 | Expo Doctor aprovado. Exportações Hermes para Android e iOS registradas na E10. Aceite geral no Expo Go sem identificação da plataforma. |
| RNF-09 | Casos DM-01 a DM-12, critérios CT e vínculos com evidências são rastreados nas seções 48 a 56 de PROGRESS.md. |

### Evidências pós-apresentação

| Requisito | Evidência automatizada |
| --- | --- |
| RF-11 e RF-12 | [Rotas e perfil](tests/screens/auth-routes.test.tsx), [credenciais e recuperação](tests/state/local-auth.test.ts) e [estados de espera da autenticação](tests/screens/auth-action.test.tsx). |
| RF-13 | [Máscaras, datas inválidas e seletores](tests/screens/date-fields.test.tsx) e [filtros de relatórios](tests/screens/reports.test.tsx). |
| RF-03, RF-04 e RF-14 | [Fluxo de cadastro e pagamento](tests/screens/accounts-and-cards.test.tsx) e [limites, baixa única, saldo, agregações e restauração](tests/state/credit-cards.test.ts). |

A equipe relatou cadastro e login funcionais no Expo Go e uma tentativa de login de aproximadamente 60 segundos antes do ajuste mais recente. O tempo após o ajuste e o checklist completo por plataforma aguardam confirmação em aparelho. [Checklist manual](README.md#validação-manual-final-no-expo-go)

A DP-10 permanece aberta para o detalhamento acadêmico dos pilares de POO e dos critérios de Avaliação de Software. A evidência por cenário DM permanece no modelo de dados e no histórico. [DATA_MODELS.md](DATA_MODELS.md#6-rastreabilidade-dos-testes) · [PROGRESS.md](PROGRESS.md)

## 10. Controle de alterações

Não iniciar implementação apenas pela leitura deste arquivo. Mudanças de escopo ou requisitos exigem aprovação da equipe e atualização coerente dos arquivos de contexto. Consultar `AGENTS.md` antes de agir. A documentação acadêmica deve refletir apenas tecnologias, funcionalidades e atividades efetivamente utilizadas ou realizadas.
