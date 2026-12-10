import * as api from './mocks.js'

export const listarUsuarios = (params) => api.listarUsuarios(params)
export const obterUsuario = (id) => api.obterUsuario(id)
export const mudarPapel = (id, papel) => api.mudarPapel(id, papel)
export const apagarUsuario = (id) => api.apagarUsuario(id)
