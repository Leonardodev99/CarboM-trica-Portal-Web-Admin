// Níveis de confiança da fonte (valores fixos do contrato)
export const NIVEIS = [
  { valor: 'alto', texto: 'Alto' },
  { valor: 'medio', texto: 'Médio' },
  { valor: 'baixo', texto: 'Baixo' },
]

export const nomeNivel = (valor) => NIVEIS.find((n) => n.valor === valor)?.texto ?? valor
