# Documento de Visão, Requisitos e Qualidade de Software (BDD)

**Projeto:** Aplicação Web para otimização de decisões em entregas de pequenos armazéns  
**Repositório oficial:** https://github.com/JosueTrajano21/Eng-requisitos  
**Versão em PDF:** [Documento_de_Requisitos_e_Qualidade_de_Software_v2.pdf](Documento_de_Requisitos_e_Qualidade_de_Software_v2.pdf)

---

## 1. Visão do Produto

### 1.1. Identificação dos Membros e Papéis da Equipe

A equipe é composta por **4 integrantes**, distribuídos entre os 6 papéis técnicos e de gestão necessários para o ciclo de desenvolvimento e garantia de qualidade (SQA):

| Integrante | Papéis Atribuídos | Principais Responsabilidades no Projeto |
| :--- | :--- | :--- |
| **Lucas Matheus Gomes da Silva** | • Product Owner (PO) & Requisitos | Elicitação com stakeholders, escrita de User Stories e gestão do Backlog MoSCoW. |
| **Pedro Gustavo Vaz dos Santos** | • Líder de SQA & Arquiteto | Mapeamento ISO/IEC 25010, métricas de qualidade e arquitetura testável. |
| **Cauã Henrique França Amorim** | • Dev Testes 1 (Unitários & BDD)<br>• Dev Testes 2 (Integração & Carga) | Implementação dos testes unitários, automação de cenários Gherkin e mocks. Automação de testes de API/banco e testes não funcionais (K6/OWASP ZAP). |
| **Josué Felipe Trajano da Silva** | • Desenvolvedor Full Stack<br>• Engenheiro DevOps & CI/CD | Desenvolvimento dos módulos centrais, lógica de negócios e refatoração de código. Repositório Git, pipeline GitHub Actions (linter + testes + badges) e suporte de IA. |

### 1.2. Problema e Solução

- **Problema:** Em um pequeno armazém de materiais de construção, a forma como é decidida a entrega para determinado pedido é baseada na experiência que o dono e os funcionários adquiriram ao longo dos anos; às vezes isso leva a decisões pouco estratégicas sobre como e quando realizar determinada entrega.
- **Solução:** Desenvolver uma aplicação web simples, acessível e de execução 100% local no computador do armazém, com um banco de dados local para armazenar informações dos produtos e dos veículos, calculando instantaneamente o volume de carga dos veículos, o valor do orçamento e quanto do espaço está sendo utilizado.

---

## 2. Requisitos & Priorização MoSCoW

- **Must have (M):** Requisito obrigatório e essencial para a entrega mínima viável (MVP).
- **Should have (S):** Requisito importante e desejável, que agrega alto valor operacional.
- **Could have (C):** Requisito desejável caso haja tempo hábil, sem impacto crítico imediato.
- **Won't have (W):** Fora do escopo da versão atual.

*(O questionário básico e a entrevista de aprofundamento completos encontram-se na íntegra em [Documento_de_Requisitos_e_Qualidade_de_Software_v2.pdf](Documento_de_Requisitos_e_Qualidade_de_Software_v2.pdf) e no arquivo original [Elicitação de Requisitos.pdf](Elicita%C3%A7%C3%A3o%20de%20Requisitos.pdf).)*

### 2.1. Requisitos Funcionais (RFs)

| ID | Descrição do Requisito Funcional | Prioridade |
| :--- | :--- | :--- |
| **RF01** | Fornecer banco de dados local para persistir o cadastro de veículos contendo nome, comprimento, largura e altura. | **Must have** |
| **RF02** | Permitir listagem, adição, edição e remoção de veículos na base local sem autenticação. | **Must have** |
| **RF03** | Manter tabela local de produtos contemplando areia e brita. | **Should have** |
| **RF04** | Permitir que qualquer usuário modifique o preço por metro cúbico (m³) de qualquer produto cadastrado. | **Should have** |
| **RF05** | Permitir selecionar um veículo pré-cadastrado ou inserir dimensões manuais de um paralelepípedo retângulo. | **Should have** |
| **RF06** | Calcular o volume total do baú em metros cúbicos (m³) com base nas dimensões selecionadas ou informadas. | **Must have** |
| **RF07** | Permitir selecionar o produto desejado para o cálculo do orçamento a partir da lista cadastrada. | **Must have** |
| **RF08** | Calcular o valor total da carga multiplicando o volume total do baú pelo preço unitário atualizado do produto. | **Must have** |
| **RF09** | Exibir todos os resultados numéricos e financeiros formatados exatamente com 2 casas decimais. | **Must have** |
| **RF10** | Solicitar valor em dinheiro desejado pelo cliente, calculando volume correspondente e percentual de utilização do baú. | **Must have** |

### 2.2. Requisitos Não Funcionais (RNFs)

