import * as api from './mocks.js'

export const listarFontes = (params) => api.listarFontes(params)
export const criarFonte = (dados) => api.criarFonte(dados)
export const atualizarFonte = (id, dados) => api.atualizarFonte(id, dados)
export const apagarFonte = (id) => api.apagarFonte(id)
