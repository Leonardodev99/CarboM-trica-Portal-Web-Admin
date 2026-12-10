// Estado da revisão de um ingrediente (valores fixos do contrato)
export const STATUS = [
  { valor: 'pendente', texto: 'Por rever' },
  { valor: 'aprovado', texto: 'Aprovado' },
  { valor: 'rejeitado', texto: 'Rejeitado' },
]

export const nomeStatus = (valor) => STATUS.find((s) => s.valor === valor)?.texto ?? valor
