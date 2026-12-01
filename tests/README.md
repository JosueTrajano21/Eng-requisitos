# Suíte de testes — Dev Testes 2

A suíte usa o test runner nativo `node:test` com `tsx`, já declarado nas dependências do projeto. Essa escolha evita introduzir uma dependência nova (Vitest) sem acesso ao registry durante a preparação do pacote. Os testes fazem chamadas HTTP reais a uma instância Express e utilizam SQLite real, isolado em memória ou em diretório temporário.

## Executar

```bash
npm install
npm test
npm run test:integration
npm run test:security
```

Para testes de carga, com a API em execução:

```bash
npm run dev:server
# em outro terminal
k6 run tests/non-functional/load.js
```

O endereço pode ser alterado com `BASE_URL=http://host:porta`.

Os testes não usam mocks para Express, serviços ou SQLite. O helper apenas inicializa a aplicação em porta efêmera e cria banco isolado.
