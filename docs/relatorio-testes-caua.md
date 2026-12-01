# Relatório técnico de testes — Unitários, BDD, Integração, Carga e Segurança

**Responsáveis:** Equipe de Testes (Dev Testes 1 — Unitários/BDD e Cauã — Dev Testes 2 — Integração, Carga e Segurança)  
**Projeto:** Armazém — Gestão e Cálculo de Entregas  
**Data da execução e consolidação:** 30/11/2026  
**Status geral:** **Concluído e validado** — todas as suítes executadas com evidências reais em [docs/evidencias/](evidencias/README.md) e pipelines verdes no GitHub Actions.

---

## 1. Objetivo

Validar o sistema em todos os níveis exigidos pelo projeto:
- **Testes unitários** com Partição de Equivalência (EP), Análise de Valor Limite (BVA), mocks e stubs de repositórios.
- **Testes comportamentais (BDD)** em Gherkin executável com Cucumber cobrindo as 5 User Stories (`US01–US05`), `RN02` e `RN03`.
- **Testes de integração e persistência** exercitando a aplicação Express real (`createApp(db)`) e o SQLite real (`node:sqlite`), sem mocks das camadas internas.
- **Ensaio de carga (K6)** para validar desempenho sob concorrência (`RNF02 < 3 segundos`).
- **Verificações de segurança** automatizadas na API + auditoria `npm audit` + varredura **OWASP ZAP Baseline**.
- **Análise estática e build** (`ESLint`, `TypeScript` e build de produção cliente/servidor).

---

## 2. Arquitetura verificada

- **Frontend:** React 19 + TypeScript, compilado via Vite (`dist/client`) e servido localmente offline.
- **Backend:** Express 5 (`src/server/app.ts` / `src/server/index.ts`), padrão `127.0.0.1:3001`, com **CORS restrito a origens locais** (`localhost:5173`, `127.0.0.1:5173`, `localhost:3001`, `127.0.0.1:3001`, configurável via `CORS_ORIGINS`).
- **Banco:** SQLite nativo via `node:sqlite` (`DatabaseSync`), inicializado em `src/server/db/database.ts` com modo `WAL` e restrições `CHECK (... > 0)`.
- **Camadas:** rotas → serviços → domínio puro / repositórios → SQLite.
- **Domínio:** funções puras de cálculo e validação isoladas em `src/domain/` (`RNF06`).
- **Precisão:** `decimal.js`, com arredondamento matemático padrão `ROUND_HALF_UP` para 2 casas decimais (`RF09`, `RNF04`).

### Rotas da API verificadas

| Método | Rota | Finalidade |
|---|---|---|
| GET | `/api/health` | Saúde da API |
| GET | `/api/vehicles` | Listar veículos |
| GET | `/api/vehicles/:id` | Consultar veículo |
| POST | `/api/vehicles` | Cadastrar veículo |
| PUT | `/api/vehicles/:id` | Editar veículo |
| DELETE | `/api/vehicles/:id` | Excluir veículo |
| GET | `/api/products` | Listar produtos (`Areia` e `Brita`) |
| GET | `/api/products/:id` | Consultar produto |
| PATCH | `/api/products/:id/price` | Atualizar preço por m³ |
| PUT | `/api/products/:id` | Atualizar preço por m³ |
| POST | `/api/calculations/volume` | Calcular volume do baú |
| POST | `/api/calculations/full-load` | Orçar carga completa |
| POST | `/api/calculations/simulate` | Simular compra por valor desejado |

---

## 3. Estratégia e ferramentas

- **Runner unitário, integração e segurança:** `node:test`, `node:assert/strict` e `tsx` (Node.js `>= 22.13.0`, validado em Node 24).
- **BDD:** `@cucumber/cucumber` executando arquivos `.feature` em português (`# language: pt`) em `tests/bdd/features/`.
- **Análise estática:** `eslint` + `typescript-eslint` (`eslint.config.js`), com regras contra `.skip`/`.only`, exigência de asserção em todo teste e isolamento arquitetural entre `domain`, `utils`, `server` e `client`.
- **Carga:** K6 (`tests/non-functional/load.js`), executado em CI contra o servidor compilado.
- **Segurança:** testes automatizados (`tests/non-functional/security.test.ts`), `npm audit --audit-level=high` e **OWASP ZAP Baseline** (`zaproxy/action-baseline@v0.15.0`).

