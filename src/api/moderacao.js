import * as api from './mocks.js'
import { todasAsPaginas } from './paginas.js'

// Parâmetros indefinidos não vão no pedido
const limpar = (p) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && v !== ''))

export const listarReceitas = (params) => api.listarReceitasModeracao(limpar(params))
export const obterReceita = (id) => api.obterReceitaModeracao(id)
export const ocultarReceita = (id, motivo) => api.ocultarReceita(id, motivo)
export const restaurarReceita = (id) => api.restaurarReceita(id)
export const dispensarDenuncias = (id) => api.dispensarDenuncias(id)
export const denunciarReceita = (id, motivo) => api.denunciarReceita(id, motivo)

/**
 * Estatísticas da moderação. Não há endpoint de estatísticas: percorrem-se as listas de receitas públicas
 * (que incluem as denunciadas) e ocultadas (que incluem as com revisão pedida), `limit=100`, e conta-se no browser.
 */
export async function carregarEstatisticasModeracao() {
  const pedir = (estado) => todasAsPaginas((page) => api.listarReceitasModeracao({ estado, page, limit: 100 }))
  const [publicas, ocultadas] = await Promise.all([pedir('publicas'), pedir('ocultadas')])
  return { publicas, ocultadas }
}
