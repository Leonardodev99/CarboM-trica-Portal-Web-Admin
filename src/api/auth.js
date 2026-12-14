// Camada única de acesso à API. Na ligação final, só se troca `mocks` por fetch.
import { ErroApi } from './erros.js'
import * as api from './mocks.js'

const CHAVE = 'carbometrica.refresh_token'
let tokenAcesso = null // só em memória
let usuarioAtual = null
let emCurso = null
const ouvintes = new Set()

function limparSessao() {
  tokenAcesso = null
  usuarioAtual = null
  sessionStorage.removeItem(CHAVE)
}

async function restaurar() {
  let refreshToken = sessionStorage.getItem(CHAVE)

  // Os cenários simulados partem de uma sessão guardada, para chegarem ao "servidor"
  if (api.cenario) refreshToken ??= 'mock-refresh'
  if (!refreshToken) return null

  try {
    const par = await api.refresh(refreshToken)
    tokenAcesso = par.token
    sessionStorage.setItem(CHAVE, par.refresh_token) // cada token só serve uma vez

    const usuario = await api.me(tokenAcesso)
    if (usuario.papel !== 'admin') {
      limparSessao()
      return null
    }
    usuarioAtual = usuario
    return usuario
  } catch (erro) {
    if (erro.status === 401) {
      limparSessao()
      return null
    }
    throw erro // falha do servidor ou de rede: não deitar fora a sessão
  }
}

/** Abre sessão. Só entra quem for admin. */
export async function entrar(email, senha) {
  const { token, refresh_token, usuario } = await api.login(email, senha)

  // A API deixa entrar qualquer papel: é o portal que recusa
  if (usuario.papel !== 'admin') {
    await api.logout(refresh_token).catch(() => {})
    throw new ErroApi(403, { erro: 'Sem permissão. Este portal é só para administradores.' })
  }

  tokenAcesso = token
  usuarioAtual = usuario
  sessionStorage.setItem(CHAVE, refresh_token)
  return usuario
}

export async function sair() {
  const refreshToken = sessionStorage.getItem(CHAVE)
  limparSessao()
  // A sessão local já foi limpa; uma falha aqui não deve prender a pessoa
  if (refreshToken) await api.logout(refreshToken).catch(() => {})
}

/** Devolve o admin com sessão aberta, ou null se for preciso entrar. */
export function restaurarSessao() {
  // Um único pedido em curso: dois refresh com o mesmo token terminam a sessão
  emCurso ??= restaurar().finally(() => {
    emCurso = null
  })
  return emCurso
}

/** O admin com sessão aberta nesta página, ou null. */
export const obterUsuario = () => usuarioAtual

/** Para os ecrãs reagirem quando o nome, o email ou a foto mudam (useSyncExternalStore). */
export function seguirUsuario(ouvinte) {
  ouvintes.add(ouvinte)
  return () => ouvintes.delete(ouvinte)
}

/** Atualiza o admin em memória depois de mudar a conta. */
export function definirUsuario(usuario) {
  usuarioAtual = { ...usuario }
  ouvintes.forEach((o) => o())
}

/** Guarda o par novo de tokens (a mudança de senha devolve um, e o anterior deixa de valer). */
export function guardarPar({ token, refresh_token: refreshToken }) {
  tokenAcesso = token
  sessionStorage.setItem(CHAVE, refreshToken)
}

/** Pede o código de 6 dígitos por email. A resposta é sempre a mesma, exista a conta ou não. */
export const esqueciSenha = (email) => api.esqueciSenha(email)

/** Redefine a senha com o código recebido por email. */
export const redefinirSenha = (dados) => api.redefinirSenha(dados)
