# Relatório técnico de testes — Integração, Carga e Segurança

**Responsável:** Cauã — Dev Testes 2 (Integração e Carga)  
**Projeto:** Armazém — Gestão e Cálculo de Entregas  
**Versão analisada:** `Eng-requisitos-main (1).zip`  
**Data da análise:** 30/11/2026  
**Status geral:** suíte preparada; execução completa pendente de instalação das dependências e validação no ambiente do projeto.

## 1. Objetivo

Validar a integração entre API REST, serviços, repositórios e SQLite; verificar regras de negócio e persistência; preparar ensaio de carga com K6; e executar verificações básicas de segurança alinhadas ao OWASP.

A suíte foi projetada para usar a aplicação Express real e um banco SQLite real, sem mocks das camadas internas.

## 2. Arquitetura encontrada

- **Frontend:** React 19 + TypeScript, servido por Vite durante desenvolvimento.
- **Backend:** Express 5, inicializado em `src/server/index.ts`, por padrão em `127.0.0.1:3001`.
- **Banco:** SQLite nativo via `node:sqlite` (`DatabaseSync`), inicializado em `src/server/db/database.ts`.
- **Camadas:** rotas → serviços → repositórios → SQLite.
- **Domínio:** funções puras de cálculo e validação em `src/domain`.
- **Precisão:** `decimal.js`, com arredondamento `ROUND_HALF_UP`.
- **Proxy de desenvolvimento:** Vite encaminha `/api` para `http://localhost:3001`.

### Rotas efetivamente encontradas

| Método | Rota | Finalidade |
|---|---|---|
| GET | `/api/health` | Saúde da API |
| GET | `/api/vehicles` | Listar veículos |
| GET | `/api/vehicles/:id` | Consultar veículo |
| POST | `/api/vehicles` | Cadastrar veículo |
| PUT | `/api/vehicles/:id` | Editar veículo |
| DELETE | `/api/vehicles/:id` | Excluir veículo |
| GET | `/api/products` | Listar produtos |
| GET | `/api/products/:id` | Consultar produto |
| PATCH | `/api/products/:id/price` | Atualizar preço |
| PUT | `/api/products/:id` | Atualizar preço (rota também existente) |
| POST | `/api/calculations/volume` | Calcular volume |
| POST | `/api/calculations/full-load` | Orçar carga completa |
| POST | `/api/calculations/simulate` | Simular compra por valor |

Não foram inventados endpoints: a tabela foi extraída dos routers registrados em `src/server/app.ts`.

## 3. Estratégia e ferramentas

A suíte usa `node:test`, `node:assert/strict` e `tsx`, já declarado no projeto. A escolha pelo runner nativo foi uma alternativa operacional para não acrescentar Vitest e alterar o lockfile sem acesso ao registry npm durante esta preparação. O Vitest continua sendo uma opção de migração quando a equipe puder instalar e fixar a dependência.

- Cada conjunto de integração inicia uma instância Express em porta efêmera.
- Os testes usam `createDatabase(':memory:')` para isolamento rápido.
- Os testes de persistência usam arquivo SQLite temporário, fecham a conexão e reabrem o arquivo.
- Os dados iniciais de areia e brita são os seeds reais da aplicação.
- O preço da areia é atualizado para R$ 53,39 nos testes de cálculo para corresponder ao cenário da elicitação.

## 4. Casos de teste preparados

| Código | Cenário | Arquivo | Situação |
|---|---|---|---|
| INT01 | Cadastrar veículo | `vehicle.integration.test.ts` | Implementado; execução pendente |
| INT02 | Consultar veículos e detalhe | `vehicle.integration.test.ts` | Implementado; execução pendente |
| INT03 | Editar dimensões | `vehicle.integration.test.ts` | Implementado; execução pendente |
| INT04 | Excluir veículo e confirmar remoção | `vehicle.integration.test.ts` | Implementado; execução pendente |
| INT05 | Atualizar preço da areia | `product.integration.test.ts` | Implementado; execução pendente |
| INT06 | Atualizar preço da brita sem afetar areia | `product.integration.test.ts` | Implementado; execução pendente |
| INT07 | Selecionar veículo e recuperar dimensões | `calculation.integration.test.ts` | Implementado; execução pendente |
| INT08 | Calcular volume | `calculation.integration.test.ts` | Implementado; execução pendente |
| INT09 | Calcular orçamento de carga completa | `calculation.integration.test.ts` | Implementado; execução pendente |
| INT10 | Calcular compra parcial e ocupação | `calculation.integration.test.ts` | Implementado; execução pendente |
| INT11 | Rejeitar dimensões e preços inválidos | `vehicle.integration.test.ts`, `product.integration.test.ts` | Implementado; execução pendente |
| INT12 | Identificar carga acima da capacidade | `calculation.integration.test.ts` | Implementado; execução pendente |

## 4.1. Cobertura mínima de 70%

A meta acadêmica de cobertura mínima de 70% das linhas dos serviços centrais permanece obrigatória para a entrega final. O comando `npm run test:coverage` habilita o relatório experimental de cobertura do runner nativo, mas **não aplica um limite automático de 70%**. A cobertura deve ser medida e o gate configurado pela equipe após escolher o provedor de cobertura/CI (por exemplo, Vitest com provider compatível ou ferramenta equivalente). Não há percentual medido nesta preparação.

## 5. Persistência SQLite

Foram preparados testes que:
1. Criam veículo no banco real.
2. Alteram o preço do produto Areia.
3. Fecham a conexão SQLite.
4. Reabrem o mesmo arquivo.
5. Confirmam que veículo e preço permanecem persistidos.
6. Confirmam que o seed é idempotente e não sobrescreve preço já alterado.

