# language: pt
Funcionalidade: US02 — Atualização Livre de Preços de Produtos
  Como usuário do sistema
  Quero modificar o preço por metro cúbico de um produto cadastrado
  Para refletir reajustes comerciais sem restrição de login

  Cenário: Alteração bem-sucedida do preço da Brita sem autenticação
    Dado que o banco de dados local do armazém está inicializado
    Quando altero o preço por m³ do produto "Brita" para "65,50"
    Então o preço unitário de "Brita" deve ser atualizado para "R$ 65,50"

  Cenário: Bloqueio ao informar preço menor ou igual a zero (RN02)
    Dado que o banco de dados local do armazém está inicializado
    Quando tento alterar o preço por m³ do produto "Areia" para "0,00"
    Então a operação deve ser bloqueada por validação RN02
