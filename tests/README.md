# Suíte de testes — Armazém Entregas

A suíte automatizada cobre **testes unitários**, **cenários BDD (Gherkin/Cucumber)**, **integração da API e persistência SQLite**, **segurança básica** e **carga com K6**.

- **Testes unitários (`tests/unit/`):** usam `node:test` + `node:assert/strict` com `tsx`, aplicando Partição de Equivalência (EP), Análise de Valor Limite (BVA) em `src/domain` e `src/utils`, além de mocks e stubs dos repositórios para testar `VehicleService`, `ProductService` e `CalculationService` isoladamente e a restrição de CORS em `app.ts`.
- **Cenários BDD (`tests/bdd/`):** 5 arquivos `.feature` em português (`# language: pt`) contemplando US01–US05, RN02 e RN03, executados com `@cucumber/cucumber`.
- **Testes de integração e segurança (`tests/integration/` e `tests/non-functional/security.test.ts`):** fazem chamadas HTTP reais a uma instância Express (`createApp(db)`) e utilizam SQLite real (`node:sqlite`), isolado em memória ou em diretório temporário, sem mocks das camadas internas.
- **Teste de carga (`tests/non-functional/load.js`):** script K6 com 10 VUs por 30s validando `p(95) < 3000ms` (RNF02) e taxa de falha `< 5%`.

## Executar

```bash
npm install
npm run lint
npm run typecheck
npm test
npm run test:unit
npm run test:bdd
npm run test:integration
npm run test:security
npm run test:coverage
```

Para testes de carga, com a API em execução:

```bash
npm run dev:server
# em outro terminal
k6 run tests/non-functional/load.js
```

O endereço pode ser alterado com `BASE_URL=http://host:porta`.