**Situação:** implementado; execução pendente.

## 6. Testes de carga — K6

Arquivo: `tests/non-functional/load.js`.

Configuração proposta:
- 10 usuários virtuais simultâneos.
- Duração de 30 segundos.
- Consultas de veículos e produtos.
- Cadastro de veículos.
- Atualização do preço de Areia.
- Cálculo de carga completa.
- Simulação por valor.

### Limiares experimentais

| Métrica | Meta experimental |
|---|---:|
| Duração p95 | < 3.000 ms |
| Taxa de requisições com falha | < 5% |

O RNF02 documenta operações abaixo de 3 segundos. A meta p95 e a taxa de falhas são critérios experimentais propostos no plano, não requisitos textuais originais.

O teste gera escritas concorrentes em SQLite local. Os resultados dependem do hardware, sistema operacional, modo de execução e armazenamento; não representam capacidade de produção ou usuários distribuídos. O endpoint de cadastro cria registros durante o ensaio, portanto deve ser executado apenas em banco de teste ou dados descartáveis.

**Situação:** script implementado; execução K6 pendente.

## 7. Verificações básicas de segurança

Arquivo: `tests/non-functional/security.test.ts`.

Verificações automatizadas preparadas:
- Tentativa de SQL injection em nome de veículo, verificando persistência literal e continuidade da tabela.
- Payloads nulos, vazios, negativos e com tipo incorreto.
- JSON malformado.
- Tentativa de injeção no parâmetro de identificador.
- Texto semelhante a XSS armazenado como dado (o teste de API não substitui teste de renderização no navegador).
- Rota inexistente e ausência de stack trace na resposta.

### Observações estáticas da implementação

- Os repositórios usam parâmetros SQL (`?`) nas consultas observadas, reduzindo o risco de SQL injection.
- A API valida dimensões, preços e IDs antes de operações sensíveis.
- O middleware de erro evita enviar stack trace ao cliente.
- A aplicação local faz bind em `127.0.0.1` por padrão.
- CORS está habilitado de forma ampla (`cors()`); CORS não é mecanismo de autenticação nem controle de acesso. Como o cliente decidiu não exigir login, isso não é classificado automaticamente como falha de autenticação. Convém manter a API acessível apenas na interface local e avaliar restrição de origem caso o cenário de implantação mude.
- O sistema não implementa autenticação, conforme decisão de escopo do cliente; a ausência não foi contabilizada como vulnerabilidade.

**OWASP ZAP:** ainda não executado. O relatório de varredura, severidades e evidências ZAP devem ser adicionados após executar a ferramenta contra uma instância de teste. Não há achados ZAP confirmados nesta versão do relatório.

## 8. Precisão e divergência de requisito

A elicitação fornece:
- Volume: `6,00 × 2,20 × 2,00 = 26,40 m³`.
- Preço de referência da areia: R$ 53,39/m³.
- Valor parcial: R$ 533,90.
- Volume parcial: 10,00 m³.
- Ocupação: 37,88%.

A multiplicação da carga cheia é `26,40 × 53,39 = 1.409,496`. Com arredondamento `ROUND_HALF_UP` para duas casas, o valor calculado é **R$ 1.409,50**, enquanto a elicitação registra **R$ 1.409,49**. O teste valida o resultado da implementação e mantém a divergência documentada para decisão do responsável pelo requisito; não altera o requisito silenciosamente.

## 9. Resultados e falhas encontradas

**Resultados executados:** nenhum resultado de execução automatizada foi confirmado nesta preparação.

**Bloqueio do ambiente:** a instalação de dependências não foi concluída. A tentativa de acessar o registry npm retornou `EAI_AGAIN` (falha de resolução DNS); a tentativa offline retornou `ENOTCACHED` para um pacote do lockfile. Como o ZIP não contém `node_modules`, não foi possível executar Vitest/runner, build, K6 ou ZAP neste ambiente.

**Não declarar os casos como aprovados** até executar no computador da equipe e anexar os logs reais.

## 10. Evidências necessárias

Salvar as saídas reais, sem editar os resultados:
- `npm test` — suíte automatizada.
- `npm run typecheck` — verificação TypeScript.
- `npm run build` — builds cliente e servidor.
- `k6 run tests/non-functional/load.js` — relatório de carga.
- OWASP ZAP baseline — relatório HTML/JSON e alertas.

Sugestão de diretório para anexos: `docs/evidencias/`. Não foram criadas evidências fictícias.

## 11. Comandos de execução

```bash
npm install
npm test
npm run test:integration
npm run test:security
npm run typecheck
npm run build
```

Em outro terminal, iniciar a API e executar carga:

```bash
npm run dev:server
k6 run tests/non-functional/load.js
```

ZAP baseline, com Docker disponível:

```bash
docker run --rm -t --network host \
  ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t http://127.0.0.1:3001
```

Em Windows, `--network host` pode não funcionar como no Linux; nesse caso, configurar a rede/host Docker conforme o ambiente.

## 12. Conclusão

A arquitetura atual permite testes de integração reais sem alterar a implementação Full Stack: `createApp(db)` recebe uma conexão SQLite, o que possibilita montar uma API isolada e exercitar as rotas, serviços, repositórios e banco de dados reais.

Os testes de integração, persistência e segurança básica foram preparados com base nos endpoints e contratos encontrados no código. O script K6 também usa as rotas verificadas. A entrega permanece **parcial até execução no ambiente da equipe**, geração de evidências e varredura ZAP. Nenhum teste é apresentado como aprovado sem execução.