| ID | Categoria | Descrição | Prioridade |
| :--- | :--- | :--- | :--- |
| **RNF01** | Persistência Local | Banco local (SQLite) garantindo integridade após fechar o navegador ou reiniciar a aplicação. | **Must have** |
| **RNF02** | Desempenho | Leitura, escrita e recálculo dos orçamentos em menos de 3 segundos. | **Must have** |
| **RNF03** | Usabilidade | Interface simples e acessível para pessoas com pouca familiaridade com tecnologia. | **Must have** |
| **RNF04** | Confiabilidade / Precisão | Arredondamento matemático preciso (`ROUND_HALF_UP`) garantindo exatidão nas 2 casas decimais. | **Must have** |
| **RNF05** | Disponibilidade | Operação 100% local no computador do armazém, sem depender de acesso externo. | **Must have** |
| **RNF06** | Manutenibilidade | Módulo de cálculo isolado em funções puras testáveis unitariamente. | **Should have** |

### 2.3. Regras de Negócio (RNs)

| ID | Regra | Requisitos Relacionados |
| :--- | :--- | :--- |
| **RN01** | Sem autenticação de usuários; alterações de veículos e preços são de livre acesso e efeito imediato. | RF02, RF04 |
| **RN02** | Dimensões dos veículos e preços por m³ estritamente maiores que zero (`> 0`); nulos ou negativos geram alerta bloqueante. | RF01, RF04, RF05 |
| **RN03** | Quando o volume correspondente ao valor informado ultrapassar a capacidade máxima do baú, emitir alerta bloqueante de excesso de capacidade física. | RF10 |

---

## 3. Cenários BDD (Gherkin)

Os 5 cenários de aceitação (`US01–US05`, mais cenários negativos de `RN02` e bloqueio de `RN03`) estão automatizados com `@cucumber/cucumber` em `tests/bdd/features/`:
- [us01-veiculos.feature](../tests/bdd/features/us01-veiculos.feature)
- [us02-produtos.feature](../tests/bdd/features/us02-produtos.feature)
- [us03-volume.feature](../tests/bdd/features/us03-volume.feature)
- [us04-orcamento-carga.feature](../tests/bdd/features/us04-orcamento-carga.feature) *(alinhado para `R$ 1.409,50` por arredondamento `ROUND_HALF_UP` do `RNF04`)*
- [us05-simulacao-valor.feature](../tests/bdd/features/us05-simulacao-valor.feature)

---

## 4. Modelo ISO/IEC 25010

| Característica (prioridade) | Requisitos | Meta mensurável | Medição / Evidência real |
| :--- | :--- | :--- | :--- |
| **Adequação Funcional** (Alta) | RF01–RF10, RN01–RN03, RNF04 | 100% dos cenários Gherkin das 5 USs passando; 100% dos RFs Must testados; erro de cálculo = 0,00 em EP/BVA. | Cucumber (9/9 cenários) + `node:test` (43/43 testes); [bdd.txt](evidencias/bdd.txt), [npm-test.txt](evidencias/npm-test.txt). |
| **Confiabilidade** (Alta) | RNF01, RNF05 | 100% dos registros sobrevivem a reinício; 0 HTTP 500 em entradas inválidas; seed idempotente. | `INT-PERSIST-01/02` com SQLite em arquivo temporário + reinício real do servidor. |
| **Eficiência de Desempenho** (Alta) | RNF02 | `< 3 s` (meta interna `p95 <= 300 ms` e erro `< 5%` com 10 VUs por 30 s). | K6 no CI: **`p(95) = 15,76 ms`**, **`0,00%` erro** em 8.077 reqs ([k6-summary.json](evidencias/k6-summary.json)). |
| **Usabilidade** (Alta) | RNF03 | 100% dos erros em pt-BR junto ao campo; 4 telas sem login; responsivo desktop e mobile (`375px`). | Inspeção visual em navegador (desktop e mobile) + alertas acessíveis. |
| **Segurança** (Média) | RN01 (sem login, risco aceito) | 0 vulnerabilidades High/Critical (`npm audit`); 0 alertas High no ZAP; 100% SQL parametrizado; `127.0.0.1`; CORS restrito. | `npm audit` (0 vulns), ZAP Baseline (0 High em [zap-baseline.html](evidencias/zap-baseline.html)), `SEC01–SEC06` e `app.cors.test.ts`. |
| **Manutenibilidade** (Alta) | RNF06 | Domínio/utils sem imports de Express/React/SQLite; cobertura `>= 70%` global (`>= 90%` em domínio/utils); 0 erros lint/TS. | ESLint 9 + TypeScript `strict` + cobertura **`98,02%`** global (`100%` em domínio/utils — [coverage.txt](evidencias/coverage.txt)). |
| **Compatibilidade / Portabilidade** (Baixa) | Execução local | Suíte verde em Windows e Ubuntu; Node.js `>= 22.13.0`; porta configurável via `PORT`. | Execução local Windows + GitHub Actions `ubuntu-latest`. |

