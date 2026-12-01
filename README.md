# Sistema de Gestão e Cálculo de Entregas para Pequenos Armazéns

[![CI — Build, Testes e Carga](https://github.com/JosueTrajano21/Eng-requisitos/actions/workflows/ci.yml/badge.svg)](https://github.com/JosueTrajano21/Eng-requisitos/actions/workflows/ci.yml)
[![Segurança — Auditoria e OWASP ZAP](https://github.com/JosueTrajano21/Eng-requisitos/actions/workflows/security.yml/badge.svg)](https://github.com/JosueTrajano21/Eng-requisitos/actions/workflows/security.yml)

Aplicação web local (offline-first) para otimizar decisões de entrega de materiais de construção (**Areia** e **Brita**) em pequenos armazéns: cadastro de veículos, atualização imediata de preços por metro cúbico (`m³`), cálculo de volume do baú, orçamento de carga cheia e simulação de compra por valor desejado com alerta bloqueante de capacidade física.

---

## Stack Tecnológica

- **Linguagem:** TypeScript (ponta a ponta)
- **Front-end:** React 19 + Vite (interface local offline, sem dependências de CDN)
- **Back-end:** Node.js (`>= 22.5`, recomendado `24`) + Express 5
- **Persistência local:** SQLite nativo (`node:sqlite`, modo WAL)
- **Precisão numérica e financeira:** `decimal.js` (`ROUND_HALF_UP`, 2 casas decimais)
- **CI/CD:** GitHub Actions (build, verificação de tipos, testes, gate de cobertura >= 70%, carga com K6, `npm audit` e varredura OWASP ZAP Baseline)

---

## Estrutura do Repositório

```text
.
├── .github/workflows/   # Pipelines automatizadas de CI/CD e segurança (GitHub Actions)
├── docs/                # Elicitação de requisitos, relatórios técnicos e evidências
├── src/
│   ├── domain/          # Módulo puro e isolado de cálculos e validações (RF06–RF10, RN02, RN03)
│   ├── types/           # Interfaces e contratos compartilhados
│   ├── utils/           # Precisão decimal e formatação pt-BR em 2 casas decimais (RF09, RNF04)
│   ├── server/          # API REST local, serviços, repositórios e banco SQLite
│   └── client/          # Interface React em 4 telas (Dashboard, Veículos, Produtos, Calculadora)
└── tests/               # Suíte automatizada de testes (integração, persistência, carga e segurança)
```

---

## Como Executar Localmente

### Pré-requisitos
- **Node.js `>= 22.5.0`** (recomendado **Node.js 24 LTS**)

### Instalação
```bash
npm install
```

### Modo desenvolvimento (Front-end + API com recarga automática)
```bash
npm run dev
```
- Front-end: `http://localhost:5173`
- API local: `http://127.0.0.1:3001`

### Modo produção local (100% offline em uma única porta)
```bash
npm run build
npm start
```
Acesse `http://127.0.0.1:3001` no navegador.

---

## Comandos de Qualidade e Testes

```bash
npm run typecheck         # Verificação estática TypeScript (front-end, domínio e back-end)
npm run build             # Build de produção (dist/client e dist/server)
npm test                  # Suíte completa de testes automatizados
npm run test:integration  # Testes de integração da API e persistência SQLite
npm run test:security     # Testes de segurança básica da API
npm run test:coverage     # Execução dos testes com relatório de cobertura
```

Para executar o ensaio de carga K6 localmente (com a API rodando em `http://127.0.0.1:3001`):
```bash
k6 run tests/non-functional/load.js
```

---

## Pipelines de CI/CD (GitHub Actions)

1. **[ci.yml](.github/workflows/ci.yml):** executa automaticamente em todo `push` e `pull_request` para `main`:
   - `npm ci`, `npm run typecheck` e `npm run build`
   - Testes de integração, persistência e segurança (`npm run test:integration` e `npm run test:security`)
   - Gate automático de cobertura mínima de linhas (`>= 70%`)
   - Auditoria de vulnerabilidades (`npm audit --audit-level=high`)
   - Upload do artefato de build (`build-dist`)
   - Execução automatizada do teste de carga **K6** (`tests/non-functional/load.js`, meta `p95 < 3000ms`) com publicação do artefato `k6-load-report`
2. **[security.yml](.github/workflows/security.yml):** executa auditoria `npm audit` e varredura **OWASP ZAP Baseline** contra a aplicação local compilada, publicando o relatório oficial em `zap-baseline-report`.