---

## 4. Resumo consolidado das execuções reais

| Verificação | Comando / Ferramenta | Resultado real | Evidência |
| :--- | :--- | :--- | :--- |
| Análise estática (Lint) | `npm run lint` | **Aprovado** (0 erros, 0 avisos) | [lint.txt](evidencias/lint.txt) |
| Tipagem estática | `npm run typecheck` | **Aprovado** (0 erros) | [typecheck.txt](evidencias/typecheck.txt) |
| Build de produção | `npm run build` | **Aprovado** (`dist/client` + `dist/server`) | [build.txt](evidencias/build.txt) |
| Testes unitários (EP, BVA, mocks/stubs, CORS) | `npm run test:unit` | **20/20 aprovados** | [npm-test.txt](evidencias/npm-test.txt) |
| Cenários BDD (Gherkin / Cucumber) | `npm run test:bdd` | **9/9 cenários (47/47 steps) aprovados** | [bdd.txt](evidencias/bdd.txt) |
| Testes de integração e persistência | `npm run test:integration` | **17/17 aprovados** | [npm-test.txt](evidencias/npm-test.txt) |
| Testes de segurança da API | `npm run test:security` | **6/6 aprovados** | [npm-test.txt](evidencias/npm-test.txt) |
| **Total `npm test` + cobertura** | `npm run test:coverage` | **43/43 aprovados — 98,02% de linhas** | [coverage.txt](evidencias/coverage.txt) |
| Auditoria de dependências | `npm audit --audit-level=high` | **0 vulnerabilidades** | CI GitHub Actions |
| Teste de carga K6 (10 VUs / 30s) | `k6 run tests/non-functional/load.js` | **8.077 reqs, 0% falha, `p(95) = 15,76 ms`** | [k6-summary.json](evidencias/k6-summary.json) |
| Varredura OWASP ZAP Baseline | `zaproxy/action-baseline@v0.15.0` | **0 High**, 2 Medium, 6 Low, 2 Info | [zap-baseline.html](evidencias/zap-baseline.html) |

---

## 5. Detalhamento — Dev Testes 1 (Unitários, Mocks/Stubs, EP/BVA e BDD)

### 5.1 Testes unitários (`tests/unit/` — 20/20 aprovados)

| Arquivo | Técnicas aplicadas | O que valida | Situação |
| :--- | :--- | :--- | :--- |
| `tests/unit/domain.validators.test.ts` | Partição de Equivalência (EP) e Análise de Valor Limite (BVA) | Fronteiras `-0,0001`, `0`, `0,0001`, `NaN`, `Infinity`, nulos, tipos inválidos e `trim` de nomes (`RN02`) | **Aprovado (6/6)** |
| `tests/unit/domain.calculations.test.ts` | EP, BVA e precisão decimal (`RNF04`) | Volume `US03`, orçamento `US04` (`R$ 1.409,50`), erro IEEE 754 (`1.15 × 100`), precisão intermediária (`1.11³`), fronteira exata `100,00%` vs `100,01%` (`RN03`) | **Aprovado (7/7)** |
| `tests/unit/utils.formatters.test.ts` | EP e BVA | `ROUND_HALF_UP`, formatação `pt-BR` com 2 casas (`RF09`) e `parseDecimalInput` | **Aprovado (3/3)** |
| `tests/unit/services.stubs.test.ts` | **Mocks e Stubs** dos repositórios | `VehicleService`, `ProductService` e `CalculationService` isolados do SQLite, validando chamadas e exceções (`NotFoundAppError`, `DomainValidationError`, `ValidationAppError`) | **Aprovado (3/3)** |
| `tests/unit/app.cors.test.ts` | Segurança HTTP | Liberação de origem local (`http://localhost:5173`) e bloqueio de origem externa arbitrária | **Aprovado (1/1)** |

### 5.2 Cenários BDD em Gherkin (`tests/bdd/` — 9/9 cenários, 47/47 steps aprovados)

