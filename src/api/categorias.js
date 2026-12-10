import * as api from './mocks.js'

export const listarCategorias = (params) => api.listarCategorias(params)
export const obterCategoria = (id) => api.obterCategoria(id)
export const listarIngredientesDaCategoria = (id, params) => api.listarIngredientesDaCategoria(id, params)
export const criarCategoria = (dados) => api.criarCategoria(dados)
export const atualizarCategoria = (id, dados) => api.atualizarCategoria(id, dados)
export const apagarCategoria = (id) => api.apagarCategoria(id)
