// Estado do alimento (valores fixos do contrato)
export const ESTADOS = [
  { valor: 'cru', texto: 'Cru' },
  { valor: 'cozido', texto: 'Cozido' },
  { valor: 'seco', texto: 'Seco' },
  { valor: 'frito', texto: 'Frito' },
]

export const nomeEstado = (valor) => ESTADOS.find((e) => e.valor === valor)?.texto ?? valor
