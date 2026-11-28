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

## Funcionalidades

| Módulo | Finalidade |
| --- | --- |
| Contas e cartões | Cadastrar, editar e excluir registros manuais, com vínculo entre cartão e conta. |
| Receitas e despesas | Registrar, editar, excluir e filtrar movimentações por período, tipo, categoria, conta efetiva ou cartão. |
| Categorias | Classificar receitas e despesas com categorias predefinidas distintas. |
| Orçamentos | Definir limites mensais por categoria de despesa e acompanhar seu consumo. |
| Metas | Acompanhar contribuições, retiradas, reservas, progresso e histórico. |
| Dashboard | Consultar patrimônio, saldo disponível, reservas, receitas, despesas e resumos. |
| Relatórios | Comparar receitas e despesas, ver gastos por categoria e acompanhar o resultado mensal no período selecionado. |

A aplicação usa formulários validados e indicadores derivados dos registros locais. A matriz de entrega vincula cada requisito às evidências disponíveis. [REQUIREMENTS.md](REQUIREMENTS.md#9-matriz-final-de-rastreabilidade)

## Escopo e exclusões

Não fazem parte desta versão:

- Back-end, servidores e bancos de dados, inclusive bancos locais.
- Integração com instituições financeiras ou Open Finance.
- Processamento real de pagamentos ou transferências.
- Autenticação real, serviços externos e inteligência artificial generativa.

Assistente financeiro, chatbot e funcionalidades conversacionais estão excluídos.

Os registros são persistidos localmente entre sessões via AsyncStorage. Use registros fictícios identificados na demonstração. Cadastros e armazenamento dispensam senhas, credenciais bancárias, números completos de cartão e códigos de segurança.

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

Consulte `AGENTS.md` antes de realizar alterações e `PROGRESS.md` para o histórico de decisões e verificações.

## Instalação e execução

O projeto usa Expo SDK 58. O ambiente de entrega foi verificado no Windows com Node.js 26.13.1 e npm 11.20.0. Para testar no celular, use uma versão do Expo Go compatível com o SDK 58 e mantenha computador e celular na mesma rede.

Na raiz do projeto, execute no PowerShell:

```powershell
npm.cmd ci
npm.cmd run start
```

Abra o QR do Metro no celular pelo Expo Go. Em ambientes com `npm` disponível diretamente, use `npm` e `npx` no lugar de `npm.cmd` e `npx.cmd`.

Para reproduzir as verificações automatizadas, use:

```powershell
npm.cmd test
npx.cmd tsc --noEmit
npx.cmd expo-doctor
git diff --check
```

A E11 recebeu aprovação manual geral no Expo Go. O histórico registra os resultados automatizados, a compatibilidade da stack e os limites da evidência. [PROGRESS.md](PROGRESS.md)

## Demonstração acadêmica

Use uma base de teste sem lançamentos ou compare os valores com o saldo anterior.

1. Crie uma conta fictícia com R$ 150,00 e data-base no primeiro dia do mês atual. Cadastre um cartão vinculado, um orçamento de Alimentação de R$ 20,00 para o mês e uma meta de R$ 40,00.
2. Registre uma receita de R$ 40,00 na conta e uma despesa de Alimentação de R$ 30,00 pelo cartão, ambas no mês atual. Mostre o patrimônio de R$ 160,00 e o excesso de R$ 10,00 no orçamento.
3. Contribua com R$ 10,00 para a meta. Mostre o histórico, os 25% de progresso, o saldo disponível de R$ 150,00 e o patrimônio preservado.
4. Abra Relatórios e compare os totais com o Início. Aplique o período do cenário, confira os gráficos, aguarde a gravação e reabra o Expo Go para demonstrar a restauração.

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
