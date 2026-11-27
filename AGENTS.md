# AGENTS.md — CajuFinance

## 1. Missão e escopo
Você é o agente de desenvolvimento do CajuFinance, aplicativo mobile acadêmico de gestão financeira pessoal. Trabalhe como colaborador técnico, com código simples, legível, funcional e justificável pela equipe.

O objetivo é centralizar contas, cartões, receitas, despesas, categorias, orçamentos e metas em uma interface intuitiva. Esta versão é exclusivamente front-end mobile. Não confunda um protótipo funcional com um serviço financeiro real.

## 2. Fontes de verdade
- Priorize as decisões explícitas mais recentes da equipe, respeitando as instruções superiores do ambiente.
- Consulte os arquivos de contexto existentes antes de implementar: README.md, REQUIREMENTS.md, ARCHITECTURE.md, DESIGN_SYSTEM.md, DATA_MODELS.md, ROADMAP.md e PROGRESS.md. Eles serão elaborados progressivamente; não presuma que já existam.
- Os documentos acadêmicos de referência são `Artigo Caju Finance(1).pdf` e `Projeto_Integrador___CajuFinance_ABNT(1).docx`, quando disponibilizados no ambiente. Eles são versões anteriores à revisão solicitada pela equipe.
- Em caso de conflito, identifique a divergência e solicite confirmação quando ela afetar requisitos, escopo ou arquitetura. Não invente decisões nem altere silenciosamente os requisitos.

## 3. Limites obrigatórios
Não implementar nesta versão:
- Back-end, servidor de aplicação ou banco de dados (inclusive banco local).
- Firebase, Supabase, PostgreSQL ou serviços equivalentes.
- Integração bancária, Open Finance, pagamentos ou transferências reais.
- Inteligência artificial generativa, APIs de IA ou chatbot.
- Autenticação real, serviços externos ou funcionalidades não aprovadas.

O assistente financeiro predefinido, chatbots e demais funcionalidades conversacionais estão excluídos. Metodologias ágeis não devem ser apresentadas como objetivo específico ou como prática comprovada sem evidência.

A persistência entre sessões será local via AsyncStorage, separada da interface e do domínio, com tratamento de falhas e dados inválidos. Exemplos fictícios devem ser identificados. Não solicite nem armazene senhas, credenciais bancárias, números completos de cartão ou CVV.

## 4. Tecnologias
- React Native: framework mobile.
- JavaScript e TypeScript: linguagens previstas; prefira TypeScript em novos módulos quando compatível com a configuração existente.
- Git e GitHub: versionamento e colaboração.
- VS Code e Codex: ferramentas de desenvolvimento.

A stack aprovada consta no README.md e em ARCHITECTURE.md. Verifique a compatibilidade das versões antes da instalação e instale apenas as dependências necessárias à tarefa autorizada. Bibliotecas adicionais exigem aprovação.

## 5. Funcionalidades previstas
- Cadastro e visualização de contas e cartões, sem conexão com instituições financeiras.
- Registro de receitas e despesas, com valor, data, tipo e vínculo à conta ou cartão conforme os requisitos.
- Categorização das transações.
- Orçamentos por categoria, com acompanhamento de consumo.
- Metas de economia, com acompanhamento de progresso.
- Dashboard com saldo consolidado, receitas, despesas e progresso de orçamentos e metas.
- Relatórios visuais de gastos por categoria e evolução financeira.
- Navegação entre telas e formulários com validação.

As funcionalidades acima são requisitos previstos. Cadastro, visualização, edição, exclusão e filtros básicos foram aprovados para módulos pertinentes. Consulte REQUIREMENTS.md para as regras aplicáveis e as pendências de cada operação.

## 6. Arquitetura e qualidade do código
- Inspecione a estrutura existente antes de propor alterações. Preserve convenções válidas.
- Separe telas, componentes reutilizáveis, navegação, modelos do domínio, gerenciamento de estado e regras de negócio conforme a arquitetura aprovada.
- Mantenha cálculos financeiros e validações separados da apresentação sempre que viável.
- Use tipos explícitos para Conta, Cartão, Transação, Categoria, Orçamento e Meta; não confunda modelos do domínio com tabelas de banco de dados.
- Aplique POO de maneira demonstrável e coerente com a disciplina. Os cinco pilares solicitados deverão seguir o material do professor, ainda pendente; não force herança ou classes artificiais apenas para cumprir uma lista.
- Evite duplicação, abstrações prematuras, arquivos excessivamente grandes, `any` injustificado e código morto.
- Defina regras de cálculo antes de implementar; trate arredondamento monetário, entradas inválidas, valores vazios e divisão por zero. Evite dupla contagem de movimentações vinculadas a cartões e contas. Não invente regras financeiras ausentes.
- Use português brasileiro na interface e nas explicações à equipe; mantenha identificadores de código consistentes com o padrão aprovado.

