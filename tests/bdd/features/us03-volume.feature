# language: pt
Funcionalidade: US03 — Seleção de Veículo e Cálculo Volumétrico
  Como operador do armazém
  Quero selecionar um veículo da frota local ou informar dimensões manuais
  Para calcular o volume total do baú em metros cúbicos

  Cenário: Cálculo de volume baseado em veículo selecionado
    Dado que o banco de dados local do armazém está inicializado
    E existe o veículo "Caminhão 1" cadastrado com comprimento "6,00", largura "2,20" e altura "2,00"
    Quando calculo o volume do baú selecionando o veículo "Caminhão 1"
    Então o volume total do baú calculado deve ser "26,40 m³"

  Cenário: Cálculo de volume com dimensões manuais de um paralelepípedo retângulo
    Dado que o banco de dados local do armazém está inicializado
    Quando calculo o volume do baú manualmente com comprimento "4,00", largura "2,00" e altura "1,50"
    Então o volume total do baú calculado deve ser "12,00 m³"
