# PROGRESS.md — CajuFinance

## 1. Finalidade

Registro vivo do desenvolvimento acadêmico do CajuFinance. Consultar AGENTS.md e os demais documentos de contexto antes de trabalhar. Este arquivo registra fatos, decisões, bloqueios e evidências; não substitui requisitos nem autoriza implementação.

## 2. Estado atual — 27/11/2026

- E00 concluída com leitura integral e revisão integrada dos oito documentos. E01 consolidada para entrada em E02, com detalhamentos pendentes nas etapas afetadas.
- Os oito documentos foram confirmados na raiz e revisados em conjunto.
- Direção visual definida pelo usuário: fintech premium, tema claro, verde profundo, laranja caju e dourado, inspirados no logotipo e na interface fictícia.
- Escopo: front-end mobile, sem back-end, banco de dados, integração bancária, pagamentos reais ou IA generativa.
- O terminal Windows confirmou Node.js v26.13.1 LTS, npm e npx 11.20.0 e Git 2.56.1.windows.1. O repositório Git local foi inicializado na branch `main`, com índice vazio.
- E02 concluída com Expo SDK 58, Expo Doctor 20/20, tipagem aprovada, bundle iOS gerado pelo Metro e teste manual no iPhone confirmado pelo responsável. Os três registros moderados da mesma cadeia foram aceitos temporariamente para desenvolvimento local, com reavaliação antes da entrega e de qualquer distribuição pública. Evidências nas seções 13 e 14.
- E03.1 aprovada pelo responsável. E03.2 concluída com os tokens aprovados e os arquivos visuais oficiais disponíveis e validados. A aplicação da marca no cabeçalho do Início está prevista para E03.4.

## 3. Documentos de contexto

| Arquivo | Estado após E01 |
| --- | --- |
| AGENTS.md | Presente e revisado; atualizado na consolidação de E01 |
| README.md | Presente e revisado; atualizado na consolidação de E01 |
| REQUIREMENTS.md | Presente e revisado; atualizado na consolidação de E01 |
| ARCHITECTURE.md | Presente e revisado; atualizado na consolidação de E01 |
| DESIGN_SYSTEM.md | Presente e revisado; atualizado na consolidação de E01 |
| DATA_MODELS.md | Presente e revisado; atualizado na consolidação de E01 |
| ROADMAP.md | Presente e revisado; atualizado na consolidação de E01 |
| PROGRESS.md | Presente e revisado; atualizado na consolidação de E01 |

## 4. Acompanhamento do ROADMAP.md

| ID | Etapa | Estado | Evidência / próxima ação |
| --- | --- | --- | --- |
| E00 | Contextualização | Concluído | Oito arquivos lidos integralmente e consistência revisada |
| E01 | Aprovação técnica | Concluído | Stack e decisões centrais aprovadas pelo responsável em 27/11/2026; detalhamentos posteriores registrados abaixo |
| E02 | Ambiente | Concluído | SDK 58, Expo Doctor 20/20, tipagem, bundle iOS e teste manual no iPhone aprovados. Risco residual aceito temporariamente para desenvolvimento local. |
| E03 | Fundação visual e navegação | Concluído | E03.1 a E03.5 concluídas no escopo validado. O responsável aprovou o reteste visual da E03.5.1 em iPhone. Pendências de avaliação na seção 24. |
| E04 | Domínio, estado e persistência | Concluído | E04.1 a E04.7 concluídas no escopo da infraestrutura. Evidências e validações de interface e dispositivo pendentes na seção 48. |
| E05 | Contas e cartões | Concluído | CRUD integrado e aprovado em 8/8 verificações manuais no Expo Go. Evidências na seção 49. |
| E06 | Transações e categorias | Concluído | CRUD e filtros aprovados em 5/5 verificações manuais no Expo Go. Evidências na seção 50. |
| E07 | Orçamentos | Concluído | Aprovação técnica do responsável. Validação manual transferida para a E11, conforme seção 51. |
| E08 | Metas | Concluído | Aprovação técnica do responsável. Validação manual pendente para a E11, conforme seção 52. |
| E09 | Dashboard | Concluído | Aprovação técnica do responsável. Validação manual pendente para a E11, conforme seção 53. |
| E10 | Relatórios | Concluído | Aprovação técnica do responsável. Validação manual pendente para a E11, conforme seção 54. |
| E11 | Integração e avaliação | Concluído | Revisão técnica executada e validação manual no Expo Go aprovada pelo responsável. Evidências na seção 55. |
| E12 | Entrega acadêmica | Concluído | Documentação técnica aprovada pelo responsável. Evidências e pendência acadêmica na seção 56. |

Estados permitidos: Pendente, Em andamento, Bloqueado, Em validação, Concluído. Pendente significa ausência de conclusão comprovada neste registro, não inspeção do código local. Marcar Concluído somente após evidência e critérios de aceite aplicáveis. Não confundir progresso documental com progresso de implementação.

## 5. Decisões e detalhamentos

| ID | Decisão registrada | Detalhamento pendente |
| --- | --- | --- |
| DP-01 | Assistente, chatbots e funcionalidades conversacionais excluídos. | Nenhum detalhamento. |
| DP-02 | Campos e catálogo predefinido aprovados na E04.1. Orçamento usa categoria de despesa. | Aplicar os campos nos módulos. |
| DP-03 | Data-base, saldo inicial e vínculo de cartão aprovados em E04-D02 a D04. Compra conta uma vez e debita imediatamente. | Implementar validações entre registros na E04.3. |
| DP-04 | Limite mensal único, consumo e excedente aprovados em E04-D06 e D09. | Métricas e períodos detalhados dos relatórios. |
| DP-05 | Reserva por conta, retirada e patrimônio aprovados em E04-D07. | Aplicar cobertura e progresso na E04.3. |
| DP-06 | Filtros de transação e integridade e exclusão sem cascata aprovados em E04-D04 e D08. | Implementação nas etapas pertinentes. |
| DP-07 | AsyncStorage, snapshot e recuperação aprovados em E04-D12 e D13. | Adaptador e testes de falhas na E04.5. |
| DP-08 | Stack aprovada na E01. Sequência persistível, estado imutável e testes incrementais aprovados em E04-D10, D11 e D14. | Integração da sequência com estado e persistência, e compatibilidade por etapa. |
| DP-09 | Tema claro, pt-BR, BRL e mapa de rotas aprovados. Logotipo aplicado e validado na E03. | Gráficos, apresentação das datas e verificações físicas pendentes da E11. |
| DP-10 | A estratégia de POO e testes foi aprovada em E04-D11 e D14. | Cinco pilares de POO e critérios específicos de Avaliação de Software continuam em aberto. |

As aprovações de E01 foram registradas em 27/11/2026. As decisões complementares aprovadas na E04.1 estão em DATA_MODELS.md e na seção 25 deste registro.

## 6. Registro de atividades

| Data | Etapa | Atividade | Resultado / evidência |
| --- | --- | --- | --- |
| 26/11/2026 | E00 | Elaboração dos documentos de contexto | Oito arquivos preparados; revisão no workspace pendente |
| 27/11/2026 | E00 | Revisão integrada dos oito arquivos | Presença confirmada; alinhamentos e riscos registrados na análise técnica |
| 27/11/2026 | E01 | Consolidação das decisões e revisão documental | Alterados AGENTS.md, README.md, REQUIREMENTS.md, ARCHITECTURE.md, DESIGN_SYSTEM.md, DATA_MODELS.md, ROADMAP.md e PROGRESS.md. Nenhuma funcionalidade implementada. |
| 27/11/2026 | E02 | Diagnóstico do ambiente e análise do template oficial | Somente PROGRESS.md atualizado. Nenhum arquivo de aplicativo, pasta ou dependência criado. |
| 27/11/2026 | E02 | Retomada autorizada, instalação e validação do template Expo | Estrutura inicial instalada na raiz. Evidências e limitações na seção 11. |
| 27/11/2026 | E02 | Migração autorizada para SDK 57 e revisão de segurança | Hermes corrigido, auditoria de 16 para seis registros. Evidências e limitações na seção 12. |
| 27/11/2026 | E02 | Migração autorizada para SDK 58 por compatibilidade com o iPhone | Bundle iOS gerado no Windows e auditoria reduzida a três registros moderados. Evidências na seção 13. |
| 27/11/2026 | E02 | Encerramento e inicialização autorizada do Git | Teste manual no iPhone confirmado pelo responsável. Repositório local na branch `main`, com índice vazio. |

Para cada tarefa autorizada, acrescentar data, etapa, descrição, requisitos associados, arquivos alterados, resultado, evidência, bloqueios e próxima ação. Não inventar responsáveis, datas de execução, commits ou resultados.

## 7. Registro de testes

| Referência | Tipo | Estado | Evidência |
| --- | --- | --- | --- |
| CT-01 a CT-10 | Casos de REQUIREMENTS.md | Não executados neste registro | Sem evidência |
| Casos DM de DATA_MODELS.md | Testes de domínio | Não executados neste registro | Sem evidência |
| Expo Doctor | Verificação técnica | Aprovado no SDK 58 | 20/20 verificações. Histórico no SDK 57: 21/21; no SDK 56: 21/22. |
| TypeScript | Verificação estática | Aprovado após ajustes | `npx.cmd tsc --noEmit` saiu com código 0 no SDK 58 |
| Metro | Verificação local | Aprovado | `src/app` detectado, manifesto iOS com SDK 58.0.0 e bundle iOS HTTP 200 |
| npm audit e npm audit --omit=dev | Auditoria de dependências | Três registros moderados | Uma cadeia transitiva envolvendo `minimatch`; zero registros altos |
| iPhone físico | Teste manual pelo responsável | Aprovado no SDK 58 | Conexão ao Metro, abertura de Home e navegação Home → Explore → Home sem erros observados |

Ao executar uma verificação, registrar comando ou procedimento, plataforma, resultado real, falhas, correções e reteste. Diferenciar aprovado, falhou, não executado e bloqueado. Não declarar sucesso em ambiente não testado. Não registrar dados financeiros pessoais ou segredos.

## 8. Modelo de atualização por tarefa

```text
Data:
Etapa / tarefa autorizada:
Requisitos e critérios de aceite:
Arquivos alterados:
Decisões aprovadas (referência e evidência):
Verificações executadas e resultados:
Limitações / bloqueios:
Estado final:
Próxima ação proposta:
```

## 9. Regras de manutenção pelo Codex

- No início de uma sessão, ler os documentos relevantes e este registro; verificar o estado real do workspace quando autorizado.
- Atualizar PROGRESS.md após cada tarefa de desenvolvimento autorizada, preservando o histórico e corrigindo registros desatualizados com indicação da correção.
- Não alterar requisitos, arquitetura ou escopo apenas por registrar uma atividade.
- Não instalar dependências, iniciar outra etapa, realizar commits, pushes ou ações destrutivas sem autorização.
- Não marcar tarefa concluída apenas porque o código foi escrito.
- Quando houver divergência entre o registro e o código, informar a equipe e registrar evidência; não sobrescrever trabalho alheio.
- Manter o registro objetivo, em português brasileiro, sem dados sensíveis.

## 10. Diagnóstico de E02 — 27/11/2026

- Comandos de inspeção: Get-Content, Get-ChildItem -Force, consulta a OSVersion e PSVersionTable, Get-Command, leitura do PATH por escopo, Test-Path, Get-ItemProperty e Get-FileHash.
- Investigação do Git: nenhuma resolução de git.exe pelo PATH. Executável e registro de instalação não localizados nos caminhos usuais consultados. Versão indisponível. Também não foram localizados node.exe, npm.cmd ou npx.cmd.
- Template candidato: default oficial do Expo com TypeScript e Expo Router. A referência do SDK 56 lista React Native 0.85 e mínimo Node.js 20.19.x. Escolher a versão estável compatível após verificar o Node LTS disponível. O template contém README.md próprio e o gerador pode emitir AGENTS.md. A inicialização direta na raiz não foi executada.
- Validação: os oito documentos foram lidos. PROGRESS.md recebeu somente a atualização autorizada; os demais documentos foram conferidos por SHA-256. Sem package.json, configuração TypeScript, rotas, dependências ou servidor para validar.
- Próxima ação: disponibilizar Node.js LTS com npm/npx e Git for Windows no terminal, reabrir o VS Code e verificar versões. Solicitar autorização para gerar o template em diretório vazio separado e incorporar apenas arquivos sem conflito, preservando os oito Markdown. E03 permanece pendente.

## 11. Retomada de E02 — 27/11/2026

- A equipe autorizou a geração em pasta temporária separada e a instalação local. Os bloqueios de ferramentas e estratégia do diagnóstico anterior foram resolvidos.
- `Get-ChildItem -Force` identificou inicialmente os oito documentos. `git status --short` confirmou que a raiz está fora de um repositório. `node --version`, `npm.cmd --version`, `npx.cmd --version` e `git --version` confirmaram, respectivamente, v26.13.1, 11.20.0, 11.20.0 e 2.56.1.windows.1. `node -p "process.release.lts"` retornou Lithium.
- O SDK 56, já registrado como candidato, exige Node.js 20.19.x ou superior conforme a referência do Expo. O registro npm informa que o React Native 0.85.3 aceita Node.js >= 25.0.0 entre suas faixas suportadas. A primeira consulta npm no sandbox retornou EACCES. O reteste com acesso autorizado confirmou os metadados de `expo-template-default@sdk-56` e `react-native@0.85`.
- Foi executado `npx.cmd --yes create-expo-app@latest $stage --template expo-template-default@56.0.38 --no-install --no-agents-md`, com `$stage` apontando para a pasta temporária `CajuFinance-E02-56`. Após inspecionar a árvore, os manifestos, o layout e o script de reset, `Copy-Item` integrou somente `.gitignore`, `LICENSE`, `app.json`, `package.json`, `tsconfig.json`, `assets/` e `src/`, com verificação prévia de colisões. Os ajustes locais definiram `CajuFinance` como nome de exibição e `cajufinance` como nome npm, slug e esquema. `npm.cmd pkg` ajustou o nome e retirou os scripts de reset e lint, mantendo `start`, `android`, `ios` e `web`.
- `src/app/` é a única árvore do Expo Router, com `_layout.tsx`, `index.tsx` e `explore.tsx`. O template também trouxe `src/components/`, `src/constants/`, `src/hooks/` e `src/global.css`. O TypeScript estende `expo/tsconfig.base` com modo estrito e aliases `@/*` e `@/assets/*`. A entrada npm é `expo-router/entry`.
- `npm.cmd install --fetch-retries=1 --fetch-timeout=30000` saiu com código 0, criou `package-lock.json` e instalou 626 pacotes na raiz. A auditoria automática informou 11 alertas moderados e cinco altos. Nenhuma correção forçada foi aplicada.
- `npm.cmd ls --depth=0` confirmou as versões diretas: Expo 56.0.24, Expo Router 56.2.22, React e React DOM 19.2.3, React Native 0.85.3, React Native Web 0.21.4, Gesture Handler 2.31.2, Reanimated 4.3.1, Safe Area Context 5.7.0, Screens 4.26.2, Worklets 0.8.3, Expo UI 56.0.26, Constants 56.0.27, Device 56.0.4, Font 56.0.7, Glass Effect 56.0.4, Image 56.0.13, Linking 56.0.19, Splash Screen 56.0.16, Status Bar 56.0.4, Symbols 56.0.7, System UI 56.0.5 e Web Browser 56.0.6. Dependências de desenvolvimento: TypeScript 6.0.3 e @types/react 19.2.18.
- `npx.cmd expo-doctor` executou o Expo Doctor 1.21.9 via cache do npx e saiu com código 1. Passaram 21 de 22 verificações. A falha foi a regressão de memória no Hermes V1 250829098.0.10, incluído pelo React Native 0.85.3. O próprio Doctor indicou Expo SDK 57 com Expo >= 57.0.9 e React Native >= 0.86.2.
- `npx.cmd tsc --noEmit` encontrou TS2307 e TS2882 em imports de CSS do template. Após a adição de `src/css.d.ts`, o mesmo comando saiu com código 0.
- `npx.cmd expo start` iniciou o Metro em `http://localhost:8081`, detectou `src/app` e exibiu o QR do Expo Go. `curl.exe --fail --silent --show-error --max-time 10 http://localhost:8081/status` retornou `packager-status:running`. A verificação foi feita no Windows; a execução em dispositivo físico ou emulador continua pendente.
- `Get-FileHash` com SHA-256 e `Compare-Object` confirmaram que os oito documentos permaneceram idênticos antes e depois da integração. Esta atualização de `PROGRESS.md` é a única alteração documental posterior. O SHA-256 anterior de `PROGRESS.md` era `DC220A636013E33E2EC9AC2366A93E4DD8A0442418E564E197DC5AB67EEEA6AC`.
- Para reproduzir em Android físico, instalar o Expo Go específico do SDK 56 pelo seletor oficial em https://expo.dev/go?device=true&platform=android&sdkVersion=56, conectar o computador e o telefone à mesma rede, executar `npm.cmd ci` se precisar restaurar a instalação e depois `npx.cmd expo start`. Ler o QR no Expo Go. Para iOS físico, a distribuição compatível com SDK 56 exige o fluxo TestFlight da Expo.
- Estado final de E02: em validação. Confirmar com a equipe a migração indicada pelo Expo Doctor e revisar os alertas de auditoria. Após fechar E02 e receber autorização, iniciar E03 com o mapa de rotas, os tokens e os componentes básicos.

## 12. Correção técnica e validação do SDK 57 — 27/11/2026