| Arquivo `.feature` | User Story / Regras | Cenários executados | Situação |
| :--- | :--- | :--- | :--- |
| `us01-veiculos.feature` | US01, RF01, RF02, RN02 | Cadastro bem-sucedido + bloqueio de dimensão inválida | **Aprovado (2/2)** |
| `us02-produtos.feature` | US02, RF03, RF04, RN01, RN02 | Alteração livre de preço da Brita (`R$ 65,50`) + bloqueio de preço `0,00` | **Aprovado (2/2)** |
| `us03-volume.feature` | US03, RF05, RF06 | Volume por veículo cadastrado (`26,40 m³`) + dimensões manuais (`12,00 m³`) | **Aprovado (2/2)** |
| `us04-orcamento-carga.feature` | US04, RF07, RF08, RF09, RNF04 | Carga cheia de Areia (`R$ 1.409,50`, alinhado a `ROUND_HALF_UP`) | **Aprovado (1/1)** |
| `us05-simulacao-valor.feature` | US05, RF10, RN03 | Compra parcial (`10,00 m³`, `37,88%`) + alerta bloqueante (`37,46 m³`, `141,89%`) | **Aprovado (2/2)** |

---

## 6. Detalhamento — Dev Testes 2 (Integração, Persistência, Carga e Segurança)

### 6.1 Casos de integração e persistência (`tests/integration/` — 17/17 aprovados)

| Código | Cenário | Arquivo | Situação |
|---|---|---|---|
| INT01 | Cadastrar veículo | `vehicle.integration.test.ts` | **Aprovado** |
| INT02 | Consultar veículos e detalhe | `vehicle.integration.test.ts` | **Aprovado** |
| INT03 | Editar dimensões | `vehicle.integration.test.ts` | **Aprovado** |
| INT04 | Excluir veículo e confirmar remoção | `vehicle.integration.test.ts` | **Aprovado** |
| INT05 | Atualizar preço da areia | `product.integration.test.ts` | **Aprovado** |
| INT06 | Atualizar preço da brita sem afetar areia | `product.integration.test.ts` | **Aprovado** |
| INT07 | Selecionar veículo e recuperar dimensões | `calculation.integration.test.ts` | **Aprovado** |
| INT08 | Calcular volume | `calculation.integration.test.ts` | **Aprovado** |
| INT09 | Calcular orçamento de carga completa | `calculation.integration.test.ts` | **Aprovado** |
| INT10 | Calcular compra parcial e ocupação | `calculation.integration.test.ts` | **Aprovado** |
| INT11 | Rejeitar dimensões e preços inválidos | `vehicle.integration.test.ts`, `product.integration.test.ts` | **Aprovado** |
| INT12 | Identificar carga acima da capacidade | `calculation.integration.test.ts` | **Aprovado** |
| INT-PERSIST-01 | Persistência após fechar e reabrir SQLite | `persistence.integration.test.ts` | **Aprovado** |
| INT-PERSIST-02 | Seed idempotente sem sobrescrever preço alterado | `persistence.integration.test.ts` | **Aprovado** |

### 6.2 Cobertura de código medida (`npm run test:coverage`)

O comando aplica gate automático `--test-coverage-lines=70` (meta mínima de 70% obrigatória no projeto e no CI):

| Módulo | Linhas | Branches | Funções |
| :--- | ---: | ---: | ---: |
| `src/domain/calculations.ts` | 100,00% | 100,00% | 100,00% |
| `src/domain/validators.ts` | 100,00% | 100,00% | 100,00% |
| `src/utils/formatters.ts` | 100,00% | 96,30% | 100,00% |
| `src/server/db/database.ts` | 100,00% | 85,71% | 100,00% |
| `src/server/services/vehicleService.ts` | 100,00% | 100,00% | 100,00% |
| `src/server/services/productService.ts` | 100,00% | 100,00% | 100,00% |
| `src/server/services/calculationService.ts` | 97,76% | 97,06% | 100,00% |
| `src/server/app.ts` | 93,80% | 81,82% | 80,00% |
| **Total geral medido (`all files`)** | **98,02%** | **93,96%** | **97,32%** |

Evidência completa: [docs/evidencias/coverage.txt](evidencias/coverage.txt).

### 6.3 Resultados reais do teste de carga — K6

Executado via pipeline GitHub Actions (`CI — Build, Testes e Carga`, execução `#46561475659`) com `tests/non-functional/load.js` (10 usuários virtuais constantes por 30 segundos contra o servidor compilado com SQLite real):

