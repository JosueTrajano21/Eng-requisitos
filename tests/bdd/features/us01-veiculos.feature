# language: pt
Funcionalidade: US01 — Gestão Local de Frota de Veículos
  Como operador do armazém
  Quero gerenciar o cadastro de veículos e suas dimensões no banco local
  Para agilizar o dimensionamento das cargas

  Cenário: Cadastro de um novo veículo com sucesso
    Dado que o banco de dados local do armazém está inicializado
    Quando cadastro o veículo "Caminhão 1" com comprimento "6,00", largura "2,20" e altura "2,00"
    Então o veículo "Caminhão 1" deve estar armazenado na lista de frotas disponíveis

  Cenário: Bloqueio ao cadastrar veículo com dimensão inválida (RN02)
    Dado que o banco de dados local do armazém está inicializado
    Quando tento cadastrar o veículo "Inválido" com comprimento "-2,00", largura "0,00" e altura "2,00"
    Então a operação deve ser bloqueada por validação RN02
