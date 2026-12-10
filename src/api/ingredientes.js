import * as api from './mocks.js'

// Parâmetros indefinidos não vão no pedido
const limpar = (p) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && v !== ''))

export const listarIngredientes = (params) => api.listarIngredientes(limpar(params))
export const obterIngrediente = (id) => api.obterIngrediente(id)
export const aprovarIngrediente = (id) => api.aprovarIngrediente(id)
export const rejeitarIngrediente = (id, motivo) => api.rejeitarIngrediente(id, motivo)
export const atualizarIngrediente = (id, dados) => api.atualizarIngrediente(id, dados)
export const apagarIngrediente = (id) => api.apagarIngrediente(id)
export const adicionarSinonimo = (id, dados) => api.adicionarSinonimo(id, dados)
export const adicionarMedida = (id, dados) => api.adicionarMedida(id, dados)
export const enviarImagem = (id, ficheiro) => api.enviarImagemIngrediente(id, ficheiro)
export const removerImagem = (id) => api.removerImagemIngrediente(id)
