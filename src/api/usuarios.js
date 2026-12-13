import * as api from './mocks.js'

export const listarUsuarios = (params) => api.listarUsuarios(params)
export const obterUsuario = (id) => api.obterUsuario(id)
export const mudarPapel = (id, papel) => api.mudarPapel(id, papel)
export const apagarUsuario = (id) => api.apagarUsuario(id)
export const atualizarUsuario = (id, dados) => api.atualizarUsuario(id, dados)
export const obterPerfilSaude = (id) => api.obterPerfilSaude(id)
export const atualizarPerfilSaude = (id, dados) => api.atualizarPerfilSaude(id, dados)
export const obterProgresso = (id) => api.obterProgressoPerfil(id)

// O contrato ainda não tem `?q=` em GET /users: para pesquisar, o portal junta todas as páginas
// (100 por pedido) e filtra por nome ou email. Quando a API tiver a pesquisa, troca-se por ela.
export async function listarTodosUsuarios() {
  const primeira = await api.listarUsuarios({ page: 1, limit: 100 })
  const resto = await Promise.all(
    Array.from({ length: Math.max(primeira.paginas - 1, 0) }, (_, i) => api.listarUsuarios({ page: i + 2, limit: 100 })),
  )
  return [primeira, ...resto].flatMap((r) => r.dados)
}
