# CajuFinance

Aplicativo mobile de gestão financeira pessoal — front-end acadêmico.

## Sobre o projeto

O CajuFinance tem como proposta centralizar contas, cartões, receitas, despesas, orçamentos e metas em um painel único, facilitando a organização e a compreensão das finanças pessoais.

O público-alvo é composto por pessoas que buscam melhorar seu controle financeiro, sem restrição a um nicho específico. O aplicativo pretende reduzir a dispersão das informações entre diferentes aplicativos, planilhas e anotações.

Esta versão contempla exclusivamente o front-end mobile, com interfaces interativas, navegação, formulários, gerenciamento de estado e regras de negócio executadas no próprio aplicativo. Não se trata de um serviço bancário real.

## Objetivos

### Objetivo geral

Projetar e desenvolver o front-end de um aplicativo mobile de gestão financeira pessoal que centralize contas, cartões, transações, orçamentos e metas, proporcionando maior clareza e controle financeiro ao usuário.

### Objetivos específicos

- Desenvolver a aplicação mobile utilizando React Native, JavaScript e TypeScript.
- Projetar as interfaces e a navegação a partir de protótipos de tela.
- Implementar um dashboard com indicadores financeiros e visualizações conforme os requisitos aprovados.
- Validar as funcionalidades por meio de testes funcionais.

## Funcionalidades previstas

| Módulo | Finalidade |
| --- | --- |
| Contas e cartões | Cadastrar e visualizar registros financeiros, sem integração bancária. |
| Receitas e despesas | Registrar movimentações com valor, data, tipo e vínculo à conta ou cartão. |
| Categorias | Classificar receitas e despesas com categorias predefinidas distintas. |
| Orçamentos | Definir limites mensais por categoria de despesa e acompanhar seu consumo. |
| Metas | Definir objetivos de economia e acompanhar seu progresso. |
| Dashboard | Apresentar saldo consolidado, receitas, despesas e progresso de orçamentos e metas. |
| Relatórios | Exibir gráficos de distribuição de despesas e evolução financeira. |

A aplicação deverá possuir navegação entre telas, componentes reutilizáveis e formulários com validação. Os indicadores deverão refletir os registros manipulados no front-end. Cadastro, visualização, edição, exclusão e filtros básicos estão aprovados nos módulos pertinentes. Os detalhes e critérios de aceite serão definidos em `REQUIREMENTS.md`.

As funcionalidades descritas são planejadas, não uma declaração de que já foram implementadas.

## Escopo e exclusões

Não fazem parte desta versão:

- Back-end, servidores e bancos de dados, inclusive bancos locais.
- Integração com instituições financeiras ou Open Finance.
- Processamento real de pagamentos ou transferências.
- Autenticação real, serviços externos e inteligência artificial generativa.

Assistente financeiro, chatbot e funcionalidades conversacionais estão excluídos.

Os registros serão persistidos localmente entre sessões via AsyncStorage. Dados fictícios de demonstração devem ser identificados. Cadastros e armazenamento dispensam senhas, credenciais bancárias, números completos de cartão e códigos de segurança.

## Tecnologias

| Tecnologia | Aplicação prevista |
| --- | --- |
| React Native | Desenvolvimento das interfaces mobile. |
| JavaScript | Lógica da aplicação e manipulação de dados. |
| TypeScript | Tipagem, modelagem do domínio e prevenção de erros. |
| Git e GitHub | Versionamento e colaboração da equipe. |
| VS Code | Ambiente de desenvolvimento. |
| Codex | Auxílio à implementação e revisão de código. |

Stack complementar aprovada: Expo, Expo Router, Context API, useReducer, AsyncStorage, React Native StyleSheet, Lucide React Native, React Native Gifted Charts, Jest e React Native Testing Library. A instalação é incremental e exige autorização para a tarefa e verificação de compatibilidade.

## Interdisciplinaridade

O projeto integra quatro disciplinas:

- **Programação para Dispositivos Móveis I:** interfaces, navegação, estados e manipulação de dados.
- **Programação II – POO:** modelagem de entidades, responsabilidades e regras de negócio, com aplicação dos conceitos previstos na disciplina.
- **Tópicos Avançados em Análise e Desenvolvimento de Sistemas:** arquitetura do front-end, tipagem e fluxo de dados.
- **Avaliação de Software:** testes funcionais, validação dos requisitos e qualidade do aplicativo.

A documentação acadêmica deverá refletir o código e as atividades efetivamente realizadas, com fundamentação teórica e referências conforme as normas ABNT.

## Documentação do projeto

| Arquivo | Responsabilidade |
| --- | --- |
| `AGENTS.md` | Instruções permanentes e restrições para o Codex. |
| `README.md` | Apresentação geral do projeto. |
| `REQUIREMENTS.md` | Requisitos funcionais, não funcionais e critérios de aceite. |
| `ARCHITECTURE.md` | Organização e arquitetura do front-end. |
| `DESIGN_SYSTEM.md` | Identidade visual e padrões de interface. |
| `DATA_MODELS.md` | Entidades, tipos e regras de tratamento dos dados no front-end. |
| `ROADMAP.md` | Etapas e prioridades do desenvolvimento. |
| `PROGRESS.md` | Registro de progresso, decisões e pendências. |

Os arquivos de contexto serão elaborados progressivamente. Consulte `AGENTS.md` antes de realizar alterações. Os modelos de dados não representam tabelas de um banco de dados.

## Estado atual e execução

O projeto tem a navegação e a base visual da E03 validadas no iPhone. A E04 entregou o domínio, o estado global e a persistência local via AsyncStorage, com testes integrados de gravação, restauração e falhas. Os cadastros de contas e cartões e a verificação da durabilidade dos registros no dispositivo estão previstos para a E05. Consulte `PROGRESS.md` para as evidências e pendências.

Na raiz, use `npm.cmd ci` no Windows para restaurar as dependências do lockfile e `npm.cmd run start` para iniciar o Expo. Execute os testes de domínio, estado e persistência com `npm.cmd test` e verifique a tipagem com `npx.cmd tsc --noEmit`.

## Equipe

- Brian Lucas
- Caio Correia
- Guilherme Morete
- Júlia Botelho

**Orientador:** Prof. Sosthenes Carlos Ferreira do Nascimento.

## Documentos acadêmicos de base

- `Artigo Caju Finance(1).pdf`
- `Projeto_Integrador___CajuFinance_ABNT(1).docx`

Esses documentos são a base acadêmica anterior à revisão solicitada pela equipe. As decisões mais recentes aprovadas prevalecem em caso de divergência. Não se presume que os documentos estejam presentes no repositório.

---

CajuFinance — Projeto acadêmico, 2026.
