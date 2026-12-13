import { definirUsuario, guardarPar } from './auth.js'
import * as api from './mocks.js'

// Parâmetros indefinidos não vão no pedido
const limpar = (p) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined))

/** GET /auth/me */
export async function carregarConta() {
  const u = await api.me()
  definirUsuario(u)
  return u
}

/** PUT /users/:id. A resposta traz `email_pendente` quando o email mudou e falta confirmá-lo. */
export async function atualizarConta(dados) {
  const { email_pendente: pendente, ...u } = await api.atualizarMinhaConta(limpar(dados))
  definirUsuario(u)
  return { ...u, email_pendente: pendente }
}

/** POST /users/me/email/confirmar */
export async function confirmarEmail(codigo) {
  const u = await api.confirmarNovoEmail(codigo)
  definirUsuario(u)
  return u
}

/** PUT /users/me/senha. Guarda o par novo de tokens, senão a sessão atual deixava de valer. */
export async function mudarSenha(senhaAtual, novaSenha) {
  const res = await api.mudarMinhaSenha({ senha_atual: senhaAtual, nova_senha: novaSenha })
  guardarPar(res)
  return res
}

export async function enviarFoto(ficheiro) {
  const u = await api.enviarMinhaFoto(ficheiro)
  definirUsuario(u)
  return u
}

export async function removerFoto() {
  await api.removerMinhaFoto()
  definirUsuario(await api.me())
}

export const listarSessoes = () => api.listarSessoes()
export const terminarSessao = (id) => api.terminarSessao(id)
export const terminarOutrasSessoes = () => api.terminarOutrasSessoes()