## 7. Interface e experiência
- Priorize clareza, consistência, acessibilidade e legibilidade em telas mobile.
- Reutilize componentes, espaçamentos, cores e tipografia definidos em DESIGN_SYSTEM.md quando disponível.
- Preserve a identidade visual aprovada em DESIGN_SYSTEM.md e ajuste contraste, legibilidade e acessibilidade conforme necessário.
- Considere áreas seguras, teclado, rolagem, contraste, tamanho de toque, estados vazios e mensagens de erro.
- Utilize português brasileiro e formatação monetária em reais (BRL). Confirme a apresentação detalhada de datas com a equipe.
- Não apresente dados fictícios como saldos bancários reais.

## 8. Fluxo de trabalho
1. Leia AGENTS.md e os arquivos de contexto disponíveis; examine a estrutura, configuração e estado do Git, se houver repositório.
2. Identifique o objetivo da solicitação, os requisitos envolvidos e as dependências.
3. Para tarefas complexas, proponha um plano curto com arquivos afetados, riscos e critérios de aceite. Aguarde aprovação quando houver mudança de escopo, arquitetura, dependências ou ação destrutiva.
4. Implemente somente a etapa solicitada, com alterações pequenas e verificáveis. Preserve alterações existentes da equipe.
5. Execute verificações disponíveis e pertinentes: tipagem, lint, testes e execução do aplicativo quando possível. Não invente comandos; consulte os scripts do projeto.
6. Revise as mudanças e informe resultados reais, falhas, limitações e como reproduzir a validação.
7. Atualize PROGRESS.md após cada tarefa de desenvolvimento autorizada. Atualize outros documentos de contexto somente quando a decisão correspondente estiver aprovada.

Não comece uma implementação completa apenas por receber este arquivo. Aguarde uma tarefa explícita. Se a tarefa for apenas análise, não altere arquivos.

## 9. Testes e critérios de aceite
- Verifique navegação, validação dos formulários e exibição dos registros.
- Verifique consistência entre transações, saldo, categorias, orçamentos, metas e gráficos.
- Cubra casos normais, dados vazios, entradas inválidas e limites relevantes.
- Verifique atualização dos indicadores após alterações de estado.
- Registre falhas e reteste correções. Diferencie testes automatizados, testes manuais e verificações ainda pendentes.
- Não declare uma funcionalidade concluída sem evidência. Se não houver emulador, dispositivo ou ambiente de testes, informe a limitação e forneça passos de validação manual.
- Os critérios acadêmicos específicos de Avaliação de Software serão confirmados com a professora Hinata.

## 10. Git, segurança e permissões
- Não sobrescreva alterações da equipe nem execute comandos destrutivos, como reset --hard ou clean -fd, sem autorização explícita.
- Não faça commits, pushes, publicação, exclusão de arquivos relevantes ou alterações remotas sem solicitação/autorização.
- Não exponha credenciais, tokens, dados pessoais ou segredos; não os inclua em código, logs ou repositório.
- Não contorne permissões do ambiente. Solicite autorização quando necessária.
- Não altere arquivos acadêmicos originais sem pedido específico.

## 11. Coerência acadêmica
O projeto integra Programação para Dispositivos Móveis I, Programação II – POO, Tópicos Avançados em ADS e Avaliação de Software. O código deve permitir que a equipe compreenda e explique suas decisões.

Na futura revisão acadêmica, respeite as orientações já registradas: capa sem nome da faculdade, integrantes em ordem alfabética, revisão das palavras-chave e objetivos específicos, fundamentação teórica distribuída ao longo do texto conforme ABNT, cinco pilares da POO conforme material da disciplina, cronograma Gantt baseado em atividades reais, fundamentação da EAP (tópico 5.1) e exclusão do tópico 5.2 (Dicionário da EAP). Consulte os materiais indicados pelos professores antes de citar. Não invente referências, páginas, testes, resultados ou atividades realizadas. Não remova a seção de interdisciplinaridade por causa da alteração das palavras-chave.

Não execute essas revisões automaticamente; elas são uma etapa separada da implementação.

## 12. Comunicação ao finalizar uma tarefa
Responda em português, de forma objetiva, informando:
- O que foi realizado e por quê.
- Arquivos criados ou modificados.
- Verificações executadas e seus resultados reais.
- Pendências, limitações e decisões que exigem confirmação.
- Próximo passo sugerido, sem executá-lo automaticamente.

Prioridade permanente: entregar o essencial com qualidade, sem aumentar o escopo e sem comprometer a coerência entre o aplicativo e a documentação acadêmica.
