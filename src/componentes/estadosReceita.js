// Separadores da fila de moderação
export const SEPARADORES_MOD = [
  { valor: 'denunciadas', texto: 'Denunciadas', ordem: 'Com mais denúncias abertas primeiro.' },
  { valor: 'ocultadas', texto: 'Ocultadas', ordem: 'Ocultadas há menos tempo primeiro.' },
  { valor: 'revisao_pedida', texto: 'Revisão pedida', ordem: 'Pedidos mais antigos primeiro.' },
  { valor: 'publicas', texto: 'Públicas', ordem: 'Criadas há menos tempo primeiro.' },
]

export const data = (d) => new Date(d).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric' })

export const textoDenuncias = (n) => `${n} ${n === 1 ? 'denúncia aberta' : 'denúncias abertas'}`

// Separador onde a receita aparece
export function separadorDe(r) {
  if (r.publica) return r.denuncias_abertas > 0 ? 'denunciadas' : 'publicas'
  return r.moderacao?.revisao_pedida_em ? 'revisao_pedida' : 'ocultadas'
}
