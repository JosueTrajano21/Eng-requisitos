# Evidências de execução

Diretório com os logs e relatórios reais, sem edição manual dos resultados, produzidos nas execuções locais e no GitHub Actions.

## Arquivos anexados

| Arquivo | Origem | Resumo do resultado |
| :--- | :--- | :--- |
| [lint.txt](lint.txt) | `npm run lint` (ESLint 9) | 0 erros e 0 avisos |
| [typecheck.txt](typecheck.txt) | `npm run typecheck` (TypeScript) | 0 erros (cliente, domínio e servidor) |
| [build.txt](build.txt) | `npm run build` (Vite + `tsc`) | Build `dist/client` e `dist/server` concluído sem erros |
| [npm-test.txt](npm-test.txt) | `npm test` (`node:test`) | **43/43 testes aprovados** (20 unitários + 17 integração/persistência + 6 segurança) |
| [bdd.txt](bdd.txt) | `npm run test:bdd` (Cucumber) | **9/9 cenários BDD aprovados** (47/47 steps) |
| [coverage.txt](coverage.txt) | `npm run test:coverage` | **98,02% linhas**, **93,96% branches**, **97,32% funções** (gate `>= 70%` aprovado) |
| [k6-summary.json](k6-summary.json) | `k6 run tests/non-functional/load.js` (CI) | **8.077 requisições**, `0%` falhas, `p(95) = 15,76 ms` (`< 3.000 ms`) |
| [k6-output.txt](k6-output.txt) | Saída textual do ensaio K6 (CI) | `10.769/10.769` checks aprovados (`100%`) |
| [zap-baseline.html](zap-baseline.html) | OWASP ZAP Baseline Scan (CI) | **0 alertas High**, 2 Medium, 6 Low, 2 Informational |
| [zap-baseline.json](zap-baseline.json) | OWASP ZAP Baseline Scan (JSON) | Dados estruturados da varredura ZAP |
| [zap-baseline.md](zap-baseline.md) | OWASP ZAP Baseline Scan (Markdown) | Resumo detalhado dos alertas e recomendações ZAP |
