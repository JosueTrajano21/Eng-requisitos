# language: pt
# Nota de alinhamento (RNF04): 26,40 * 53,39 = 1.409,496.
# Aplicando arredondamento matemático padrão (ROUND_HALF_UP) para 2 casas decimais,
# o valor exato exibido é "R$ 1.409,50" (corrigido em relação ao exemplo truncado da US04 na elicitação).
Funcionalidade: US04 — Orçamento de Carga Completa por Produto
  Como operador do armazém
  Quero calcular o valor total de uma carga cheia com base no produto escolhido
  Para fornecer o preço final exato formatado com duas casas decimais

  Cenário: Cálculo correto do orçamento de carga cheia para Areia
    Dado que o banco de dados local do armazém está inicializado
    E existe o veículo "Caminhão 1" cadastrado com comprimento "6,00", largura "2,20" e altura "2,00"
    E o produto "Areia" possui preço unitário de "53,39" por metro cúbico
    Quando calculo o orçamento de carga cheia do veículo "Caminhão 1" para o produto "Areia"
    Então o valor total da carga exibido deve ser "R$ 1.409,50"