| Métrica | Meta | Resultado real medido | Status |
| :--- | :--- | :--- | :--- |
| Iterações concluídas | — | `1.346` (`44,68 iter/s`) | Concluído |
| Requisições HTTP totais | — | `8.077` (`268,09 req/s`) | Concluído |
| Checks funcionais K6 | 100% | `10.769 / 10.769` (`100,00%`, `0` falhas) | **Aprovado** |
| Taxa de falha (`http_req_failed`) | `< 5%` | **`0,00%`** (`0` falhas em 8.077 reqs) | **Aprovado** |
| Duração mediana (`med`) | `< 3.000 ms` | `1,77 ms` | **Aprovado** |
| Duração média (`avg`) | `< 3.000 ms` | `3,83 ms` | **Aprovado** |
| Duração `p(95)` (`RNF02`) | `< 3.000 ms` | **`15,76 ms`** | **Aprovado** |
| Duração máxima (`max`) | `< 3.000 ms` | `172,16 ms` | **Aprovado** |

Evidências completas: [docs/evidencias/k6-summary.json](evidencias/k6-summary.json) e [docs/evidencias/k6-output.txt](evidencias/k6-output.txt).

### 6.4 Resultados reais de segurança — API + OWASP ZAP Baseline

1. **Testes automatizados de segurança (`tests/non-functional/security.test.ts` — 6/6 aprovados + `app.cors.test.ts`):**
   - `SEC01` (SQL injection parametrizado), `SEC02` (entradas inválidas), `SEC03` (JSON malformado), `SEC04` (injeção em ID), `SEC05` (XSS armazenado como texto), `SEC06` (404 sem stack trace) e restrição de CORS para origens locais.
2. **Auditoria de dependências (`npm audit --audit-level=high`):** `0 vulnerabilities`.
3. **Varredura OWASP ZAP Baseline** (executada via GitHub Actions `Segurança — Auditoria e OWASP ZAP`, execução `#46561475651`, alvo `http://127.0.0.1:3001`):

| Severidade | Quantidade | Achados observados |
| :--- | ---: | :--- |
| **High (Alto)** | **0** | Nenhuma vulnerabilidade crítica ou alta encontrada |
| **Medium (Médio)** | **2** | Ausência de cabeçalhos `Content-Security-Policy` e `X-Frame-Options` (Anti-clickjacking) |
| **Low (Baixo)** | **6** | Cabeçalhos ausentes (`X-Content-Type-Options`, `Permissions-Policy`, `COEP`, `COOP`, `CORP`) e exposição de `X-Powered-By` do Express |
| **Informational** | **2** | Detecção de *Modern Web Application* e *Storable but Non-Cacheable Content* |

Evidências completas: [docs/evidencias/zap-baseline.html](evidencias/zap-baseline.html), [docs/evidencias/zap-baseline.json](evidencias/zap-baseline.json) e [docs/evidencias/zap-baseline.md](evidencias/zap-baseline.md).

---

## 7. Precisão e alinhamento da US04

Na elicitação original (`docs/Elicitação de Requisitos.pdf`, pág. 7):
- Volume: `6,00 × 2,20 × 2,00 = 26,40 m³`.
- Preço da Areia: `R$ 53,39/m³`.
- Multiplicação exata: `26,40 × 53,39 = 1.409,496`.

Seguindo o `RNF04` (*"arredondamento matemático preciso para garantir exatidão nas 2 casas decimais"* — `ROUND_HALF_UP`), o valor matematicamente correto é **R$ 1.409,50** (alinhado com a própria `US05`, que arredonda `37,8787%` para `37,88%`). Os cenários unitários, de integração e o arquivo BDD `tests/bdd/features/us04-orcamento-carga.feature` adotam e documentam explicitamente **R$ 1.409,50**.

---

## 8. Conclusão

Todas as camadas da aplicação — domínio puro, utilitários, serviços, repositórios, API REST, banco SQLite local e interface offline — foram verificadas com evidências reais e reproduzíveis:
- **43/43 testes automatizados** (`npm test`) e **9/9 cenários BDD Gherkin** (`npm run test:bdd`) aprovados.
- **98,02% de cobertura de linhas**, superando com folga a meta mínima de 70%.
- **0 erros** em ESLint (`npm run lint`), TypeScript (`npm run typecheck`), build (`npm run build`) e `npm audit`.
- **K6 aprovado** com `0%` de falhas e `p(95) = 15,76 ms` (muito abaixo da meta de `3.000 ms` do `RNF02`).
- **OWASP ZAP Baseline** concluído com **0 vulnerabilidades críticas ou altas**, com todos os relatórios preservados em `docs/evidencias/`.
