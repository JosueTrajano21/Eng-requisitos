# language: pt
Funcionalidade: US05 — Orçamento Personalizado por Valor com Seleção de Produto
  Como cliente do armazém
  Quero informar quanto desejo gastar em dinheiro para um produto específico
  Para saber o volume adquirido e o percentual de espaço ocupado no baú

  Cenário: Cálculo do volume e ocupação por valor parcial dentro da capacidade
    Dado que o banco de dados local do armazém está inicializado
    E existe o veículo "Caminhão 1" cadastrado com comprimento "6,00", largura "2,20" e altura "2,00"
    E o produto "Areia" possui preço unitário de "53,39" por metro cúbico
    Quando simulo uma compra no valor de "533,90" reais de "Areia" para o veículo "Caminhão 1"
    Então o volume correspondente deve ser "10,00 m³"
    E o percentual de utilização do baú deve ser "37,88%"
    E não deve haver alerta bloqueante de capacidade

  Cenário: Alerta bloqueante quando o valor excede a capacidade física do baú (RN03)
    Dado que o banco de dados local do armazém está inicializado
    E existe o veículo "Caminhão 1" cadastrado com comprimento "6,00", largura "2,20" e altura "2,00"
    E o produto "Areia" possui preço unitário de "53,39" por metro cúbico
    Quando simulo uma compra no valor de "2000,00" reais de "Areia" para o veículo "Caminhão 1"
    Então o volume correspondente deve ser "37,46 m³"
    E o percentual de utilização do baú deve ser "141,89%"
    E deve ser exibido alerta bloqueante informando excesso de capacidade do baú