---

## 5. Arquitetura e Resultados Consolidados

Arquitetura Full Stack local em camadas (`/src`): `src/client/` (React 19 + Vite offline) → `src/server/` (Express 5 + SQLite `node:sqlite` WAL) → `src/domain/` e `src/utils/` (núcleo puro com `decimal.js`). Detalhamento completo dos resultados em [relatorio-testes-caua.md](relatorio-testes-caua.md) e [evidencias/README.md](evidencias/README.md).

---

## 6. Teste Não Funcional e Uso de IA

### 6.1. Testes não funcionais

- **Desempenho (K6):** `8.077` requisições (`268,09 req/s`), `10.769/10.769` checks aprovados (`100%`), `0,00%` de falhas e `p(95) = 15,76 ms` ([k6-summary.json](evidencias/k6-summary.json), [k6-output.txt](evidencias/k6-output.txt)).
- **Segurança (`npm audit` + OWASP ZAP Baseline):** `0` vulnerabilidades no `npm audit`; `0` alertas *High*, `2` *Medium* (`CSP` e Anti-clickjacking), `6` *Low* e `2` *Informational* ([zap-baseline.html](evidencias/zap-baseline.html), [zap-baseline.json](evidencias/zap-baseline.json), [zap-baseline.md](evidencias/zap-baseline.md)).

### 6.2. Relatório de uso de IA

A equipe registrou integralmente qualquer utilização de ferramentas de Inteligência Artificial durante o projeto, conforme orientação acadêmica. Todo artefato apoiado por IA foi revisado pelos integrantes e validado por meio de execuções reais locais e nas pipelines do GitHub Actions.

| Integrante / Papel | Ferramenta de IA | Tarefas com apoio da IA | Verificação humana e automatizada |
| :--- | :--- | :--- | :--- |
| **Pedro Gustavo Vaz dos Santos** (Líder de SQA & Arquiteto) | Claude (Anthropic) | Rascunho da matriz ISO/IEC 25010, definição das metas numéricas e *quality gates*, inspeção de código (achados de arredondamento da US04, CORS aberto e limites de validação), sugestão de casos EP/BVA e diagnóstico de arquitetura testável. | Revisão das metas frente ao escopo do projeto, conferência dos achados diretamente no código-fonte e alinhamento com a equipe. |
| **Josué Felipe Trajano da Silva** (Full Stack & DevOps/CI/CD) | Antigravity (Google / Gemini) | Apoio na implementação modular Full Stack (`src/domain`, `src/utils`, `src/server`, `src/client`), restrição de CORS, correção de responsividade mobile, configuração do ESLint (`eslint.config.js`), pipelines GitHub Actions (`ci.yml` e `security.yml`), integração Git e consolidação de evidências. | Verificação funcional e visual no navegador (desktop e mobile), `npm run lint`, `npm run typecheck`, `npm run build`, pipelines verdes no GitHub Actions e conferência literal dos logs em `docs/evidencias/`. |
| **Cauã Henrique França Amorim** (Dev Testes 1 & Dev Testes 2) | ChatGPT (OpenAI) | Apoio na estruturação da suíte de testes de integração da API (`INT01–INT12`), persistência SQLite (`INT-PERSIST-01/02`), segurança básica (`SEC01–SEC06`), script de carga K6 (`tests/non-functional/load.js`), testes unitários (EP/BVA, mocks/stubs), cenários BDD em Gherkin e redação do relatório técnico de testes. | Execução real de `npm test` (43/43 aprovados), `npm run test:bdd` (9/9 cenários, 47/47 steps), `npm run test:coverage` (98,02% linhas), K6 (`p95 = 15,76 ms`, 0% falhas) e OWASP ZAP Baseline (0 alertas High). |
| **Lucas Matheus Gomes da Silva** (PO & Requisitos) | Não utilizou IA | Elicitação com stakeholders, questionário básico, entrevista de aprofundamento, catálogo de requisitos, priorização MoSCoW e redação das User Stories realizados sem apoio de ferramentas de IA. | Revisão dos requisitos e critérios de aceitação em conjunto com toda a equipe. |

**Limitações e transparência:** as ferramentas de IA atuaram exclusivamente como apoio de produtividade, revisão e estruturação técnica. Todas as decisões de negócio (incluindo a manutenção de `RN02 > 0` e o alinhamento da US04 para `R$ 1.409,50` conforme o `RNF04`) foram validadas pela equipe. Nenhum resultado de teste, cobertura, desempenho ou segurança foi gerado ou estimado por IA — todas as métricas reportadas vêm diretamente das execuções reais registradas em `docs/evidencias/` e nos artefatos do GitHub Actions.