- Diagnóstico inicial com `Get-ChildItem -Force`, `Get-FileHash`, `git rev-parse --is-inside-work-tree`, `git config --get` e `npm.cmd ls --depth=0`. Ambiente confirmado: Windows 10 build 19045, Node.js 26.13.1 LTS, npm/npx 11.20.0 e Git 2.56.1.windows.1.
- Antes de alterar o projeto, `Copy-Item` criou a cópia de recuperação em `%TEMP%\CajuFinance-E02-SDK56-97e0d510`, fora da raiz. Foram copiados os oito documentos, `package.json`, `package-lock.json`, `app.json`, `tsconfig.json`, `.gitignore` e `src/`. Os arquivos de configuração e documentos foram conferidos por SHA-256. Se for necessário reverter, restaurar os manifestos e as configurações dessa cópia e executar `npm.cmd ci` na raiz. A restauração é um procedimento de contingência e não foi executada.
- As notas oficiais do SDK 57, o guia de atualização, a documentação de ambiente Windows e os metadados npm confirmaram a matriz estável. O SDK exige Node.js a partir de 22.13.x, o React Native 0.86.3 aceita Node.js >= 25 em sua matriz, e o template oficial 57.0.36 declara Expo ~57.0.34, Router ~57.0.32, React 19.2.3 e TypeScript ~6.0.3. As notas confirmam as correções do Hermes nas versões Expo 57.0.9 e 57.0.17.
- `npx.cmd expo install expo@~57.0.34 --fix` saiu com código 0 e alinhou 17 dependências existentes. Durante a troca, o npm emitiu avisos de peers das versões antigas de Reanimated e Worklets. A árvore final em `npm.cmd ls --depth=0` saiu com código 0 e o Expo Doctor passou. Também houve aviso de depreciação DEP0151 do Node para a resolução da entrada ESM do Worklets durante a inclusão dos plugins.
- Expo 56.0.24 → 57.0.34, Expo Router 56.2.22 → 57.0.32, React Native 0.85.3 → 0.86.3 e Hermes 250829098.0.10 → 250829098.0.17. React e React DOM 19.2.3, TypeScript 6.0.3, @types/react 19.2.18, React Native Web 0.21.4, Safe Area Context 5.7.0 e Screens 4.26.2 mantiveram as versões instaladas.
- Outras versões alinhadas: @expo/ui 57.0.26, Constants 57.0.25, Device 57.0.2, Font 57.0.4, Glass Effect 57.0.5, Image 57.0.5, Linking 57.0.14, Splash Screen 57.0.12, Status Bar 57.0.1, Symbols 57.0.3, System UI 57.0.4, Web Browser 57.0.3, Gesture Handler 2.32.0, Reanimated 4.5.1 e Worklets 0.10.1. As versões anteriores estão na seção 11.
- Arquivos alterados: `package.json`, `package-lock.json`, `app.json`, `.gitignore` e este registro. O Expo adicionou os plugins de Font, Image, Status Bar e Web Browser para dependências existentes. Nome CajuFinance, slug e esquema cajufinance, TypeScript e todos os arquivos de `src/` foram preservados. Oito documentos conferidos por SHA-256 antes desta atualização, que alterou apenas o registro.
- `npm.cmd audit` e `npm.cmd audit --omit=dev`, incluindo as consultas estruturadas com `--json`, reportaram os mesmos totais entre si: antes, 16 (cinco altos e 11 moderados). Depois, seis (três altos e três moderados). Saíram do relatório: @expo/cli, @expo/config, @expo/config-plugins, @expo/inline-modules, @expo/local-build-cache-provider, @expo/metro-config, @expo/prebuild-config, expo-splash-screen, glob e zod.
- Cadeia alta: expo-router 57.0.32 é direto, query-string 7.1.3 e decode-uri-component 0.2.2 são transitivos. Risco de indisponibilidade no processamento de parâmetros de URLs, caso entradas malformadas alcancem o parser. A versão 0.5.1 do pacote de decodificação corrige os dois avisos e está fora da faixa ^0.2.2. O npm recomenda Expo Router 58.0.33, fora da matriz validada. Referências: GHSA-vcc3-ghjq-m6fr e GHSA-qr28-fpjm-wq7f.
- Cadeia moderada: expo 57.0.34 é direto, @expo/fingerprint 0.20.17 e minimatch 10.2.6 são transitivos. Risco de consumo de CPU e memória na ferramenta de fingerprint, condicionado ao processamento de padrões glob não confiáveis. A correção minimatch 11.0.1 está fora da faixa ^10.2.6. O npm sugere retornar ao Expo 52.0.49, incompatível com a matriz validada. Referência: GHSA-g3hv-75wg-m249. Foram mantidas as faixas oficiais, sem overrides ou correção forçada. Os seis registros incluem os pacotes acima das dependências com avisos próprios.
- `npx.cmd expo-doctor` saiu com código 0, 21/21. `npx.cmd tsc --noEmit` e `npm.cmd ls --depth=0` saíram com código 0. `npx.cmd expo start` reconheceu a árvore única `src/app` e exibiu o QR do Expo Go. `curl.exe` confirmou `packager-status:running` em localhost:8081. O manifesto foi solicitado com plataforma Android e o bundle retornou HTTP 200. Isso valida a geração do bundle local; a execução em celular ou emulador segue pendente.
- Git: a raiz permanece fora de um repositório. O padrão efetivo de inicialização é `master` e identidade Git não está configurada no contexto inspecionado. `git check-ignore --no-index`, com metadados temporários preexistentes e a raiz como árvore de trabalho, confirmou regras para dependências, caches, temporários, arquivos .env, .npmrc e credenciais. `package-lock.json` e `.env.example` podem ser versionados. Proposta, após autorização: `git init -b main`, identidade via `git config --local` e revisão de `git status --short --ignored` antes de preparar o primeiro commit.
- Android físico: instalar Expo Go 57.0.9 pelo seletor oficial https://expo.dev/go?device=true&platform=android&sdkVersion=57, conectar o telefone e o computador à mesma rede e escanear no Expo Go o QR de `npx.cmd expo start`.
- E02 em validação por risco residual nas duas cadeias. Próxima decisão da equipe: aguardar versões corretivas compatíveis ou autorizar a avaliação de outro SDK. E03 aguarda autorização após a decisão sobre E02. A etapa prevê validar o mapa de rotas, os tokens, os componentes básicos e os estados vazios.

## 13. Compatibilidade com iPhone e migração para SDK 58 — 27/11/2026

