import * as api from './mocks.js'

// Parâmetros indefinidos não vão no pedido
const limpar = (p) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && v !== ''))

export const listarReceitas = (params) => api.listarReceitasModeracao(limpar(params))
export const obterReceita = (id) => api.obterReceitaModeracao(id)
export const ocultarReceita = (id, motivo) => api.ocultarReceita(id, motivo)
export const restaurarReceita = (id) => api.restaurarReceita(id)
export const dispensarDenuncias = (id) => api.dispensarDenuncias(id)
export const denunciarReceita = (id, motivo) => api.denunciarReceita(id, motivo)
