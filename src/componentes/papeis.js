// Valores fixos do contrato, com o texto que a pessoa vê
export const PAPEIS = [
  { valor: 'usuario', texto: 'Utilizador' },
  { valor: 'nutricionista', texto: 'Nutricionista' },
  { valor: 'admin', texto: 'Administrador' },
]

export const nomePapel = (valor) => PAPEIS.find((p) => p.valor === valor)?.texto ?? valor