- A equipe informou que o primeiro teste físico parou na incompatibilidade entre o Expo Go SDK 58.0.0 instalado no iPhone e o projeto SDK 57. A migração para SDK 58 foi autorizada para corrigir essa diferença.
- As [notas oficiais do SDK 58](https://expo.dev/changelog/sdk-58), o [guia de atualização](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/) e os metadados do npm confirmaram estabilidade e compatibilidade. O Expo 58.1.0 estava marcado como `latest`, e o template oficial 58.0.36 indica React Native 0.88.1, React 19.3.0, Expo Router ~58.0.33 e TypeScript ~6.0.3. O Node.js 26.13.1 LTS atende à faixa de Node.js 26 ou posterior do ferramental. O Windows 10 build 19045 executou a CLI e o Metro.
- Antes da mudança, `Copy-Item` criou a recuperação em `%TEMP%\CajuFinance-E02-SDK57-46d7d107`, com os manifestos, as configurações, os oito documentos e `src/`. As cópias de configuração e dos documentos foram conferidas por SHA-256. Para recuperar o SDK 57, restaurar os dois manifestos e os três arquivos de código alterados nesta migração a partir da cópia e executar `npm.cmd ci`.
- A primeira execução de `npx.cmd expo install expo@~58.1.0 --fix` instalou o Expo e atualizou as faixas no manifesto, mas terminou com ERESOLVE na resolução de peers do Expo Router e Expo Symbols na árvore anterior. Foi aplicado `npm.cmd pkg set 'devDependencies.@types/react=~19.3.0'`, conforme o template, e o lockfile foi resolvido numa pasta temporária limpa com `npm.cmd --prefix $stage install --package-lock-only`. A raiz recebeu o lockfile, `npm.cmd ci` instalou 559 pacotes e `npx.cmd expo install --fix` confirmou que as dependências estavam alinhadas. Nenhuma opção de supressão de peers ou de correção forçada foi usada.
- Versões confirmadas por `npm.cmd ls --depth=0`: Expo 57.0.34 → 58.1.0, Router 57.0.32 → 58.0.33, React Native 0.86.3 → 0.88.1, React e React DOM 19.2.3 → 19.3.0, @types/react 19.2.18 → 19.3.3 e Hermes 250829098.0.17 → 260318099.0.5. TypeScript 6.0.3 e React Native Web 0.21.4 foram mantidos. A matriz atualizou também Expo UI e os módulos Expo existentes, Gesture Handler 3.3.0, Reanimated 4.7.1, Safe Area Context 5.11.1, Screens 4.30.1 e Worklets 0.13.0.
- Arquivos alterados: `package.json`, `package-lock.json`, `src/components/app-tabs.tsx`, `src/components/app-tabs.web.tsx`, `src/hooks/use-theme.ts` e este registro. O import das abas nativas passou à API estável do Router. O fallback de tema trata o retorno nulo do React Native e o ref da aba web usa o tipo aceito pelo Pressable. A árvore única `src/app`, seus arquivos, `app.json`, `tsconfig.json` e `.gitignore` mantiveram seus hashes. Os oito documentos mantiveram os hashes durante a migração, antes da atualização autorizada deste registro. A raiz permanece fora de um repositório Git.
- `npx.cmd expo-doctor` saiu com código 0, 20/20. `npx.cmd tsc --noEmit` encontrou diferenças na API de tema e de ref na primeira execução e passou com código 0 após os ajustes. `npm.cmd ls --depth=0` saiu com código 0.
- `npm.cmd audit` e `npm.cmd audit --omit=dev` reportaram três registros moderados e zero altos, contra três moderados e três altos no SDK 57. Os registros altos de Expo Router, query-string e decode-uri-component saíram do relatório. A cadeia remanescente é Expo 58.1.0 → @expo/fingerprint 0.22.0 → minimatch 10.2.6. A versão corrigida 11.0.1 excede a faixa ^10.2.6 do fingerprint, e a sugestão automática de voltar ao Expo 52.0.49 comprometeria a compatibilidade com o iPhone. O risco residual é consumo excessivo de recursos se padrões glob não confiáveis chegarem à ferramenta de fingerprint. Referência: GHSA-g3hv-75wg-m249.
- `npx.cmd expo start` iniciou o Metro local no Windows e reconheceu `src/app`. `/status` retornou `packager-status:running`. Uma solicitação com cabeçalho `expo-platform: ios` retornou manifesto CajuFinance com SDK **58.0.0**, a mesma versão de SDK informada no Expo Go do iPhone. A URL iOS do manifesto entregou o bundle JavaScript com HTTP 200 e 8.359.729 bytes. A checagem não envolveu build nativo ou execução no aparelho. O Metro foi encerrado após a validação.
- Para testar no iPhone, conectar Windows e iPhone à mesma rede, entrar na mesma conta Expo no terminal (`npx.cmd expo login`) e no Expo Go, iniciar `npx.cmd expo start` e escanear o QR pela Câmera do iPhone. Confirmar a abertura da tela inicial e a navegação para Explore e de volta. E02 em validação até a confirmação da equipe; E03 segue pendente de autorização.

## 14. Encerramento de E02 e inicialização do Git — 27/11/2026

- O responsável pelo projeto informou o resultado do teste manual em iPhone físico com Expo Go compatível com SDK 58. A conexão com o Metro foi estabelecida, a tela Home abriu, a navegação Home → Explore → Home funcionou e nenhum erro foi observado. A evidência cobre a execução inicial e as rotas de exemplo. Os testes funcionais dos módulos financeiros e o CT-01 completo permanecem planejados.
- `npm.cmd ls expo react-native react expo-router typescript --depth=0` confirmou Expo 58.1.0, React Native 0.88.1, React 19.3.0, Expo Router 58.0.33 e TypeScript 6.0.3. Os manifestos e as dependências foram mantidos. O resultado de auditoria registrado na seção 13 continua como referência.
- O responsável aceitou temporariamente os três registros moderados da cadeia Expo 58.1.0 → @expo/fingerprint 0.22.0 → minimatch 10.2.6 para desenvolvimento local do protótipo acadêmico. O risco residual é consumo excessivo de CPU e memória se a ferramenta de fingerprint processar padrões glob não confiáveis. Reavaliar antes da entrega e de qualquer distribuição pública.
- Antes da inicialização, `git rev-parse --show-toplevel` confirmou que a pasta estava fora de outro repositório, `git --version` retornou 2.56.1.windows.1 e `git config --get` indicou ausência de `user.name` e `user.email`. A inicialização autorizada com `git init -b main` foi bem-sucedida. A identidade de autor fica pendente de fornecimento pelo responsável antes do primeiro commit.
- Foram alterados somente este registro e o `.gitignore`. O `.gitignore` passou a cobrir `.npmrc` em subpastas, `.netrc` e `.git-credentials`. `git check-ignore -v` confirmou a cobertura de dependências, caches, temporários, arquivos de ambiente, autenticação e credenciais. A verificação de padrões comuns de tokens e chaves nos candidatos não encontrou correspondências.
- `git status` confirmou a branch `main` e `git status --short --ignored` mostrou `.expo/`, `node_modules/` e `expo-env.d.ts` como ignorados. `git ls-files --others --exclude-standard` listou 57 candidatos, incluindo os oito documentos, `src/`, `assets/`, `package.json`, `package-lock.json`, `app.json`, `tsconfig.json`, `.gitignore` e `LICENSE`. O índice está vazio e o repositório está sem commits e remotos.
- E02 concluída. Sugestão para o primeiro commit: `chore: inicializa CajuFinance com Expo SDK 58`. E03 aguarda autorização para validar o mapa de rotas e iniciar os tokens, componentes básicos e estados vazios.

## 15. Preparação do primeiro commit — 27/11/2026

- Conferidos os oito documentos de contexto, o estado concluído da E02 e a branch local `main`. O repositório estava com índice vazio e sem remotos na inspeção inicial.
- A revisão de `.gitignore` e dos 57 candidatos confirmou a exclusão de dependências instaladas, caches do Expo e arquivos locais gerados. A busca por padrões comuns de credenciais, chaves privadas e tokens nos candidatos não encontrou correspondências.
- `npx.cmd expo-doctor` passou em 20/20 verificações e `npx.cmd tsc --noEmit` saiu com código 0.
- A identidade informada pelo responsável foi configurada exclusivamente via `git config --local`. O primeiro commit local foi autorizado com a mensagem `chore: inicializa CajuFinance com Expo SDK 58`. E03 permanece pendente de autorização.

## 16. Aprovação da E03.1 e execução da E03.2 — 27/11/2026

- O responsável aprovou as abas Início, Transações, Metas e Relatórios com `Tabs` do Expo Router. Contas, Cartões e Orçamentos partem do Início e abrem na pilha raiz com a barra inferior oculta. Foram aprovados o mapa e a estratégia de retorno, o tema claro, os ajustes de contraste e a divisão em cinco tarefas. Os formulários funcionais entram nas etapas dos seus módulos. A instalação de Lucide React Native depende de verificação de compatibilidade.
- Criados `src/theme/index.ts` e `src/assets/brand/README.md`. O tema centraliza paleta, usos semânticos, tipografia nativa com escala do sistema, espaçamentos, raios, bordas, sombras para iOS e Android e alvo mínimo de 48 unidades lógicas. A espessura de borda, o raio arredondado e os parâmetros de sombra ficaram documentados como escolhas de implementação.
- Atualizados `ARCHITECTURE.md`, `REQUIREMENTS.md`, `DESIGN_SYSTEM.md`, `ROADMAP.md` e este registro. As combinações de contraste para texto, botões, controles e elementos decorativos constam no design system. As proporções calculadas referem-se a cores sólidas.
- `npx.cmd tsc --noEmit` passou com código 0 e `npx.cmd expo-doctor` passou em 20/20 verificações. `git diff --check` saiu com código 0. `git status --short` listou somente os arquivos esperados da tarefa. O Git emitiu avisos de conversão de finais de linha na cópia de trabalho.
- A primeira tentativa de iniciar o Metro combinou `--offline` e `--localhost`, opções que a CLI trata como mutuamente exclusivas. O reteste com `npx.cmd expo start --offline --port 8082` iniciou o Metro e reconheceu `src/app`. O endpoint `/status` retornou `packager-status:running`. O servidor foi encerrado ao final. A validação visual dos tokens em telas do produto depende de sua aplicação em etapas posteriores.
- E03.2 com tokens concluídos e integração do logotipo pendente de entrega do arquivo original. A pasta da marca está preparada. E03.3 aguarda autorização para iniciar os componentes reutilizáveis. A base Expo SDK 58, os exemplos, o ícone e a splash foram preservados.

## 17. Validação dos recursos visuais da E03.2 — 27/11/2026

- O responsável aprovou o relatório dos tokens e forneceu o original `src/assets/brand/logo-cajufinance.jpeg` (1178 × 1280 px, 83.205 bytes) e a referência `docs/references/dashboard-reference.jpeg` (592 × 1280 px, 71.510 bytes). Os dois arquivos passaram na inspeção visual, na verificação dos marcadores JPEG e na decodificação com System.Drawing. Os hashes SHA-256 conferidos antes e depois da documentação permaneceram idênticos.
- A configuração do Metro reconheceu `.jpeg`, e a leitura de metadados do logotipo retornou um recurso estático JPEG de 1178 × 1280 nas resoluções de plataforma iOS e Android. A aplicação em tela aguarda E03.4. A checagem validou o recurso no empacotador, sem um teste visual no dispositivo.
- Atualizados `DESIGN_SYSTEM.md`, `ROADMAP.md`, `src/assets/brand/README.md` e este registro. Na E03.4, aplicar o original no cabeçalho do Início com dimensionamento proporcional, margem de respiro e identificação acessível quando necessária. A captura do dashboard orienta o design e permanece em `docs/references/`, fora da interface.
- `npx.cmd tsc --noEmit` e `git diff --check` contra o primeiro commit passaram. O Git emitiu apenas avisos de finais de linha. `git status --short` confirmou cinco documentos de contexto modificados e quatro arquivos novos no conjunto acumulado. A revisão incluiu o diff completo dos documentos e os arquivos novos. A configuração Expo, as dependências, as rotas, o ícone e a splash foram preservados.
- E03.2 concluída com os tokens aprovados e os recursos disponíveis e validados. E03.3 aguarda autorização para os componentes básicos. E03.4 aguarda a implementação da navegação e das telas iniciais, com aplicação visual da marca.

## 18. Aprovação da E03.2 e preparação do segundo commit — 27/11/2026

- O responsável aprovou o relatório final da E03.2 e autorizou o segundo commit abrangendo os nove arquivos das etapas E03.1 e E03.2. A preparação confirmou `main`, o primeiro commit `ede69db2126133e5a9d4506f6332ea2ef9cb906f`, a identidade Git local e o índice inicialmente vazio. A E03.1 tem o mapa aprovado e a E03.2 está concluída. A E03.3 aguarda autorização.
- `npx.cmd tsc --noEmit` e `git diff --check` passaram. `npx.cmd expo-doctor` aprovou 20/20 verificações. `git status --short` mostrou somente os caminhos autorizados. Os manifestos, o Expo SDK 58 e as rotas atuais foram preservados. A busca por padrões comuns de credenciais nos arquivos de texto não encontrou correspondências.
- Após a revisão da captura, o responsável confirmou que os dados visíveis estão autorizados para versionamento e aprovou a inclusão do JPEG original no segundo commit. A captura permanece como referência de design.

## 19. Componentes reutilizáveis da E03.3 — 27/11/2026

- A tarefa iniciou com o diretório de trabalho limpo e HEAD em `b0da94b4546b0a42ee90accc4c8539cf451b3f47`. Foram consultados os oito documentos e inspecionados o tema, os componentes, as rotas e os dois recursos visuais.
- Criados `src/components/ui/screen-container.tsx`, `buttons.tsx`, `section-header.tsx`, `states.tsx` e `index.ts`. A entrada central expõe ScreenContainer, PrimaryButton, SecondaryButton, SectionHeader, EmptyState e ErrorState. Os componentes usam o tema claro, a tipografia com escala do sistema e os tokens de `src/theme`.
- ScreenContainer permite rolagem e áreas seguras por borda. O padrão é não adicionar insets próprios, e a tela pode indicar as bordas ainda não cobertas pelo navegador. Os botões compartilham estilos, alvo mínimo de 48 × 48 e bloqueio de ações quando desabilitados ou carregando. Cabeçalhos e estados renderizam ações somente com callback. Os estados aceitam elementos visuais decorativos, e a mensagem de erro usa texto e semântica de alerta.
- `npx.cmd tsc --noEmit` passou após a implementação e os ajustes finais. `npx.cmd expo-doctor` aprovou 20/20 verificações. Um teste temporário em Node com as primitivas React Native simuladas verificou ações, estados de botão, área mínima, rolagem, áreas seguras e o papel de alerta. `git diff --check` passou. Os hashes SHA-256 das imagens permaneceram idênticos.
- E03.3 implementada e verificada localmente. Os componentes ainda aguardam integração às telas na E03.4 e verificação visual e de acessibilidade em dispositivo na E03.5. As rotas atuais, o SDK 58 e as dependências foram preservados.

## 20. Aprovação da E03.3 e preparação do terceiro commit — 27/11/2026

- O responsável aprovou o relatório da E03.3 e autorizou o terceiro commit com este registro e os cinco arquivos de `src/components/ui` criados na etapa. A revisão confirmou a branch `main`, o commit anterior `b0da94b4546b0a42ee90accc4c8539cf451b3f47` e a identidade Git local preservada.
- A revisão confirmou a tipagem explícita, o uso dos tokens centralizados, o compartilhamento da lógica de apresentação dos botões e estados e os atributos de acessibilidade. `npx.cmd tsc --noEmit`, `npx.cmd expo-doctor` (20/20) e `git diff --check` passaram. `git status --short` listou somente os arquivos autorizados. SDK 58, rotas, dependências e imagens oficiais foram preservados.
- O teste anterior em Node usou primitivas React Native simuladas e foi executado sem gerar arquivo de teste no projeto. A validação visual e de acessibilidade em dispositivos físicos permanece pendente. E03.4 aguarda autorização.

## 21. Navegação e telas iniciais da E03.4 — 27/11/2026

- A tarefa iniciou com o diretório de trabalho limpo e HEAD em `e3afe631a17b615125f30fd38d9e8c60889ea2a2`. Foram consultados os oito documentos e conferidos o tema, os componentes, as rotas, os manifestos e os recursos visuais.
- A [documentação do Lucide](https://lucide.dev/guide/react-native) e os metadados do npm confirmaram a matriz de pares do Lucide React Native 1.81.0. A [referência do Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/svg/) e a configuração local indicaram `react-native-svg` 15.16.0, incluído no Expo Go para iOS e Android. `npx.cmd expo install react-native-svg lucide-react-native@1.81.0 --npm` instalou os dois pacotes com a base Expo 58.1.0, React Native 0.88.1 e React 19.3.0 preservada.
- Após a instalação, `npx.cmd expo-doctor` aprovou 20/20 verificações e a tipagem passou. `npm.cmd audit --json` manteve três registros moderados e zero altos na cadeia Expo → @expo/fingerprint → minimatch, já documentada na E02. O npm retornou código 1 por esses registros preexistentes.
- `src/app` passou a ter Stack raiz, quatro abas em `(tabs)`, Contas, Cartões e Orçamentos em `(complementares)` e a rota `+not-found.tsx`. As telas foram organizadas em `src/screens/home-screen.tsx` e `src/screens/initial-screens.tsx`. A pilha mantém Início como destino inicial e a ação Voltar usa o histórico ou retorna ao Início em acesso direto sem histórico.
- As telas usam tema claro e pt-BR, tokens centralizados e os componentes da E03.3. Início inclui o logotipo oficial e três acessos funcionais. As demais telas apresentam estados vazios e a rota desconhecida oferece retorno ao Início. O dashboard financeiro continua previsto para E09.
- Removidas Home, Explore e as imagens, abas e componentes de demonstração que dependiam dessas telas. O tema foi configurado como claro em `app.json`. A configuração e os recursos do ícone e da splash foram preservados, assim como a animação de abertura em uso. Os dois JPEGs oficiais preservaram seus hashes SHA-256.
- A tipagem final passou após atualizar a configuração da rota inicial para a API do SDK 58 e regenerar os tipos de rota pelo Metro. `git diff --check` passou. O servidor de desenvolvimento gerou bundles iOS e Android com HTTP 200, manifesto SDK 58.0.0 e o recurso do logotipo. Testes HTTP da renderização web confirmaram os sete caminhos, a visibilidade das abas nos quatro destinos principais, a barra oculta nas complementares, os três links do Início e a rota 404.
- E03.4 implementada e verificada localmente. A navegação interativa, os gestos de retorno, a aparência e a acessibilidade em dispositivos físicos serão validados na E03.5 quando autorizada.

## 22. Teste em iPhone e refinamento visual da E03.5 — 27/11/2026

- O responsável pelo projeto realizou os testes manuais e relatou duas gravações em iPhone com Expo Go. A versão anterior aos refinamentos abriu o aplicativo e carregou o logotipo. O usuário percorreu as quatro abas, abriu Contas, Cartões e Orçamentos, confirmou a ocultação da barra nesses destinos e voltou ao Início. Também observou os estados vazios, a rolagem do Início e a indicação da aba selecionada. Nenhum erro visível foi relatado durante essas interações.
- A revisão da versão instalada do Expo Router confirmou a causa dos acessos empilhados. `Link asChild` usa um Slot que combina `style` como objeto, descartando o estilo retornado pela função do Pressable quando ela é passada diretamente ao filho do Slot. O novo `QuickAccessCard` mantém o link e a área de toque no Pressable e aplica o layout e o estado pressionado na View interna. O card tem área mínima de 48 × 48, texto flexível e ícone verde, laranja acessível ou dourado conforme o destino.
- O [Início](src/screens/home-screen.tsx) ganhou uma superfície branca com contorno discreto para o JPEG, alinhada ao nome da marca, e preservou o card verde com uma hierarquia de texto mais simples. A barra mantém Tabs e as quatro rotas, com um realce verde ao redor do ícone selecionado e altura calculada a partir da escala de fonte e da área segura. Nos destinos complementares, Voltar ficou junto do título. Os estados vazios continuam usando os componentes da E03.3.
- A engrenagem flutuante descrita é compatível com o botão Tools do menu de desenvolvimento integrado ao Expo Go. O código do CajuFinance não renderiza esse controle. Nenhuma ferramenta de desenvolvimento foi desativada. [Documentação do Expo](https://docs.expo.dev/debugging/tools/)
- `npx.cmd tsc --noEmit` e `git diff --check` passaram. O Expo Doctor aprovou 20/20 verificações. O teste HTTP local conferiu os três links com layout em linha, a seleção de aba, os sete destinos e a resposta 404. O Metro gerou bundles iOS e Android com HTTP 200. Os hashes das duas imagens oficiais foram preservados.
- Reteste da aparência e das interações após os ajustes em iPhone segue pendente. VoiceOver, escala ampliada de fonte, gestos específicos, deep links em aparelho e Android físico também permanecem sem evidência. As alterações anteriores da E03.4 continuam no diretório de trabalho.

## 23. Correção do cabeçalho da E03.5.1 — 27/11/2026

- No reteste físico da E03.5, o responsável relatou que o logotipo ocupava quase toda a área inicial, com corte horizontal, ocultação do nome e rolagem excessiva. Os cards horizontais e a navegação inferior continuaram funcionando nas interações observadas.
- O Metro confirmou que o JPEG estático mede 1178 × 1280 na escala 1. Na implementação instalada da `Image` no iOS, o estilo inicial herda largura e altura do recurso. O estilo anterior sobrescrevia somente a largura, com 48 unidades, e definia `aspectRatio`. A altura intrínseca continuava disponível no layout porque `aspectRatio` atua sobre uma dimensão indefinida. O contêiner criado na E03.5 tinha preenchimento, sem limite explícito de largura e altura. `contain` dimensionava o conteúdo dentro da caixa e não resolvia a altura da própria caixa. A renderização web usa React Native Web e CSS e não reproduz a medição nativa.
- Em `src/screens/home-screen.tsx`, a superfície branca agora mede 56 × 56 unidades lógicas e a `Image` mede 46 × 46, centralizada com `resizeMode="contain"`. O JPEG inteiro cabe nessa caixa com desenho de cerca de 42,3 × 46. O nome usa o espaço restante da linha e mantém a escala de fonte do sistema. A estrutura rolável, as áreas seguras e a ordem das seções foram mantidas.
- Os hashes confirmaram a preservação dos JPEGs, de `QuickAccessCard`, do layout das abas e das telas de estados vazios. Não houve alterações de dependências nem de configuração nesta correção. O novo teste visual no iPhone é condição para a aprovação da E03.5. O quarto commit e E04 aguardam autorização.
- `npx.cmd tsc --noEmit`, `git diff --check` e `git status --short` foram executados. A tipagem e a verificação de espaços passaram, e o Expo Doctor aprovou 20/20 verificações. A checagem HTTP confirmou as dimensões e a ordem no HTML, e os bundles iOS e Android responderam com HTTP 200 e manifesto SDK 58.0.0. Essas verificações são locais.

## 24. Encerramento da E03 e preparação do quarto commit — 27/11/2026

- E03.1 concluiu o mapa de rotas. E03.2 concluiu os tokens e validou os arquivos visuais. E03.3 concluiu os seis componentes de base. E03.4 entregou a navegação e as telas iniciais. E03.5 encerrou a validação visual e de navegação no escopo observado no iPhone, após a correção E03.5.1.
- O responsável realizou e aprovou o reteste físico no iPhone. Segundo o relato, o logotipo apareceu inteiro e proporcional, o cabeçalho ficou compacto e alinhado, o card verde ficou na posição prevista e os acessos de Contas, Cartões e Orçamentos ficaram em linhas horizontais. Não houve rolagem excessiva causada pelo logotipo nem erros visíveis nas interações observadas. Também foram confirmados o destaque da aba ativa, a navegação, a barra oculta nas telas complementares e os estados vazios.
- A arquitetura consolidada mantém uma árvore em `src/app`, Stack raiz, quatro abas em `(tabs)`, três destinos em `(complementares)` e tratamento de caminho desconhecido. As telas ficam em `src/screens`. O Início usa o JPEG original, o card verde e `QuickAccessCard`; as outras telas usam os componentes de base. A interface é clara e em pt-BR.
- A revisão confirmou que `package.json` e `package-lock.json` receberam Lucide React Native 1.81.0, `react-native-svg` 15.16.0 e as entradas transitivas correspondentes. Expo 58.1.0 e Expo Router 58.0.33 foram preservados, assim como os tokens, os JPEGs oficiais, o ícone e a splash. Foram retirados exemplos e recursos do template sem uso.
- `npx.cmd tsc --noEmit`, `npm.cmd ls --depth=0` e `git diff --check` passaram. O Expo Doctor aprovou 20/20 verificações. `git status --short` mostrou as alterações autorizadas. `npm.cmd audit` e `npm.cmd audit --omit=dev` mantiveram três registros moderados e zero altos na cadeia `expo` → `@expo/fingerprint` → `minimatch`, com código 1 por esses registros. A aceitação temporária para desenvolvimento local permanece conforme E02.
- Pendências transferidas para avaliação e integração em E11: VoiceOver, fonte ampliada, gestos específicos de retorno, deep links em dispositivo físico e execução em Android físico. Reavaliar os três registros moderados antes da entrega ou de qualquer distribuição pública. Esses itens continuam sem aprovação de teste.
- O responsável autorizou o quarto commit com a mensagem `feat: implementa navegação e identidade visual do CajuFinance`. A preparação confirmou a branch `main`, HEAD `e3afe631a17b615125f30fd38d9e8c60889ea2a2`, identidade local preservada e ausência de remoto. E04, domínio, estado e persistência local, aguarda autorização.

## 25. Consolidação da E04.1 e implementação da E04.2 — 27/11/2026

- O responsável aprovou formalmente E04-D01 a E04-D14, encerrando a E04.1. O registro integral das regras está em `DATA_MODELS.md`. `REQUIREMENTS.md`, `ARCHITECTURE.md`, `ROADMAP.md` e `README.md` foram atualizados. Os identificadores DP, DM e CT foram preservados.
- O trabalho começou na branch `main`, sem alterações e sem remoto, no commit `0efac0989d869d5ad51ff6aaf73910b4291e35c4`. A configuração manteve TypeScript estrito, Expo 58.1.0, React Native 0.88.1 e React 19.3.0.
- `src/domain` implementa Account, Card, Transaction, Category, Budget, Goal, GoalMovement, Money, LocalDate, YearMonth, IDs e metadados. Há fábricas com validação local, contratos imutáveis, catálogo fixo pt-BR e erros com código, campo e distinção entre dado inválido e violação de invariante. `Transaction` encapsula dados, oferece `isExpense()` e reconstrói sua representação serializável pela fábrica. Os dados de exemplo estão em `tests/domain`.
- Instalados em desenvolvimento `jest@30.5.2`, `jest-expo@58.0.16` e `@types/jest@30.0.0`. `npm.cmd test` usa `jest --ci --runInBand`, com três suítes de domínio determinísticas. A resolução manteve versões e integridades dos pacotes já presentes no lockfile. O npm emitiu avisos sobre dependências transitivas descontinuadas e sobre o script opcional de instalação de `@parcel/watcher`.
- Resultado final: **3 suítes, 114 testes aprovados e zero reprovados**. TypeScript, `npm.cmd ls --depth=0` e `git diff --check` passaram. O Expo Doctor aprovou **20/20**. A revisão de `git status --short` confirmou alterações apenas em domínio, testes, documentação e configuração de testes.
- Auditoria de produção com `npm.cmd audit --omit=dev`: os mesmos **3 moderados e 0 altos** na cadeia do Expo com `minimatch`. Auditoria completa: **22 moderados e 0 altos**, um aumento de 19 registros ligados à cadeia de desenvolvimento do Jest, principalmente `glob` e `minimatch` e seus dependentes. Ambos os comandos retornaram código 1. A sugestão forçada envolveria voltar de Jest 30 e Expo SDK 58. A E04.2 permanece em revisão, incluindo o acréscimo de risco no ambiente de testes.
- E04.3 fica com existência das referências, janela da data-base até o dia atual, data corrente para novos movimentos de meta, cálculo e atualização de saldos, unicidade de orçamentos, cobertura de reservas e políticas de exclusão. A integração da sequência aguarda E04.4 e E04.5. DP-10 permanece pendente. VoiceOver, fonte ampliada, gestos, deep links, Android físico e a reavaliação de segurança continuam pendentes conforme a seção 24.

## 26. Revisão e refinamento da E04.2 — 27/11/2026

- A revisão somente de leitura da E04.2.1 confirmou 114 testes aprovados, tipagem, Expo Doctor 20/20 e cobertura de 99,23% de instruções, 99,09% de ramificações, 100% de funções e 100% de linhas. Identificou lacunas na validação de tipos de IDs, na aceitação de campos herdados, na verificação da faixa textual antes de converter valores e nas asserções de teste.
- **E04-D15.** O responsável aceitou temporariamente o risco de disponibilidade no desenvolvimento local. A auditoria completa confirmou 22 registros moderados, sendo dois avisos distintos e 20 registros derivados. A auditoria de produção confirmou três registros moderados. Ambas retornaram código 1, com zero registros altos ou críticos. Os avisos permanecem em aberto.
- `minimatch` (GHSA-g3hv-75wg-m249 / CVE-2026-118764) afeta a cadeia `expo@58.1.0` → `@expo/fingerprint@0.22.0` → `minimatch@10.2.6` e cópias nas cadeias de teste. `glob` (GHSA-3g3m-2fjr-6pw4 / CVE-2026-118773) aparece só em desenvolvimento, em `glob@13.0.7` via `jest@30.5.2` → `@jest/core` → `jest-config` e `@jest/reporters`, e em `glob@10.5.0` via Jest e `jest-expo@58.0.16` → `babel-jest` ou `@jest/transform` → `babel-plugin-istanbul` → `test-exclude`, que também alcança `minimatch@9.0.9`. A revisão anterior encontrou zero alterações na simulação do npm e nenhuma remediação sem quebra comprovada. As sugestões do npm incluem rebaixar para Jest 29.7.0 ou Expo 52.0.49.
- Condições de E04-D15 para o desenvolvimento local. Usar apenas padrões glob confiáveis. Evitar árvores de arquivos desconhecidas ou não confiáveis nos testes. Manter os manifestos e o lockfile sob versionamento. Manter sem aprovação scripts de instalação desnecessários, incluindo o script opcional de `@parcel/watcher` enquanto dispensável. Reavaliar os avisos quando houver atualizações compatíveis, antes de configurar CI/CD e antes da entrega acadêmica ou distribuição pública. Avaliar separadamente o pacote distribuído e o ambiente de build.
- **E04-D16.** As agregações da E04.3 usarão `BigInt` internamente para produzir resultados exatos e independentes da ordem. A conversão para `number` ocorrerá após verificar a faixa segura final. Contratos, estado, snapshots e JSON continuam em centavos seguros como `number`. TypeScript 6.0.3 com alvo `esnext` e bibliotecas `dom` e `esnext`, Jest 30.5.2 com o preset existente e Node 26.13.1 passaram no ensaio isolado de `MAX_SAFE_INTEGER + 2 − 2`. O compilador Hermes instalado gerou bytecode de 606 bytes. A execução em iPhone, Android e navegador permanece sem teste. [TypeScript](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-8.html) · [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/) · [React Native 0.88](https://reactnative.dev/blog/2026/10/19/react-native-0.88) · [Hermes](https://github.com/meta/hermes/blob/static_h/doc/Features.md)
- **E04-D17.** A validação de IDs rejeita tipos desconhecidos mesmo com prefixo correspondente e mantém os contratos, prefixos e limites atuais. A leitura de entradas aceita objetos simples e de protótipo nulo e usa somente dados próprios, sem invocar acessores. As fábricas validam campos obrigatórios e origens aninhadas e congelam as saídas. O parser pt-BR compara a magnitude textual dos centavos antes de converter. Os helpers de soma e subtração preservam o comportamento de estouro por operação.
- Mantidos os 114 testes anteriores e adicionados 34 casos. Foram fortalecidos o catálogo exato de categorias, os quatro tipos de conta, os IDs, a validação de entradas, os erros estruturados, as fronteiras monetárias e a reconstrução dos seis contratos via JSON. `Transaction` usa `toData()` e a fábrica na reconstrução. Permanecem demonstrados encapsulamento, composição, abstração e a herança de `DomainError`. DP-10 segue pendente, com evidência limitada de polimorfismo.
- `npm.cmd test` e a execução com cobertura aprovaram três suítes, 148 testes e zero reprovações. Cobertura geral de 100% de instruções, 99,22% de ramificações, 100% de funções e 100% de linhas. A ramificação restante está em `input.ts`. O relatório foi gravado fora do repositório. TypeScript, Expo Doctor (20/20), `npm.cmd ls --depth=0` e `git diff --check` passaram.
- No início, `main` apontava para `0efac0989d869d5ad51ff6aaf73910b4291e35c4`, sem remoto, com nove arquivos rastreados modificados e 16 novos. Ao final, o único caminho novo da E04.2.2 foi `tests/domain/expect-domain-error.ts`. Foram atualizados três arquivos de domínio, três suítes e cinco documentos de contexto. Os manifestos e a configuração de testes permaneceram preservados. O SDK, a interface e os recursos visuais foram preservados.
- E04.2.2 implementada e aguardando revisão do responsável. A E04.3 permanece reservada para operações e invariantes entre registros, incluindo referências, janelas de datas, unicidade de IDs e orçamentos, cobertura de reservas, exclusões e agregações. O estado global, a sequência persistente e a persistência real pertencem às subtarefas seguintes.

## 27. Encerramento da E04.2 e preparação do quinto commit — 27/11/2026

- O responsável aprovou o encerramento da E04.2 e das revisões E04.2.1 e E04.2.2. A E04.1 e essas três subtarefas estão concluídas. As 17 decisões permanecem registradas. A E04 segue em andamento e a E04.3 aguarda autorização.
- A revisão confirmou 26 caminhos autorizados, com nove arquivos modificados e 17 novos, e preservou os hashes dos manifestos da E04.2.2, o Expo SDK 58 e a interface. A preparação começou em `main`, no commit `0efac0989d869d5ad51ff6aaf73910b4291e35c4`, com índice vazio e sem remoto.
- As três suítes passaram com 148 testes aprovados e zero reprovados. A cobertura registrada na E04.2.2 foi de 100% de instruções, funções e linhas e 99,22% de ramificações. TypeScript, Expo Doctor (20/20), listagem de dependências e verificação de espaços passaram.
- As auditorias mantiveram 22 registros moderados no conjunto completo e três em produção, com zero altos ou críticos. A aceitação temporária e as condições de reavaliação permanecem conforme E04-D15.
- Continuam pendentes o DP-10, VoiceOver, fonte ampliada, testes específicos de gestos e deep links em dispositivo, Android físico e execução de `BigInt` nos dispositivos. A E04.3 será a próxima subtarefa após autorização.

## 28. Fundação dos serviços de domínio da E04.3.1 — 27/11/2026

- A base da tarefa estava limpa na branch `main`, no commit `6a8db47fde163c2c397345496a1e3e9cd7ffee16`, com índice vazio e sem remoto. As 17 decisões aprovadas, o Expo SDK 58 e os 148 testes de base foram conferidos.
- Criados `collections.ts`, `money-aggregation.ts` e `references.ts` em `src/domain/services`. O contrato usa seis coleções imutáveis de registros validados, com `TransactionData`, cópia e congelamento dos arrays e rejeição de IDs duplicados. Os resolutores conferem referências e devolvem a conta efetiva sem duplicar lançamentos. A regra de compatibilidade de origem é compartilhada com a fábrica de transações. Os erros novos são `DUPLICATE_ID` e `MISSING_REFERENCE`.
- `sumMoneyExact` valida os centavos individualmente e acumula em `BigInt`. A conversão para `number` ocorre após o teste da faixa do total. Os helpers monetários anteriores foram preservados.
- A suíte `tests/domain/services.test.ts` adicionou 22 casos determinísticos. As quatro suítes passaram com 170 testes aprovados e zero reprovados. A cobertura do domínio foi de 100% de instruções, funções e linhas e 99,28% de ramificações. Os três módulos novos atingiram 100% nas quatro métricas. O relatório foi gravado em pasta temporária. TypeScript, Expo Doctor (20/20), listagem de dependências e verificação de espaços passaram.
- As auditorias mantiveram 22 registros moderados no conjunto completo e três em produção, sem altos ou críticos. Ambas retornaram código 1 pelos avisos conhecidos. As condições de E04-D15 continuam aplicáveis.
- E04.3.1 implementada e aguardando revisão. A divisão em cinco subtarefas está no ROADMAP.md. A E04.3.2 aguarda autorização. Cálculos financeiros completos, operações entre coleções, validação global, sequência persistente, estado e persistência cabem nas etapas seguintes. A execução de `BigInt` em dispositivo físico segue pendente.

## 29. Contas, cartões, transações e saldos da E04.3.2 — 27/11/2026

- O responsável aprovou a E04.3.1. A E04.3.2 iniciou na branch `main`, com HEAD `6a8db47fde163c2c397345496a1e3e9cd7ffee16`, seis arquivos modificados e quatro novos da tarefa anterior, índice vazio e sem remoto. As 17 decisões aprovadas permanecem válidas.
- Os serviços validam propostas de conta contra transações e movimentos anteriores à data-base, verificam a conta vinculada ao cartão e bloqueiam troca de vínculo quando houver compra. A transação passa pela fábrica e pela validação da janela inclusiva entre a data-base da conta efetiva e a data atual informada pelo chamador. Os filtros combinam período, tipo, categoria, conta efetiva e cartão por interseção, mantendo a ordem e a unicidade dos registros de entrada.
- Receitas e despesas são calculadas por conta efetiva. O saldo individual soma o saldo inicial e as receitas e subtrai as despesas. O patrimônio usa diretamente as parcelas de todas as contas, com cada compra registrada uma vez. A soma de cada resultado solicitado preserva precisão intermediária em `BigInt` e só converte para `number` após verificar a faixa final.
- Foram adicionados 28 testes determinísticos. As cinco suítes passaram com 198 testes e zero reprovações. A cobertura do domínio em pasta temporária manteve 100% de instruções, funções e linhas e passou de 99,28% para 99,48% em ramificações. Os três módulos novos atingiram 100% nas quatro métricas. TypeScript, Expo Doctor (20/20), lista de dependências e verificação de espaços passaram.
- As auditorias mantiveram 22 moderados na completa e três em produção, sem altos ou críticos, com código 1 pelos avisos conhecidos da E04-D15. Manifestos, SDK, configuração de testes e interface foram preservados.
- E04.3.2 implementada e aguardando revisão. Os serviços verificam regras parciais e pressupõem coleções de registros validados com IDs únicos. Proteção de reservas, validação global, exclusões e autorização de mutações permanecem pendentes. A E04.3.3 aguarda autorização.

## 30. Orçamentos mensais da E04.3.3 — 27/11/2026

- O responsável aprovou a E04.3.2. O trabalho iniciou em `main` no commit `6a8db47fde163c2c397345496a1e3e9cd7ffee16`, com seis arquivos rastreados modificados e oito novos, índice vazio e sem remoto. As decisões E04-D01 a E04-D17 permanecem válidas.
- `validateBudget` reutiliza a fábrica e verifica a unicidade de categoria e mês entre IDs distintos. `calculateBudgetUsage` seleciona despesas da categoria e do mês civil e agrega cada transação elegível uma vez, incluindo compras por cartão. O cálculo usa `BigInt` para a soma e a escala do percentual. Restante e excesso comparam centavos exatos. O percentual pode superar 100% e o excesso é informativo.
- Foram adicionados 17 testes determinísticos. As seis suítes passaram com 215 testes e zero reprovações. A cobertura gravada em pasta temporária manteve 100% em instruções, funções e linhas. As ramificações passaram de 99,48% para 99,52%. O módulo de orçamentos ficou com 100% nas quatro métricas.
- TypeScript, Expo Doctor (20/20), listagem de dependências e verificação de espaços passaram. A auditoria completa manteve 22 registros moderados e a de produção, três. Ambas retornaram código 1 pelos registros conhecidos, sem altos ou críticos. Os manifestos, a configuração dos testes, o SDK e a interface foram preservados.
- E04.3.3 implementada e aguardando revisão. O cálculo pressupõe transações validadas e IDs únicos. Indicadores são derivados e a futura interface decide a apresentação visual. E04.3.4 aguarda autorização.

## 31. Metas e reservas da E04.3.4 — 27/11/2026

- O responsável aprovou a E04.3.3. A base era `main` em `6a8db47fde163c2c397345496a1e3e9cd7ffee16`, com seis arquivos modificados, dez novos, índice vazio e sem remoto. As decisões E04-D01 a E04-D17 permanecem vigentes.
- O serviço de metas reutiliza as fábricas e verifica data civil atual fornecida, data-base, referências e proteção dos movimentos existentes por ID. Uma contribuição é limitada ao saldo disponível. Uma retirada é limitada à reserva do par conta–meta e deve preservar a cobertura resultante. Correções usam movimentos compensatórios. Prazo é informativo.
- O saldo líquido de cada par é a soma de contribuições menos retiradas e deve ser não negativo. O serviço agrega reservas por conta, calcula o disponível e expõe validação de cobertura para a E04.3.5. O acumulado da meta soma as suas reservas. Restante, percentual e conclusão são derivados; retirada ou alteração do objetivo pode reabrir a meta. Movimentos preservam saldo total, patrimônio, receitas, despesas e orçamentos.
- Cálculos e comparações usam centavos em `BigInt` internamente. Cada saída monetária é validada antes de voltar para `number`. A escala do percentual é compartilhada com orçamentos. Contratos serializáveis continuam usando `number` e os indicadores são calculados sob demanda.
- Oito casos novos levaram a 223 testes aprovados em sete suítes, com zero reprovações. A cobertura temporária manteve 100% em instruções, funções e linhas e subiu de 99,52% para 99,58% em ramificações. O serviço de metas teve 100% nas quatro métricas. TypeScript, Expo Doctor (20/20), listagem de dependências e verificação de espaços passaram.
- As auditorias mantiveram 22 moderados na completa e três na de produção, com zero altos ou críticos e código 1 pelos avisos conhecidos da E04-D15. Manifestos, dependências, SDK, configuração dos testes e interface foram preservados.
- E04.3.4 implementada e aguardando revisão. A validação global e as operações entre coleções permanecem para etapas futuras. A E04.3.5 aguarda autorização.

## 32. Validação global e revisão da E04.3.5 — 27/11/2026

- O responsável aprovou a E04.3.4. A E04.3.5 começou em `main` no commit `6a8db47fde163c2c397345496a1e3e9cd7ffee16`, com seis arquivos rastreados modificados, doze novos, índice vazio, sem remoto e 223 testes. E04-D01 a E04-D17 continuam vigentes.
- A validação global reconstrói coleções e verifica IDs, referências, categorias, valores, datas, orçamentos únicos e reservas. Movimentos históricos usam a janela entre a data-base e a data de referência. Propostas de novos movimentos exigem a data corrente fornecida. Em lote, os novos movimentos seguem a sequência numérica dos IDs. O histórico existente é imutável.
- As transições verificam efeitos sobre o estado resultante. Despesas, alterações de transações ou contas e exclusões de receitas são rejeitadas quando descobrem reservas ativas. Exclusões de contas, cartões e metas com dependências são bloqueadas. Exclusões permitidas removem somente o registro indicado. Excluir um orçamento preserva as despesas.
- A revisão confirmou os oito casos da E04.3.4, abrangendo progresso, reabertura, prazo, múltiplas contas e metas, limites de contribuição e retirada, datas, referências, imutabilidade, saldos negativos sem reserva, cobertura, precisão e independência dos demais indicadores. Os cálculos usam `BigInt` até a verificação da saída solicitada. A validação de cobertura compara centavos exatos sem converter subtotais. A validação de estado não reexecuta o histórico financeiro de cada dia.
- Foram adicionados 22 casos determinísticos. Oito suítes passaram com 245 testes e zero reprovações. A cobertura em pasta temporária manteve 100% em instruções, funções e linhas, com ramificações de 99,58% para 99,64%. Os dois módulos novos atingiram 100% nas quatro métricas. TypeScript, Expo Doctor (20/20), listagem de dependências e verificação de espaços passaram.
- Auditorias repetiram 22 moderados na completa e três em produção, sem altos ou críticos. O código 1 corresponde aos avisos conhecidos de E04-D15. Manifestos, dependências, SDK, configuração de testes e interface foram preservados.
- E04.3.5 implementada e aguardando revisão. Estado global, controle persistente da sequência, codec, armazenamento, confirmações visuais e execução de `BigInt` em dispositivos ficam pendentes. O encerramento da E04.3, o sexto commit e a E04.4 aguardam autorização.

## 33. Encerramento da E04.3 e preparação do sexto commit — 27/11/2026

- O responsável aprovou a E04.3.5 e o encerramento da E04.3. As cinco subtarefas estão concluídas, com as decisões E04-D01 a E04-D17 preservadas. A E04.4 é a próxima etapa e aguarda autorização.
- A revisão começou em `main` no commit `6a8db47fde163c2c397345496a1e3e9cd7ffee16`, com índice vazio, sem remoto, seis arquivos rastreados modificados e quinze novos. Os 21 caminhos correspondem à documentação, aos serviços de domínio e aos testes da E04.3. Os manifestos, as dependências, o Expo SDK 58, a configuração de testes, a interface e a identidade Git local foram preservados.
- As oito suítes passaram com 245 testes e zero reprovações. TypeScript, Expo Doctor (20/20), listagem de dependências e verificação de espaços passaram. A cobertura registrada na E04.3.5 foi de 100% em instruções, funções e linhas e 99,64% em ramificações.
- A auditoria completa manteve 22 registros moderados e a de produção, três. Ambas retornaram código 1 pelos avisos conhecidos, sem altos ou críticos. A reavaliação segue a E04-D15.
- A validação cobre o estado resultante, sem reconstituir o histórico financeiro por dia. Permanecem pendentes estado global, sequência persistente, codec, armazenamento, confirmações visuais, DP-10, execução de `BigInt` em dispositivos e os testes físicos e de acessibilidade já registrados.

## 34. Contrato de estado e reducer da E04.4.2 — 27/11/2026

- A execução começou com a árvore limpa em `main`, no commit `3c4a8df`, com seis commits e sem remoto. A linha de base confirmou oito suítes, 245 testes aprovados e tipagem aprovada.
- O contrato em memória combina `FinancialCollections` e `lastSequence`. O reducer publica os dois juntos a partir de uma transição preparada sobre o estado atual, preserva a referência em transições rejeitadas ou sem alterações e impede regressão da sequência.
- A configuração do Jest agora inclui `tests/state/`. A validação final aprovou nove suítes, 256 testes e a tipagem. Ações financeiras seguem na E04.4.3, e o armazenamento segue na E04.5.

## 35. Ações financeiras e sequência global da E04.4.3 — 27/11/2026

- A linha de base em `main`, no commit `3c4a8df`, confirmou as alterações locais da E04.4.2, nove suítes, 256 testes aprovados e tipagem aprovada.
- A preparação pura cobre criação, edição e exclusão de contas, cartões, transações, orçamentos e metas, além de contribuições e retiradas. Usa data civil e timestamp UTC explícitos, valida propostas no domínio e devolve a transição preparada ou o `DomainError` original.
- O alocador do domínio usa o contador do estado de referência. As coleções validadas e a sequência são publicadas juntas pelo reducer existente. O caminho de preparação congela a transição e usa os registros reconstruídos pelo domínio. O despacho interno e a confirmação sob comandos consecutivos ficam para a E04.4.5.
- As dez suítes aprovaram 269 testes, incluindo 13 novos. A tipagem passou. A etapa aguarda revisão e aprovação.

## 36. Seletores e consistência dos indicadores da E04.4.4 — 27/11/2026

- A linha de base em `main`, no commit `3c4a8df`, confirmou as alterações locais da E04.4.2 e E04.4.3, dez suítes, 269 testes aprovados e tipagem aprovada.
- Os seletores consultam as seis coleções e o catálogo fixo. Reutilizam o domínio para vínculos, filtros, indicadores por conta, metas, orçamentos e patrimônio. Os totais de receitas e despesas combinam o filtro existente com a soma exata. Reservas e saldo disponível seguem os contratos por conta e por par conta–meta, conforme aplicável.
- A validação aprovou onze suítes, 276 testes e a tipagem. Os novos testes cobrem consultas, transições, precisão monetária, imutabilidade e propagação de erros, incluindo `MONEY_OVERFLOW`.
- Permanecem pendentes da E04.4.3 o tratamento de discriminante desconhecido, as asserções adicionais de campos na criação, os testes de timestamps inválidos e de duas criações do mesmo tipo sobre a mesma base. O encapsulamento do despacho e a coordenação de comandos no React seguem para a E04.4.5.

## 37. Revisão intermediária de robustez da E04.4 — 27/11/2026

- A linha de base confirmou `main` em `3c4a8df`, onze suítes, 276 testes aprovados e tipagem aprovada.
- Os testes reproduziram a edição preparada com tipo de comando desconhecido e a exceção na exclusão com entidade desconhecida. A preparação agora trata a edição explicitamente e rejeita esses discriminantes com `INVALID_DATA`, sem produzir transição.
- As asserções passaram a cobrir todos os campos de criação, rejeições temporais, duas criações do mesmo tipo sobre a mesma base, filtros e estouro de totais, leitura após erro, congelamento de coleções e indicadores e separação de movimentos por meta.
- A validação final aprovou onze suítes, 283 testes e a tipagem. A implementação dos seletores, o domínio, o estado e o reducer foram preservados. A integração do provedor e a confirmação da publicação seguem para a E04.4.5.

## 38. Complementação da revisão de robustez da E04.4 — 27/11/2026

- As verificações estáticas cobrem as seis coleções, os IDs aceitos, os retornos opcionais e as coleções somente leitura. O arquivo aparece na lista do TypeScript e fica fora da descoberta do Jest.
- Seis casos de filtragem demonstram quais registros entram quando cada critério é omitido na chamada. Um caso adicional verifica interseção, recorte vazio, conta efetiva, contabilização única da compra, precedência do tipo e consistência com os totais.
- A validação passou com onze suítes, 290 testes, tipagem e verificação de espaços aprovadas. As implementações financeiras e os manifestos foram preservados. A E04.4.5 permanece suspensa até aprovação explícita.

## 39. Infraestrutura de testes React da E04.4.5 — 27/11/2026

- A linha de base confirmou onze suítes, 290 testes, tipagem e verificação de espaços aprovadas. Foram fixados em desenvolvimento `@testing-library/react-native@14.1.0` e `test-renderer@1.3.0`. O npm reutilizou a resolução do renderer e preservou todas as versões já registradas no lockfile.
- O Jest passou a descobrir `tests/state/**/*.test.tsx` com o preset existente. A suíte TSX valida renderização, matchers, atualização por hook, dois consumidores do mesmo contexto e desmontagem. A sonda sob Strict Mode registrou setup, cleanup e novo setup na montagem, seguido do cleanup final e de zero inscrições ativas na desmontagem.
- A suíte isolada aprovou quatro testes. A suíte completa aprovou doze suítes e 294 testes. Tipagem, verificação de espaços, árvore de dependências e Expo Doctor (20/20 com acesso à rede) passaram. O arquivo de verificações estáticas continua incluído pelo TypeScript e fora da descoberta do Jest.
- A instalação reportou 22 ocorrências moderadas de auditoria e aviso de script não autorizado para `@parcel/watcher@2.6.0`. Os testes exercitam o renderer em memória. A implementação do provedor e a validação de navegação no dispositivo continuam pendentes.

## 40. Provedor financeiro e navegação da E04.4.5 — 27/11/2026

- A linha de base confirmou `main` em `3c4a8df`, índice vazio, lockfile da infraestrutura presente como alteração local, doze suítes e 294 testes aprovados. Os manifestos, o domínio, o estado, o reducer, as ações, os seletores e os testes anteriores foram preservados.
- `useFinancialState` fornece o estado somente leitura, e `useFinancialCommands` fornece a execução tipada em contexto separado. O `useReducer` publica registros e sequência juntos. A fila FIFO prepara um comando por vez sobre a referência do último commit React. Um recibo interno confirma em efeito de layout a aplicação ou falha, inclusive quando a referência financeira permanece igual.
- A execução resolve com `applied`, `rejected` ou `failed`. Erros de domínio são preservados, e falhas inesperadas ou transições recusadas permitem avançar a fila. O ciclo extra de Strict Mode preserva pedidos. A desmontagem definitiva encerra a tentativa em curso e os pedidos enfileirados.
- A data civil local e o instante UTC são derivados da mesma leitura do relógio no início do processamento. Uma instância do provedor envolve a pilha raiz. A navegação simulada confirmou que uma conta criada na rota inicial fica disponível na rota complementar.
- A auditoria npm reportou 22 ocorrências moderadas no total e 20 com `--omit=dev`, sem altas ou críticas. A auditoria anterior à instalação já registrava 22 no total e três com `--omit=dev`. O lockfile preservou as versões preexistentes, e a árvore atual liga o Jest ao peer opcional da RNTL no Expo Router. O módulo instalado do `@parcel/watcher` carregou normalmente sem executar seu script de compilação sob demanda.
- A suíte isolada aprovou 11 testes. A suíte completa aprovou 13 suítes e 305 testes. Tipagem, verificação de espaços e Expo Doctor (20/20) passaram. A exportação iOS gerou bytecode Hermes em diretório temporário. A execução no dispositivo, a persistência e as próximas etapas da E04.4 continuam pendentes.

## 41. Revisão final de robustez do provedor financeiro — 27/11/2026

- Um teste reproduziu a publicação de nome e saldo alterados pelo chamador depois da solicitação. O provedor agora captura os registros de dados próprios e as origens aninhadas ao receber o comando. Somente as cópias são congeladas. Acessores são rejeitados sem invocação. Falhas de captura concluem o pedido antes da fila e preservam a sequência.
- O relógio continua sendo lido no processamento, e a validação financeira continua usando a última base confirmada. Os testes exercitaram criação, edição, exclusão, origem de transação e movimento de meta, além de exceção do relógio e data inválida seguidas por uma criação válida.
- Uma suspensão controlada mostrou que o cleanup de layout podia encerrar pedidos que ainda seriam publicados. O ciclo de vida da instância passou a usar efeito passivo. O efeito de layout continua confirmando os commits. Na suspensão testada, nenhum resultado foi comunicado e o próximo pedido aguardou até a liberação e o commit. A conclusão de um pedido despachado depende do commit ou do encerramento da instância, sem timeout.
- Em Strict Mode, a repetição dos efeitos preservou o pedido original e também permitiu duas solicitações intencionais, uma por setup, em ordem e com IDs distintos. O provedor não torna efeitos dos consumidores idempotentes. Testes com falhas determinísticas de publicação preservaram a base nas reexecuções. Chamadas durante a limpeza foram encerradas, e referências antigas não alteraram uma nova instância.
- Linha de base de 13 suítes e 305 testes. Validação final de 13 suítes e 312 testes, incluindo 18 na suíte do provedor. Tipagem, verificação de espaços e Expo Doctor 20/20 aprovados. Execução em dispositivo e aprovação definitiva da E04.4.5 permanecem pendentes.

## 42. Verificação integrada do estado financeiro global da E04.4.6 — 27/11/2026

- A equipe aprovou a E04.4.5. A linha de base da E04.4.6 confirmou `main` em `3c4a8df`, seis commits, índice vazio, 13 suítes, 312 testes, tipagem e verificação de espaços aprovadas. A revisão confirmou a separação entre domínio, estado, reducer, ações, seletores, provedor e layout.
- A suíte `tests/state/financial-flow.test.tsx` integra conta, cartão, receitas, despesas, orçamento e meta pelos hooks públicos. Verifica os indicadores antes e depois da contribuição, retirada, edição e exclusão, além de referências e sequência diante de rejeições. Essa evidência cobre a base em memória de RF-02 a RF-08 e de CT-02 a CT-06 e CT-09. A validação visual e os formulários seguem nas respectivas etapas.
- A validação final passou com 14 suítes, 313 testes, tipagem, verificação de espaços e Expo Doctor 20/20. O Metro exportou bundles iOS e Android com bytecode Hermes após a revisão de robustez, em diretório temporário. Navegação real, splash e execução financeira no dispositivo permanecem pendentes. CT-10 e a restauração da sequência pertencem à E04.5.
- O teste integrado e este registro são as alterações incrementais da E04.4.6. O domínio, as telas, os manifestos e os demais testes foram preservados. O sétimo commit aguarda autorização.

## 43. Aprovação final da E04.4 — 27/11/2026

- A equipe aprovou integralmente a E04.4. O sétimo commit local, `58dcf4c`, consolidou o estado financeiro global e a integração com React.
- Após a consolidação, o responsável pelo projeto confirmou a validação manual no Expo Go, com 12 de 12 itens do checklist aprovados e sem erros observados. Os fluxos financeiros foram verificados em memória. A execução dessas operações no dispositivo depende da integração das telas ao estado.
- O fechamento mantém as evidências de 14 suítes e 313 testes aprovados, tipagem aprovada, Expo Doctor 20/20 e exportações Android e iOS com Hermes. Uma publicação React suspensa sem retomada mantém o pedido em espera até o commit ou o encerramento da instância.
- Permanecem em acompanhamento as 22 ocorrências moderadas da auditoria completa e as 20 no recorte `--omit=dev`, conforme o registro anterior. A próxima etapa é a E04.5, de persistência local, e seu início aguarda autorização explícita.

## 44. Infraestrutura de armazenamento e codec da E04.5.2 e E04.5.3 — 27/11/2026

- A linha de base em `main`, no commit `a74d56b`, passou com 14 suítes, 313 testes e tipagem aprovada. Foi instalado AsyncStorage `2.2.0` como dependência de produção, com `merge-options@3.0.4` e `is-plain-obj@2.1.0` como transitivas. As versões anteriores foram preservadas.
- O adaptador lê e grava conteúdo bruto na chave `@cajufinance/financial-state` e preserva a causa das falhas de acesso. Usa `multiGet` com uma chave para distinguir string vazia de ausência, pois o `getItem` nativo da versão 2.2.0 converte ambas em `null`.
- O codec serializa o snapshot v1 e reconstrói as seis coleções com `validateFinancialState` e a data civil explícita. Campos desconhecidos são ignorados. A validação do contador rejeita sufixos repetidos entre coleções e aceita lacunas legítimas, sem recalcular ou renumerar IDs. Falhas de formato, versão e sequência têm códigos próprios, e erros do domínio se propagam.
- A validação passou com 16 suítes, 354 testes, tipagem, verificação de espaços e Expo Doctor 20/20. A auditoria permaneceu em 22 ocorrências moderadas no total e 20 com `--omit=dev`, sem altas ou críticas. O script de instalação de `@parcel/watcher` continua sem autorização.
- O provedor, as telas e o domínio permanecem preservados. Os testes do adaptador usam o mock oficial e um armazenamento injetado. Restauração no provedor, gravação automática e validação nativa no dispositivo seguem pendentes.

## 45. Restauração e hidratação da E04.5.4 — 27/11/2026

- A linha de base em `main`, no commit `a74d56b`, passou com 16 suítes, 354 testes e tipagem aprovada. O provedor usa o adaptador AsyncStorage por padrão e aceita armazenamento e relógio injetáveis.
- `useFinancialRestoration` expõe disponibilidade, classificação de falha e tentativa de releitura. A hidratação publica as coleções e a sequência juntas. A fila financeira só aceita comandos após a confirmação do commit. Solicitações anteriores retornam indisponibilidade e não são reaplicadas.
- As falhas mantêm os dados armazenados intactos. O token da tentativa evita leituras duplicadas da mesma instância, e resultados tardios de uma instância desmontada são descartados. A releitura só começa após falha confirmada. A data civil é obtida após a leitura para validar conteúdo existente.
- A suíte de restauração aprovou 14 testes. A suíte completa passou com 17 suítes e 368 testes, e a tipagem passou. Os testes verificam leituras, erros, releitura, retomada da sequência, Strict Mode, remontagem, Suspense e ausência de escritas. O layout, o domínio, o codec e o adaptador foram preservados. A gravação automática e a validação em dispositivo permanecem pendentes.

## 46. Gravação serializada e recuperação da E04.5.5 — 27/11/2026

- A linha de base confirmou `main` em `a74d56b`, 17 suítes, 368 testes e tipagem aprovada. A gravação é acionada somente pelo recibo de uma operação financeira aplicada e confirmada no commit React. `applied` continua representando a publicação em memória.
- O coordenador mantém uma escrita em curso e o último snapshot confirmado. As revisões de persistência são independentes da sequência de IDs. `useFinancialPersistence` comunica indisponibilidade, sincronização, espera ou falha e fornece uma nova tentativa restrita.
- Uma falha de escrita pausa as tentativas automáticas e preserva a base financeira vigente e a última revisão persistida. A recuperação grava o snapshot pendente mais recente. A remontagem espera escritas anteriores ou recupera a base pendente mantida no processo após falha. Adaptadores injetados para o mesmo backend devem compartilhar identidade explícita quando forem objetos distintos.
- As suítes do coordenador, da persistência, da restauração e do provedor passaram com 43 testes. A suíte completa passou com 19 suítes e 379 testes, incluindo os 368 anteriores. Tipagem e Expo Doctor 20/20 passaram. Os testes de restauração mantêm a verificação de ausência de escrita antes de comandos e passam a esperar uma gravação após uma alteração confirmada.
- O domínio, o reducer financeiro, o estado, as ações, os seletores, o codec, o adaptador, o layout e os manifestos permanecem preservados. A coordenação é local ao processo. A durabilidade nativa e o comportamento após encerramento abrupto continuam sem validação no dispositivo.

## 47. Correção e verificação integrada da E04.5.6 — 27/11/2026

- A linha de base em `main`, no oitavo commit `a74d56b`, passou com 19 suítes e 379 testes. O diagnóstico reproduziu uma falha de serialização que deixava a última revisão confirmada em memória, mas bloqueava sua recuperação na remontagem ao tentar serializá-la novamente.
- A leitura coordenada agora distingue chave ausente, snapshot textual no armazenamento e estado confirmado retido em memória. A recuperação em memória compartilha com o codec a validação financeira e da sequência global, usando a data civil atual. A publicação validada continua condicionada ao commit React. A fila preserva as revisões confirmada e persistida, mantém `WRITE_FAILED` visível para uma base recuperada válida e só repete a gravação após solicitação explícita.
- Três novos testes de regressão cobrem a fila, a remontagem com serializador ainda falhando, a escrita da última revisão após recuperação e a revalidação civil que impede publicar dados incompatíveis. O cenário integrado, ampliado sobre o teste existente, verifica o armazenamento vazio, as seis coleções, criação, edição, exclusão permitida e bloqueada, contribuição e retirada, gravação e restauração, continuidade de IDs e recálculo dos indicadores.
- Passaram três testes isolados da correção, 46 testes nas quatro suítes de coordenação, provedor, restauração e persistência, e 382 testes em 19 suítes no conjunto completo. TypeScript, verificação de espaços, árvore de dependências e Expo Doctor 20/20 passaram. Nenhuma dependência foi instalada nesta subetapa.
- CT-10 tem evidência automatizada em armazenamento injetado e adaptador simulado. RNF-06 tem evidência automatizada para falhas e dados inválidos. RNF-07 tem evidência por inspeção do armazenamento local e da ausência de logs de snapshots. AsyncStorage não oferece criptografia por padrão. Para RNF-08, as exportações em diretório temporário geraram bytecode Hermes para Android (6.611.435 bytes) e iOS (6.362.890 bytes). RNF-09 tem rastreabilidade neste registro. CT-08 ficou coberto parcialmente pela base vazia e pelos cálculos em testes, com a experiência das telas fora desta verificação.
- Mantêm-se os registros de 22 ocorrências moderadas na auditoria completa e 20 com `--omit=dev`, sem altas ou críticas na última auditoria. O script de instalação de `@parcel/watcher` segue sem autorização.
- A retenção em memória dura somente no processo. A gravação e a restauração de registros em dispositivo deverão ser verificadas na E05, quando existirem cadastros funcionais. Essa verificação integra a E04.5.6, subetapa da persistência. A E04.6 do roadmap geral permanece separada.
- O responsável aprovou tecnicamente a E04.5.6, incluindo a correção da recuperação após falha de serialização. Foram preservados os 379 testes anteriores e acrescentados três testes de regressão, para um total de 382 em 19 suítes.
- O responsável confirmou 14 de 14 itens da validação manual da E04.5 no Expo Go, sem erros relevantes relatados, e autorizou expressamente o nono commit. A validação manual desta etapa não incluiu a durabilidade de registros financeiros.

## 48. Auditoria integrada da E04.6 e evidências para a E04.7 — 27/11/2026

- A E04.5 foi consolidada em `79576b5` com 14 arquivos. A validação pré-commit confirmou 19 suítes e 382 testes, TypeScript e verificação de espaços no diff e no índice. A árvore ficou limpa após o commit.
- O domínio não depende de React, navegação ou AsyncStorage. As ações recorrem ao domínio para preparar transições. O reducer verifica a base e a sequência e publica o estado proposto sem efeitos externos. Os seletores leem coleções imutáveis e delegam cálculos aos serviços. O codec reutiliza a validação financeira e o coordenador possui a política de escrita. O provedor expõe comandos e leitura por hooks, com o dispatch interno. O layout raiz envolve a pilha com um provedor único, e telas, componentes e tema não acessam o armazenamento. O módulo `financial-state.ts` é compartilhado pelo codec e pelo provedor e depende apenas do domínio, sem fechar um ciclo entre módulos.
- O cenário em `financial-persistence.test.tsx` cobre duas contas, cartão vinculado, receita, despesa direta e por cartão, orçamento, meta, contribuição, retirada, edição, exclusão permitida e bloqueio de exclusão com dependências. Após gravar e remontar, confere as seis coleções, os indicadores recalculados e a próxima alocação. Os testes de restauração, codec e fila já cobrem conteúdo inválido, falhas de leitura, escrita e serialização, exclusividade, revisões pendentes e recuperação. A revisão desse escopo não exigiu duplicar testes.
- A matriz em `DATA_MODELS.md` define os cenários DM. As suítes de domínio e de estado fornecem evidência para DM-01 a DM-12 na camada de regras e integração. A indicação textual de excesso (DM-05), a apresentação sem registros (DM-07) e a comparação nas telas de dashboard e relatórios (DM-09) têm verificação visual pendente.
- Em `REQUIREMENTS.md`, CT-01 tem evidência de navegação e inicialização no Expo Go relatada na E04.5. CT-02 a CT-09 têm evidência parcial de domínio e estado, conforme o critério, com cadastros, mensagens, indicadores e filtros ainda por verificar nas telas correspondentes. CT-10 tem evidência automatizada de gravação, restauração e falhas. A durabilidade de registros no dispositivo segue para a E05.
- A solicitação chegou truncada na seção 7, após “Reje”. Este registro consolida as evidências já verificadas. Os critérios adicionais e o encerramento formal das duas etapas aguardam o texto restante.

### Retomada e encerramento técnico — 28/11/2026

O histórico local confirmou a continuação autorizada. O checkpoint correspondia a `main` em `79576b5d14f475f9bea19c3353c8bb8ce6065675`, com nove commits, índice vazio, sem remotos e somente este arquivo modificado.

- **Integração.** `financial-persistence.test.tsx` confirma a rejeição de exclusão com dependências, a gravação da edição e da exclusão permitida e a igualdade das seis coleções, incluindo vínculos, histórico, metadados e sequência, após remontar. A criação seguinte recebe `account:11`. O cenário confere saldo e patrimônio de 1080 centavos, receitas de 300, despesas de 220, consumo de 100, reserva de 60 e saldo disponível de 1020.
- **Regras complementares.** `financial-flow.test.tsx`, `financial-actions.test.ts`, `financial-reducer.test.ts` e os testes de domínio cobrem operações inválidas, ausência de consumo de ID em rejeições, sequência estável em edição e exclusão, imutabilidade, propostas obsoletas, excesso de orçamento e preservação do patrimônio em movimentos de meta. As suítes de domínio, seletores e snapshot cobrem centavos exatos, `MONEY_OVERFLOW`, datas, períodos, referências e sequência global.
- **Recuperação e concorrência.** As suítes de provedor, restauração, persistência, fila, snapshot e armazenamento cobrem leitura, escrita e serialização com falha, conteúdo inválido, versão incompatível, recuperação em memória, Strict Mode, Suspense, remontagem, exclusividade e isolamento entre armazenamentos. O adaptador nativo é exercitado por mock.
- **Verificação atual.** `npm.cmd test -- --coverage` aprovou 19 suítes e 382 testes. O relatório dos módulos carregados pelo Jest registrou 98,67% de instruções, 96,88% de ramificações, 100% de funções e 99,54% de linhas. `node_modules/.bin/tsc.cmd --noEmit` passou. Código de produção, testes e dependências foram preservados.
- **Evidência reaproveitada.** Expo Doctor 20/20, exportações Android e iOS com Hermes e validação manual no Expo Go de 14/14, conforme checkpoint da E04.5. A durabilidade nativa de registros deverá ser validada na E05, criando registros nos formulários, fechando completamente o aplicativo e conferindo os registros e vínculos ao reabrir.

### Matriz de evidências DM

Os nomes abreviados correspondem às suítes em `tests/domain` e `tests/state`. Cobertura de regra com valores equivalentes foi aceita como evidência da camada financeira.

| Critério | Evidência verificada | Pendência |
| --- | --- | --- |
| DM-01 | `money` testa soma exata de 10 e 20 centavos. | — |
| DM-02 | `entities`, `financial-actions` e `financial-provider` verificam valores inválidos, rejeição e preservação da base. | — |
| DM-03 | `values`, `entities`, `services` e `financial-actions` verificam datas e referências inválidas. | — |
| DM-04 | `budgets` e `financial-selectors` verificam consumo e percentual por categoria e mês. | — |
| DM-05 | `budgets` verifica excesso numérico e limite em centavos. | Indicação textual na E07. |
| DM-06 | `goals` e `financial-flow` verificam progresso parcial e efeito dos movimentos. | — |
| DM-07 | `financial-reducer` e `financial-selectors` verificam coleções vazias e totais zero. | Estados vazios dos módulos e gráficos em E09–E11. |
| DM-08 | `account-finances` e `financial-persistence` verificam débito na conta vinculada e contagem única. | — |
| DM-09 | `financial-selectors` verifica totais sobre o mesmo recorte, com filtros. | Comparação do dashboard com os relatórios em E09–E11. |
| DM-10 | `budgets` e `financial-selectors` verificam a exclusão de outros meses e as fronteiras do mês civil. | — |
| DM-11 | `entities`, `budgets` e `state` verificam categorias incompatíveis e invariantes da proposta. | — |
| DM-12 | `services`, `state` e `financial-persistence` verificam referências e bloqueios de exclusão. | — |

### Matriz de evidências CT

| Critério | Evidência verificada | Pendência |
| --- | --- | --- |
| CT-01 | Navegação inicial confirmada no Expo Go. `financial-provider` testa estado compartilhado em rotas simuladas. | Navegação integral na E11. |
| CT-02 | `financial-persistence` e `financial-actions` verificam criação, consulta e vínculo entre conta e cartão. | Cadastro e exibição na E05. |
| CT-03 | `entities`, `financial-actions` e `financial-provider` verificam rejeições estruturadas. | Mensagens nos formulários dos módulos. |
| CT-04 | `financial-flow` e `financial-persistence` verificam lançamentos e indicadores pela API do provedor. | Fluxo nas telas em E06 e E09. |
| CT-05 | `budgets` e `financial-selectors` verificam consumo mensal e contagem única. | Exibição e atualização na E07. |
| CT-06 | `goals` e `financial-flow` verificam contribuições, retiradas e progresso. | Fluxo nas telas na E08. |
| CT-07 | `financial-selectors` verifica consultas filtradas e totais. | Comparação dos totais e agrupamentos exibidos em E09–E11. |
| CT-08 | `financial-reducer` e `financial-selectors` verificam base vazia e totais zero. | Estados vazios das telas com dados financeiros. |
| CT-09 | `financial-actions`, `financial-selectors` e `financial-persistence` verificam edição, exclusão, integridade, filtros e recálculo. | Operações e filtros nas telas pertinentes. |
| CT-10 | `financial-persistence`, `financial-restoration`, `financial-save-queue`, `financial-storage` e `financial-snapshot` verificam gravação, restauração e falhas no ambiente de teste. | Encerramento e reabertura com dados reais de teste no dispositivo na E05. |

Em 28/11/2026, o responsável aprovou tecnicamente a E04.6 e a E04.7 e autorizou o décimo commit documental. A E04.6 foi concluída com os testes incrementais existentes. A E04.7 foi concluída com a auditoria, o registro dos contratos públicos e esta matriz. A validação nativa da durabilidade dos registros financeiros permanece prevista para a E05. Após o commit, está autorizado o diagnóstico e o planejamento da E05. A implementação aguarda autorização.

## 49. E05 — Contas e cartões — 28/11/2026

- Checkpoint inicial em `main`, no commit `443d2b65f574c74e09604136f8f609ed9384f065`, com dez commits locais e árvore limpa.
- As listagens, formulários de cadastro e edição e ações de exclusão usam os hooks e seletores existentes. Contas exibem saldo derivado em BRL. Cartões exibem a conta vinculada e oferecem acesso ao cadastro de conta quando necessário. Os campos usam os tokens existentes e a data civil é digitada em DD/MM/AAAA. A exclusão exige confirmação e respeita bloqueios do domínio.
- Os formulários mantêm os dados após rejeição e bloqueiam uma nova submissão enquanto aguardam o comando ou o retorno à listagem. As telas exibem restauração, gravação pendente, confirmação e falha, com nova tentativa pelo coordenador existente.
- Oito testes de interface passaram isoladamente. Na suíte completa, passaram 20 suítes e 390 testes. TypeScript, `git diff --check` e `npm.cmd ls --depth=0` passaram. O Expo Doctor aprovou 20/20 verificações e a exportação gerou bytecode Hermes para Android e iOS em diretório temporário. A alteração em `package.json` inclui somente o caminho dos testes de interface na configuração do Jest.

| Critério | Evidência na E05 |
| --- | --- |
| RF-02, RF-03, RN-01 e CT-02 | Cadastro e listagem de conta e cartão vinculados verificados em testes de interface com o provedor real e armazenamento controlado. |
| RF-10 e CT-03 | Valor e data inválidos, vínculo obrigatório, mensagens de campo e preservação do rascunho verificados. |
| CT-09 | Edição, atualização de listagem, cancelamento e confirmação da exclusão e bloqueio por dependência verificados. Filtros de contas e cartões estão fora da E05 por decisão do responsável. |
| CT-10 | Falhas de leitura e gravação e novas tentativas verificadas em ambiente controlado. Durabilidade em dispositivo pendente. |

### Checklist manual pendente no Expo Go

1. Cadastrar uma conta fictícia com saldo inicial e data-base. Cadastrar um cartão fictício vinculado. Conferir nome, saldo, vínculo e a mensagem de gravação confirmada.
2. Encerrar completamente o Expo Go e reabrir o projeto. Conferir os mesmos valores e o vínculo, com uma ocorrência de cada registro.
3. Editar a conta e o cartão, aguardar confirmação e repetir o encerramento. Conferir as alterações após reabrir.
4. Tentar excluir a conta vinculada e conferir o bloqueio. Cancelar uma exclusão de cartão e conferir que o registro permanece. Confirmar a exclusão do cartão e depois da conta, aguardar a gravação e reabrir. Conferir que ambos continuam ausentes.
5. Criar novos registros, confirmar a gravação e conferir ausência de duplicatas e de erros relevantes. Usar apenas dados fictícios cadastrados manualmente. Preservar os demais dados do aplicativo.

O responsável confirmou a aprovação da E05 com 8/8 verificações manuais no Expo Go e autorizou o 11º commit. A confirmação encerra o aceite da E05, incluindo a verificação de durabilidade de contas e cartões prevista nesta etapa.

## 50. E06 — Transações e categorias — 28/11/2026

- A E06 começou após o 11º commit, `12ba6436ebb00d158724b494223d9a5a8577014a`, com a aprovação da E05 e a árvore limpa.
- A aba Transações oferece listagem, cadastro, edição e exclusão confirmada de receitas e despesas. O formulário é compartilhado entre `/transacoes/nova` e `/transacoes/[id]/editar`. As categorias do catálogo acompanham o tipo. Receitas usam conta. Despesas permitem conta ou cartão.
- Os filtros cruzam período inclusivo, tipo, categoria, conta efetiva e cartão pelo seletor existente. Validação, cálculo de saldo e gravação continuam a cargo do domínio e do provedor. As telas mantêm o rascunho após rejeição, bloqueiam submissão duplicada e mostram o estado da gravação.
- Dois testes de interface passaram isoladamente. A suíte completa aprovou 21 suítes e 392 testes, incluindo os 390 anteriores. TypeScript, Expo Doctor 20/20 e `git diff --check` passaram. As dependências permaneceram as mesmas.

| Critérios | Evidência automatizada |
| --- | --- |
| RF-04, RF-05, RN-03 e CT-04 | Receita em conta, compra por cartão, categoria compatível, débito único e saldo recalculado após edição e exclusão. |
| RF-10 e CT-03 | Valor zero e data anterior à data-base rejeitados, com mensagens e rascunho preservado. |
| CT-09 | Edição, cancelamento e confirmação de exclusão, período inclusivo, interseção e limpeza dos filtros. |
| Persistência | Restauro da base de teste após remontar o provedor. Validação dos lançamentos no Expo Go pendente. |

### Checklist manual pendente no Expo Go

1. Com dados fictícios, cadastrar uma receita em conta, uma despesa direta e uma compra por cartão. Conferir categorias, vínculos e a atualização do saldo da conta. A compra deve descontar uma vez.
2. Tentar salvar valor zero e data anterior à data-base. Conferir as mensagens e os campos preservados. Conferir que receita oferece apenas contas.
3. Cruzar datas, tipo, categoria, conta efetiva e cartão. Conferir a inclusão das datas-limite e o retorno da listagem completa ao limpar.
4. Editar uma compra e conferir o saldo. Cancelar uma exclusão, depois confirmá-la e conferir a lista e o saldo.
5. Aguardar a confirmação de gravação, encerrar completamente o Expo Go e reabrir. Conferir os lançamentos, vínculos e saldos, inclusive a ausência do registro excluído e de duplicatas.

Em 28/11/2026, o responsável confirmou a aprovação da E06 com 5/5 verificações manuais no Expo Go e autorizou o 12º commit. A E07 está autorizada após o commit.

## 51. E07 — Orçamentos — 28/11/2026

- A E07 começou no commit `06a05a097b62d750eb0bdd82d943335c4e0f6399`, após a aprovação da E06.
- A listagem de orçamentos foi integrada ao estado global. Cadastro e edição compartilham o formulário com categoria de despesa, mês em MM/AAAA e limite positivo. A validação do domínio impede duplicidade de categoria e mês. A exclusão exige confirmação e preserva as despesas.
- O seletor existente fornece consumo, restante, percentual e excedente conforme as transações. A listagem destaca o excesso com cor e mensagem explícita. A interface usa a restauração e o feedback de gravação já disponíveis.
- Dois testes de interface passaram isoladamente. A suíte completa aprovou 22 suítes e 394 testes, incluindo os 392 anteriores. TypeScript, Expo Doctor 20/20 e `git diff --check` passaram. Nenhuma dependência foi adicionada.

| Critérios | Evidência automatizada |
| --- | --- |
| RF-06, RN-04, CT-05 e DM-05 | Consumo reativo à despesa, recorte por mês e categoria, compra por cartão contada uma vez, restante e mensagem de excesso. |
| RF-10 e CT-03 | Mês inválido, limite zero e duplicidade recusados com mensagem e rascunho preservado. |
| CT-09 | Edição do limite, cancelamento e confirmação de exclusão, com despesas preservadas. |
| Persistência | Remontagem do provedor com armazenamento controlado confirma a exclusão. Verificação no Expo Go pendente. |

### Checklist manual pendente no Expo Go

1. Criar um orçamento fictício de Alimentação para o mês atual com limite de R$ 100,00. Conferir consumo zero, restante de R$ 100,00 e 0%.
2. Registrar uma despesa de R$ 125,50 em Alimentação no mês, uma de outra categoria e uma de outro mês dentro de uma data-base válida. Conferir consumo de R$ 125,50, restante zero, 125,5% e alerta de excesso de R$ 25,50.
3. Tentar cadastrar outro orçamento de Alimentação no mesmo mês e conferir a rejeição. Editar o limite para R$ 200,00 e conferir restante de R$ 74,50 e saída do alerta.
4. Aguardar a gravação, encerrar completamente o Expo Go e reabrir. Conferir os valores. Cancelar uma exclusão, depois confirmá-la e conferir que as despesas continuam na lista de transações.

Em 28/11/2026, o responsável aprovou tecnicamente a E07 e autorizou o 13º commit e a implementação da E08. O checklist manual de orçamentos permanece pendente para a E11.

## 52. E08 — Metas financeiras — 28/11/2026

- A E08 começou no commit `b024c3ff9347ad5d2869312554eeb33a7b9e2c44`, após a aprovação técnica da E07.
- A aba Metas exibe valor-alvo, acumulado, percentual e prazo opcional. Cadastro e edição compartilham um formulário. A exclusão exige confirmação e respeita o bloqueio de metas com histórico.
- Contribuições e retiradas são registradas pelo comando existente, com conta, valor e data civil atribuída pelo provedor. O histórico exibe tipo, valor, conta e data. O domínio preserva a integridade dos movimentos e valida saldo disponível e reserva.
- Dois novos testes de interface aprovados verificam RF-07, RN-05, CT-06, CT-03 e a parte de edição e exclusão do CT-09. Exercitam rejeições, conclusão e reabertura, restauração do histórico e preservação de saldo total, patrimônio, receitas e despesas. A suíte completa aprovou 23 suítes e 396 testes, incluindo os 394 anteriores. TypeScript, Expo Doctor 20/20 e `git diff --check` passaram. Nenhuma dependência foi adicionada.

### Checklist manual para a E11

1. Criar uma meta fictícia de R$ 50,00 com prazo e outra sem prazo. Editar nome, valor-alvo e prazo. Verificar a rejeição de valor zero ou data inválida.
2. Em uma conta fictícia com R$ 100,00 disponíveis, contribuir com R$ 50,00. Conferir acumulado, 100% de progresso e conclusão. Tentar contribuir com mais que o disponível e conferir a rejeição.
3. Tentar retirar R$ 51,00 da mesma conta e conferir a rejeição. Retirar R$ 50,00 e conferir a reabertura da meta e as duas entradas do histórico. Conferir que o saldo total da conta e a lista de transações continuam iguais.
4. Cancelar uma exclusão e conferir que a meta permanece. Confirmar a exclusão de uma meta sem histórico e verificar o bloqueio da meta com movimentos, inclusive com reserva zerada.
5. Aguardar a gravação, encerrar completamente o Expo Go e reabrir. Conferir metas, valores, contas, datas, histórico e ausência de duplicatas.

Em 28/11/2026, o responsável aprovou tecnicamente a E08 e autorizou o 14º commit e a implementação da E09. O checklist manual de metas permanece pendente para a E11.

## 53. E09 — Dashboard — 28/11/2026

- A E09 começou no commit `d6484b4bcc6e8a85b2cd3e47d07d12f358b2fd5c`, após a aprovação técnica da E08.
- A tela Início exibe patrimônio líquido, saldo disponível consolidado, reservas e totais de receitas e despesas de todos os registros. Mostra orçamento por categoria e mês, progresso das metas e até cinco transações, com as datas civis mais recentes primeiro. Foram preservados o logotipo e os atalhos para Contas, Cartões e Orçamentos.
- Os indicadores usam os seletores de transações, orçamentos e metas. O domínio consolida as reservas e calcula o disponível com centavos exatos antes de validar a faixa da saída. Se um indicador ultrapassa essa faixa, a tela informa o problema e mantém os demais valores disponíveis.
- As seções vazias têm mensagens específicas. O dashboard reutiliza o feedback de restauração e persistência dos módulos financeiros.
- Quatro novos testes de interface verificam estados vazios, restauração com falha e nova tentativa, compra por cartão contabilizada uma vez, atualização após retirada e isolamento de estouro monetário. Cobrem RF-08, RN-03 a RN-07 e CT-08 no escopo do dashboard. A comparação com relatórios prevista no CT-07 e no DM-09 fica para as etapas correspondentes.

### Checklist manual para a E11

1. Abrir o Início em uma base vazia de teste. Conferir os cinco indicadores zerados, os estados vazios e os atalhos.
2. Com contas fictícias que somem R$ 150,00 de saldo inicial, registrar uma receita de R$ 40,00 e uma compra por cartão de R$ 30,00. Conferir patrimônio de R$ 160,00, receitas de R$ 40,00, despesas de R$ 30,00 e ordem decrescente por data nas transações recentes.
3. Conferir o orçamento de R$ 20,00 no mesmo mês e categoria da compra. Esperar R$ 30,00 de consumo, 150% e excesso de R$ 10,00. Editar a compra e conferir os novos totais e o resumo.
4. No cenário original, contribuir com R$ 10,00 para uma meta de R$ 40,00. Conferir 25% de progresso, R$ 10,00 reservados, R$ 150,00 disponíveis e patrimônio de R$ 160,00. Retirar R$ 5,00 e conferir as atualizações.
5. Aguardar a confirmação de gravação, fechar completamente o Expo Go e reabrir. Conferir os indicadores, os resumos, os atalhos e a ausência de duplicatas.

A suíte completa aprovou 24 suítes e 400 testes, incluindo os 396 anteriores. TypeScript, Expo Doctor 20/20 e `git diff --check` passaram. Nenhuma dependência foi adicionada.

Em 28/11/2026, o responsável aprovou tecnicamente a E09 e autorizou o 15º commit e a E10. O checklist manual do dashboard permanece pendente para a E11. A revisão pré-commit confirmou que o patrimônio usa a mesma soma exata e a mesma validação de faixa, e que os totais consolidados de reservas e disponível reutilizam as regras existentes sem alterar validações por conta ou movimento. Passaram 79 testes focados em cinco suítes.

## 54. E10 — Relatórios e gráficos — 28/11/2026

- A E10 começou no 15º commit, `6d9f477ee9b0cf3c07577513f42450d5827a4476`.
- A aba Relatórios usa as transações locais para exibir despesas por categoria, receitas e despesas lado a lado e o resultado mensal das movimentações (receitas menos despesas). O resultado mensal considera somente os lançamentos do período e exibe os meses que contêm movimentos. O filtro aceita datas inicial e final opcionais e inclusivas. Sem datas, os totais usam o mesmo recorte do dashboard.
- A tela exibe legendas e valores em BRL, estado sem transações, estado sem despesas, mensagens de data inválida, falha de restauração e totais fora da faixa monetária. O relatório usa o filtro e a soma exata existentes, com conversão apenas na apresentação dos gráficos.
- A compatibilidade foi conferida pela matriz do Expo SDK 58, documentação da biblioteca e metadados do npm. Instalados `react-native-gifted-charts@1.4.83` e `expo-linear-gradient@58.0.4` na faixa `~58.0.4`, com `gifted-charts-core@0.1.85` transitivo. O SVG já instalado permaneceu em 15.16.0. Expo Doctor 20/20 e exportações Hermes de Android e iOS passaram.
- Três testes de interface passaram isoladamente. Cobrem RF-09, CT-07, CT-08 e DM-09 na camada automatizada, incluindo comparação com o dashboard, dados fornecidos aos gráficos e legendas, despesa de cartão contabilizada uma vez, resultado mensal negativo, limites inclusivos, rejeição de intervalo invertido e base vazia. Os gráficos são simulados no Jest. A renderização nativa segue pendente para a E11.

### Checklist manual para a E11

1. Abrir Relatórios com uma base vazia de teste e conferir a mensagem sem transações.
2. Cadastrar receitas e despesas fictícias em dois meses, incluindo compra por cartão e um mês em que as despesas superem as receitas. Comparar os totais sem filtro com o Início.
3. Conferir o agrupamento por categoria, as cores e valores da legenda, o comparativo e o ponto abaixo de zero no mês negativo. Verificar a leitura das legendas e a rolagem em tela estreita.
4. Aplicar datas que coincidam com lançamentos nas duas extremidades, testar um período sem despesas e um sem transações. Tentar um intervalo invertido, corrigir e limpar o filtro.

A suíte completa aprovou 25 suítes e 403 testes, incluindo os 400 anteriores. TypeScript e `git diff --check` passaram.

Em 28/11/2026, o responsável aprovou tecnicamente a E10 e autorizou o 16º commit e a execução da E11. A validação manual dos relatórios e da renderização dos gráficos no Expo Go permanece pendente para a E11.

## 55. E11 — Integração e validação final — 28/11/2026

- A E11 começou no 16º commit, `a34943e7f97765460e4358d7c782ab89e483d3d7`, após aprovação técnica da E10.
- A revisão cruzou as rotas do Expo Router, formulários e estados de erro, o provedor único, a integridade das referências e a restauração do snapshot. A suíte existente cobre a compra por cartão debitada uma vez, consumo por categoria e mês, movimentos de reserva que preservam patrimônio e fluxos, totais equivalentes no dashboard e nos relatórios sem filtro e recuperação após falhas de armazenamento.
- Foram revisados os tokens, rótulos, áreas de toque, erros junto aos campos e legendas textuais. Na origem e nos filtros de transações, contas e cartões homônimos agora recebem um identificador adicional no rótulo para distinguir as opções. Um teste de regressão confirma o vínculo pelo cartão escolhido e o filtro por conta efetiva correspondente.
- A árvore instalada mantém Gifted Charts 1.4.83, Gifted Charts Core 0.1.85, Expo LinearGradient 58.0.4 e React Native SVG 15.16.0, sem duplicação dos módulos nativos. As versões nativas coincidem com a matriz do Expo SDK 58. Foram reaproveitadas as exportações Hermes de Android e iOS da E10. Renderização, teclado, fonte ampliada e leitor de tela ainda precisam de verificação física.
- A suíte completa aprovou 25 suítes e 404 testes, com os 403 anteriores e um novo. TypeScript, Expo Doctor 20/20 e `git diff --check` passaram. Os critérios acadêmicos específicos seguem vinculados à DP-10.

### Checklist manual consolidado para o Expo Go

Usar apenas registros fictícios, cadastrados pela interface. Executar os cenários com valores exatos em uma base de teste isolada ou calcular o acréscimo sobre os totais existentes. Registrar plataforma, resultado e evidência de cada item. A base vazia pode ser verificada antes de cadastrar registros. Preservar os dados existentes.

#### Navegação, formulários e acessibilidade

- [ ] Abrir as quatro abas e os atalhos Contas, Cartões e Orçamentos. Conferir abertura, retorno, cancelamento, gesto ou botão de voltar e retorno de uma rota inválida.
- [ ] Em tela estreita e com fonte ampliada, conferir rolagem, teclado, área segura, foco, contraste e alcance dos botões. Com o leitor de tela disponível, conferir anúncio de rótulos, seleção, mensagens de erro e leitura das legendas.

#### Contas e cartões

- [ ] Cadastrar e editar conta e cartão vinculado. Conferir saldo, data-base e vínculo. Cancelar e confirmar uma exclusão permitida e verificar o bloqueio de exclusão com dependência.

#### Transações e categorias

- [ ] Registrar receita em conta, despesa direta e compra por cartão. Conferir o débito único e as categorias conforme o tipo. Testar valor zero e data anterior à data-base, confirmando preservação do rascunho.
- [ ] Editar e excluir um lançamento após confirmação. Cruzar período, tipo, categoria, conta efetiva e cartão. Limpar os filtros. Criar vínculos fictícios com nomes iguais e verificar se cada opção aponta para o registro escolhido.

#### Orçamentos

- [ ] Criar orçamento de Alimentação de R$ 100,00 e conferir 0%. Lançar R$ 125,50 no mesmo mês e categoria. Conferir consumo de R$ 125,50, restante zero, 125,5% e excesso textual de R$ 25,50. Lançar despesas de outro mês e categoria e conferir que ficam fora do consumo.
- [ ] Tentar duplicar a categoria no mesmo mês. Editar o limite para R$ 200,00 e conferir restante de R$ 74,50 e saída do alerta. Após reabrir o Expo Go, conferir os valores. Cancelar e depois confirmar a exclusão do orçamento e conferir que as despesas permanecem.

#### Metas

- [ ] Criar e editar metas com e sem prazo. Testar valor zero e data inválida. Em conta com R$ 100,00 disponíveis, contribuir com R$ 50,00 para uma meta de R$ 50,00 e conferir 100%. Tentar nova contribuição acima do disponível e retirada acima da reserva.
- [ ] Com uma reserva ativa, tentar excluir a meta e conferir a orientação de resgate. Retirar R$ 50,00 e conferir a reabertura da meta, as duas entradas no histórico e a preservação do saldo total e das transações. Cancelar uma exclusão, excluir uma meta sem histórico e confirmar a exclusão definitiva da meta com histórico e reserva zerada. Reabrir o aplicativo e conferir a ausência da meta e a preservação dos saldos.

#### Dashboard

- [ ] Em base vazia, conferir cinco indicadores zerados, mensagens e atalhos. Em cenário separado, usar R$ 150,00 de saldo inicial, receita de R$ 40,00 e compra de R$ 30,00. Conferir patrimônio de R$ 160,00, receitas de R$ 40,00, despesas de R$ 30,00 e ordem das transações recentes.
- [ ] Nesse cenário, usar orçamento de R$ 20,00 na categoria e mês da compra e conferir 150% e excesso de R$ 10,00. Editar a compra e conferir a atualização. Com os valores originais, contribuir R$ 10,00 para uma meta de R$ 40,00 e conferir reserva de R$ 10,00, disponível de R$ 150,00 e 25% de progresso. Retirar R$ 5,00 e conferir a atualização com patrimônio preservado.

#### Relatórios e gráficos

- [ ] Em base vazia, conferir a mensagem sem transações. Com movimentos em dois meses, incluindo compra por cartão e um mês de resultado negativo, conferir os totais sem filtro com o Início. Conferir agrupamento por categoria, valores, legendas, barras, linha abaixo de zero e rolagem em tela estreita.
- [ ] Aplicar datas coincidentes com lançamentos nas duas extremidades. Testar período sem despesas, período sem transações e intervalo invertido. Corrigir e limpar o filtro.

#### Persistência integrada

- [ ] Aguardar a confirmação de gravação, encerrar completamente o Expo Go e reabrir. Conferir contas, cartões, transações, orçamentos, metas e histórico, com vínculos e saldos preservados. Conferir indicadores e gráficos recalculados, ausência de registros excluídos e de duplicatas e criação subsequente bem-sucedida.

Em 28/11/2026, o responsável confirmou a aprovação da validação manual da E11 no Expo Go e autorizou o 17º commit e a E12. O aceite foi comunicado para a etapa como um todo, sem resultados discriminados por item, dispositivo ou plataforma. O checklist acima preserva os cenários de referência.

## 56. E12 — Encerramento e entrega final — 28/11/2026

- A entrega partiu do 17º commit, `11d7417`, que registrou o aceite da E11 e a correção dos vínculos homônimos. A E12 atualizou README, arquitetura, requisitos, roadmap e este registro. O README inclui instalação pelo lockfile, execução no Expo Go, verificações e roteiro acadêmico curto.
- A matriz final relaciona RF-01 a RF-10, RNF-01 a RNF-09 e CT-01 a CT-10 com os testes e registros existentes. Os casos DM-01 a DM-12 continuam rastreados no modelo de dados e na seção 48. O aceite manual geral permanece documentado com o nível de detalhe fornecido pelo responsável.
- Passaram 25 suítes e 404 testes, TypeScript, Expo Doctor 20/20 e `git diff --check`. O ambiente conferido usou Node.js 26.13.1 e npm 11.20.0.
- A revisão do repositório confirmou uma árvore de rotas em `src/app`, testes em `tests/domain`, `tests/state` e `tests/screens`, e a referência visual em `docs/references`. Os arquivos da E12 são exclusivamente documentais.
- A reavaliação da E04-D15 confirmou 22 registros moderados na auditoria completa e 20 com `--omit=dev`, com código 1 e nenhum alto ou crítico. Os avisos permanecem nas cadeias já registradas de Expo e Jest. O manifesto e o lockfile foram preservados nesta etapa.
- Em 28/11/2026, o responsável aprovou a documentação técnica da E12 e autorizou o 18º commit. A DP-10 permanece aberta para o detalhamento acadêmico dos cinco pilares de POO e dos critérios de Avaliação de Software.

## 57. E03 pós-apresentação — Campos de data e competência — 30/11/2026

- O `FormDateField` aplica a máscara DD/MM/AAAA e oferece o calendário do Expo UI em Android e iOS. Está na data-base de contas, na data de transações, no prazo de metas e nas duas datas de cada filtro de transações e relatórios. A digitação com máscara também está disponível na web.
- O `FormMonthField` aplica a máscara MM/AAAA e permite selecionar mês e ano no formulário de orçamento. A confirmação dos seletores preenche o rascunho do campo e mantém o envio ou a aplicação dos filtros como uma ação separada. O cancelamento preserva a digitação.
- O calendário de transações usa a data-base da conta efetiva, inclusive para cartão, e o dia atual do relógio do provedor. A validação de datas, intervalos e regras financeiras continua no domínio. A persistência continua usando datas civis AAAA-MM-DD e competências AAAA-MM no snapshot v1. A implementação reutiliza o Expo UI do projeto.
- Passaram 26 suítes e 416 testes, incluindo 12 novos casos para máscara, seletores simulados, limites, datas inválidas e anos bissextos. A suíte dos campos também passou com `TZ=America/Sao_Paulo` e `TZ=Pacific/Auckland`. TypeScript, Expo Doctor 20/20 e exportação de bundles Hermes para Android e iOS passaram.
- A execução em dispositivo segue pendente. No Expo Go, conferir digitação, edição, confirmação e cancelamento dos seletores, limites da transação com cartão vinculado, competência de orçamento e preservação da data ao reabrir o aplicativo. Registrar o resultado por plataforma.

## 58. E04 pós-apresentação — Correção dos relatórios — 30/11/2026

- A revisão encontrou duas referências de largura na comparação. A tela estimava a área do cartão a partir da janela, enquanto o ajuste automático do Gifted Charts calculava a largura e o espaçamento das barras pela largura inteira da tela. Isso podia cortar o gráfico dentro do cartão.
- Cada gráfico agora mede a própria área com `onLayout`. A comparação dimensiona barras e espaçamentos pela área medida. O gráfico de categorias limita seu diâmetro à mesma área. A evolução mantém os marcadores dentro da área útil, centraliza um único mês e permite rolagem horizontal quando os rótulos precisam de mais espaço.
- As legendas continuam apresentando os valores exatos em BRL. Foram preservados os campos de data da E03, o filtro inclusivo, a agregação financeira e os estados distintos para período sem transações e período sem despesas.
- Passaram 26 suítes e 418 testes, TypeScript, Expo Doctor 20/20 e a exportação Hermes para Android e iOS. A suíte de relatórios monta os componentes reais pela entrada de código usada pelo Metro e exercita redimensionamento, filtro e atualização após criação, edição e exclusão de transações. As dependências do projeto foram preservadas.
- A renderização em dispositivo permanece pendente. No Expo Go em Android e iOS, abrir Relatórios, conferir barras, categorias e evolução em uma tela estreita, aplicar e limpar um período usando o calendário e verificar a atualização após alterar um lançamento e o estado vazio após excluir o último lançamento do período.

## 59. E05 pós-apresentação — Preparação do armazenamento por conta — 30/11/2026

- O adaptador financeiro ganhou chaves separadas por identificador de conta local. A identidade do adaptador por conta é estável para o coordenador de gravação. O fluxo atual do aplicativo ainda usa a chave financeira anterior, que permanece acessível pelo adaptador existente.
- Passaram os seis testes do adaptador, incluindo isolamento entre duas contas e preservação da base anterior, além de TypeScript e `git diff --check`.
- A integração de login, cadastro, perfil e sessão depende da aprovação das bibliotecas para credenciais e da decisão sobre o destino do snapshot que antecede as contas locais.

## 60. E05 pós-apresentação — Conta local e sessão — 30/11/2026

- A aprovação autorizou `expo-secure-store` 58.0.3, `expo-crypto` 58.0.9 e `@noble/hashes` 2.2.0. As versões nativas coincidem com a matriz do Expo SDK 58. A autenticação local usa scrypt com N = 2¹⁵, r = 8, p = 3, saída de 32 bytes e salt aleatório individual de 16 bytes. O verificador e a sessão persistente ficam no SecureStore.
- Foram integrados login, cadastro com confirmação, prevenção de e-mail duplicado, edição de perfil, alteração de senha com confirmação da atual e logout. O perfil desacopla o identificador da conta de alterações de e-mail. O Expo Router protege as rotas financeiras e do perfil. A troca de conta desmonta o provedor anterior e restaura apenas o snapshot da conta ativa.
- O aplicativo oferece importar a base anterior uma vez para uma conta vazia, sob confirmação explícita. Um marcador de progresso reserva a cópia para o titular selecionado, permite retomar após falha e mantém a fonte preservada. Os cálculos, os formulários da E03 e os relatórios da E04 continuam usando os contratos financeiros existentes.
- Passaram 28 suítes e 425 testes, TypeScript, Expo Doctor 20/20, exportação de bundles Hermes para Android e iOS e `git diff --check`. Os testes verificam cadastro, perfil, restauração da sessão, rotas protegidas, troca de conta, importação única e retomada após gravação parcial.
- A derivação foi comparada com o scrypt do Node.js e levou de 270 a 382 ms em três execuções no computador. A medição e a validação do armazenamento seguro em dispositivo continuam pendentes. No Expo Go, cadastrar duas contas, confirmar a importação na primeira, reiniciar o aplicativo, sair, entrar na segunda e verificar que ela não recebe os registros importados.

## 61. E06 pós-apresentação — Crédito, limites e faturas — 30/11/2026

- Cartões passaram a distinguir débito e crédito. Cartões anteriores continuam no débito. O crédito exige limite positivo e dias de fechamento e vencimento. O limite utilizado é derivado das faturas não pagas e é revalidado ao cadastrar, editar ou excluir uma compra. O tipo, a conta vinculada e os dias do ciclo ficam protegidos quando há compras.
- A tela de faturas mostra compras, valor, vencimento e situação por ciclo. A baixa integral simulada exige confirmação e saldo disponível. Debita a conta, libera o limite e registra o pagamento uma única vez. As compras continuam sendo a referência para despesas, relatórios e orçamentos na data original.
- O dashboard apresenta as faturas em aberto e separa o saldo disponível do patrimônio líquido. O snapshot versão 2 armazena crédito e pagamentos na chave financeira por usuário. O restore aceita a versão 1 e preserva as compras anteriores no débito.
- Passaram 29 suítes e 430 testes, TypeScript, Expo Doctor 20/20, `git diff --check` e exportação Hermes para Android e iOS. Os testes cobrem o fluxo pela interface, limite, ciclo bissexto, saldo, patrimônio, orçamento, relatórios, pagamento duplicado e restauração do snapshot.
- A validação em dispositivo segue pendente. No Expo Go, cadastrar cartão com fechamento anterior à data corrente, lançar uma compra datada até aquele fechamento, conferir o limite e o saldo, pagar a fatura simulada, reabrir o app e verificar que a fatura continua paga e que as despesas permanecem iguais. Alternar a conta local para verificar o isolamento.

## 62. E07 pós-apresentação — Validação e consolidação — 30/11/2026

- A revisão percorreu autenticação e sessão, isolamento por conta, contas, débito e crédito, compras e faturas, metas, orçamentos, dashboard, relatórios, campos de data, navegação, persistência e recuperação. O cenário de crédito comprova que a compra é registrada como uma única despesa, o pagamento libera limite e reduz caixa, e o patrimônio permanece estável na baixa. A suíte cobre o restore com a fatura paga e a rejeição do pagamento duplicado.
- Foram feitas duas correções reproduzidas em testes. A importação agora usa o mesmo coordenador da sessão financeira e preserva revisões ainda recuperáveis em memória. A restauração com verificador inválido encerra apenas a sessão afetada e permite o login de outra conta.
- Passaram 29 suítes e 432 testes, TypeScript, Expo Doctor 20/20 e `git diff --check`. A exportação gerou bundles Hermes para Android e iOS.
- `npm audit` registrou 22 ocorrências moderadas e `npm audit --omit=dev` registrou 20, ambas com código 1 e zero ocorrências altas ou críticas. As propostas automáticas retornaram versões inferiores de Expo, Jest e Jest Expo fora das faixas atuais. Nenhuma atualização foi aplicada na E07.
- [ARCHITECTURE.md](ARCHITECTURE.md#14-exemplos-de-poo-no-código) reúne os exemplos de POO com referências ao código. [README.md](README.md#validação-manual-final-no-expo-go) reúne o checklist de validação em aparelho. A execução no Expo Go, a medição da autenticação no celular e a publicação da E08 permanecem pendentes.

## 63. Correção do processamento de senha — 30/11/2026

- O `scryptAsync` da versão 2.2.0 cedia apenas à fila de microtarefas. No ensaio com Node.js, um timer de 10 ms não executou nenhuma vez durante a derivação. Na versão 2.4.0, o timer executou 36 vezes. O verificador produzido coincidiu com o da implementação anterior e com o scrypt do Node.js.
- Cadastro, login e troca de senha usam o mesmo adaptador com a derivação atualizada. Os parâmetros e o salt foram preservados. Falhas de leitura e gravação do SecureStore têm mensagens específicas. Um aviso substitui a animação após 20 segundos sem confirmação, com bloqueio de reenvio enquanto a operação puder ser concluída. O cadastro bem-sucedido volta ao login com confirmação.
- Passaram 30 suítes e 434 testes, TypeScript, Expo Doctor 20/20, `git diff --check` e exportação dos bundles Hermes para Android e iOS. A confirmação do fluxo e do tempo de resposta no Expo Go em dispositivo segue pendente.

## 64. Otimização da autenticação local — 30/11/2026

- Cadastros e novas senhas passaram a usar Argon2id com 19 MiB, duas iterações, paralelismo 1 e salt individual de 16 bytes. Contas existentes continuam verificáveis por scrypt com os mesmos parâmetros e são convertidas na troca de senha. O login não regrava o verificador.
- Os testes confirmaram uma derivação por cadastro ou login e nenhuma na restauração de sessão. O cadastro usa uma única chamada ao gerador seguro. Sessão e perfil são lidos em paralelo na restauração e a troca de senha deriva a verificação e o novo verificador.
- Cinco execuções aquecidas no Node.js produziram medianas de 492 ms no scrypt anterior, 466 ms no scrypt ajustado e 272 ms no Argon2id. Os dois resultados criptográficos foram conferidos com as implementações de referência do Node.js, inclusive com senha Unicode. Timers avançaram durante os cálculos.
- Passaram 30 suítes e 436 testes, TypeScript, `git diff --check` e exportação Hermes para Android e iOS. A medição do tempo total e das etapas nativas no Expo Go depende de aparelho. O modo de desenvolvimento `EXPO_PUBLIC_AUTH_TIMING=1` registra somente nomes de etapas e durações.

## 65. Login lento no Expo Go — 30/11/2026

- O relato indicou aproximadamente 60 segundos com conclusão bem-sucedida. O alerta pertence ao envio do login, que aguarda o serviço de autenticação antes de montar o fluxo financeiro. Os diagnósticos passaram a registrar fila, início e duração da derivação, SecureStore, verificação de importação, restauração financeira e ativação da primeira rota privada. O gargalo específico do aparelho segue pendente de medição.
- Aumentar os intervalos entre concessões ao agendador reduziu o custo de agendamento em uma simulação no Node com espera de 16 ms por concessão. O scrypt passou de 20 para 8 concessões e o Argon2id de 18 para 6, com verificadores idênticos. Nenhum parâmetro criptográfico nem prazo do alerta foi reduzido ou ampliado.
- Após autenticar uma senha legada, a migração para Argon2id só começa depois da entrada na rota privada e da restauração financeira. O login não espera a migração. A gravação confere o verificador original antes de substituí-lo. Credenciais e dados financeiros existentes podem continuar sendo usados.
- Passaram 30 suítes e 437 testes, TypeScript e `git diff --check`. Para a validação em dispositivo, medir dois logins da mesma conta com o diagnóstico ativo e comparar a duração total em modo de produção do Expo Go.

## 66. E08 pós-apresentação — Consolidação para publicação — 30/11/2026

- A revisão documentou calendário, relatórios, autenticação local, perfil, crédito, limites, faturas e regras de persistência. O roadmap distingue as etapas originais das entregas posteriores à apresentação.
- Passaram 437 testes em 30 suítes, TypeScript, Expo Doctor 20/20 e a verificação de espaços do Git. O relato de latência em aparelho continua aberto até nova medição. O checklist de Android e iOS está no README, com resultados manuais ainda pendentes.
- A triagem do conteúdo para publicação verificou formatos comuns de chaves e tokens, arquivos locais sensíveis e e-mails literais. Os e-mails dos testes usam domínios reservados para exemplos.
- A referência de partida da branch principal era `9a09c87`, alinhada a `origin/main`. A publicação foi autorizada para o repositório oficial `GuiMorete07/CajuFinance` com preservação do histórico.
- A implementação foi consolidada no commit `594e5a0`. A [issue #26](https://github.com/GuiMorete07/CajuFinance/issues/26) acompanha a medição da latência e o checklist em aparelho.

## 67. E08 — Exclusão definitiva de metas — 01/12/2026

- A revisão aprovada da E04-D08 permite excluir metas sem histórico ou com reserva zerada em todas as contas. Meta e movimentos vinculados são removidos na mesma transição validada, preservando os demais registros, saldos e referências.
- A confirmação informa que o histórico será removido. Com reserva ativa, a tela orienta o resgate integral em cada conta vinculada.
- Passaram 438 testes em 30 suítes com `npm.cmd test -- --no-cache`, TypeScript com `tsc --noEmit` e `git diff --check`. Os testes cobrem múltiplas contas, preservação de outros registros, rejeição de referências órfãs e reabertura com armazenamento simulado.
- Em 01/12/2026, o responsável confirmou a conclusão da validação manual da E04-D08 no Expo Go, com 12 de 12 itens aprovados.

## 68. Estabilização da tela de abertura — 01/12/2026

- O layout raiz trata a rejeição de `preventAutoHideAsync()` e mantém a abertura da sessão. A sobreposição tenta a API síncrona de ocultação se `hideAsync()` rejeitar ou ficar 1,5 segundo sem resposta. A animação de 600 ms e o visual foram preservados. Um limite de 1,2 segundo remove a sobreposição React se o callback da animação faltar.
- Os erros de sessão e restauração financeira continuam no fluxo existente. Se a API nativa também falhar na alternativa, o aplicativo registra um aviso e remove a sobreposição React. A remoção da camada nativa depende do Expo.
- Passaram 441 testes em 31 suítes, TypeScript, Expo Doctor (20/20) e `git diff --check`. O Expo gerou os bundles Hermes para Android e iOS. Os testes simularam sucesso, rejeições nativas e ausência de resposta ou de callback. A validação foi automatizada, sem execução em aparelho.
- Pendências para a próxima semana. Tratar gravações pendentes durante logout e troca de perfil. Tratar a restauração financeira quando o relógio do aparelho retrocede.

## 69. Etapa 03 — Proteção das gravações financeiras na saída — 01/12/2026

- O perfil informa quando há gravação pendente ou com falha. A pessoa pode cancelar a tentativa de saída, tentar gravar novamente em caso de falha e solicitar a saída depois que a gravação for confirmada.
- O provedor financeiro verifica comandos enfileirados, publicações em andamento e a última revisão persistida antes de iniciar o logout. Durante o encerramento, recusa novos comandos e solicitações de saída concorrentes. Se o logout falhar, libera novamente as operações financeiras.
- A fila e o armazenamento por identificador de perfil foram preservados. O cancelamento se aplica à espera pelo salvamento. Depois de iniciada, a remoção nativa da sessão precisa retornar para que o aplicativo possa confirmar a saída ou apresentar a falha.
- Passaram 444 testes em 31 suítes, TypeScript, Expo Doctor (20/20) e `git diff --check`. Os testes cobrem saída normal, gravação pendente, falhas repetidas, cancelamento, nova tentativa, concorrência, isolamento e preservação dos dados após novo login. A validação usou armazenamento simulado.

## 70. Etapa 04 — Restauração com retrocesso do relógio — 01/12/2026

- O snapshot persistido e a revisão retida após falha de escrita passam pela mesma validação histórica, independente do relógio do aparelho. A restauração conserva datas, dados e sequência, sem migrar nem regravar o snapshot.
- Datas civis, data-base, referências, valores, reservas, ciclos e valores de fatura continuam sendo verificados. As propostas mantêm os limites de data aplicáveis a transações novas ou alteradas, novos movimentos de meta e pagamentos. O isolamento por perfil foi preservado.
- Passaram 449 testes em 31 suítes, TypeScript sem emissão, Expo Doctor (20/20) e `git diff --check`. Os testes usaram relógio e armazenamento simulados para verificar preservação dos registros, rejeição de dados inconsistentes, isolamento entre perfis e recuperação de uma revisão após falha de gravação.

## 71. Etapa 05 — Revisão dos formulários — 01/12/2026

- Datas e competências com dígitos excedentes são preservadas no campo e rejeitadas no envio. O seletor de ano mantém a confirmação indisponível com entrada inválida. Os dias de fechamento e vencimento do cartão chegam completos à validação existente de 1 a 31.
- Quatro cenários de regressão falharam na versão anterior e passaram após a correção. A suíte completa aprovou 450 testes em 31 suítes. TypeScript sem emissão, Expo Doctor (20/20) e `git diff --check` também passaram.
- A revisão incluiu contas, cartões, transações, faturas, metas, movimentos, orçamentos e autenticação. A revisão do truncamento nativo no campo de senha ficou pendente por exigir avaliação de compatibilidade com credenciais já cadastradas.

## 72. Etapa 06 — Experiência do usuário e acessibilidade — 01/12/2026

- A tela de faturas libera outras opções de pagamento quando a fatura em confirmação deixa de aceitar pagamento. A confirmação explícita e as validações financeiras continuam sendo aplicadas.
- As confirmações genéricas de exclusão identificam o registro e o botão informa o alvo como dica de acessibilidade. Os grupos de opções reutilizam o rótulo visível como nome de acessibilidade e mantêm cada opção selecionável.
- Passaram 451 testes em 31 suítes, TypeScript sem emissão, Expo Doctor (20/20) e `git diff --check`. A regressão de faturas usou relógio e armazenamento simulados. Os testes de interface verificaram o rótulo do grupo de opções e o texto e a dica da confirmação de exclusão. A experiência com leitores de tela e tamanhos de tela foi inspecionada no código.
