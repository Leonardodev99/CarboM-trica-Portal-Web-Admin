import { ErroApi } from './erros.js'

/*
  Cenários para testar no browser:
    /?simular=sessao  há sessão de admin guardada
    /?simular=erro    o servidor falha (500)
    /?simular=lento   respostas lentas
*/
export const cenario = new URLSearchParams(window.location.search).get('simular')

const atraso = () =>
  new Promise((resolve) =>
    setTimeout(resolve, cenario === 'lento' ? 3000 : 300 + Math.random() * 500),
  )

const admin = {
  id: 'ca668bf4-45a8-48f4-a2ac-d98da804e679',
  nome: 'Admin',
  email: 'admin@x.com',
  papel: 'admin',
  foto: null,
  foto_url: null,
  email_confirmado_em: '2026-12-09T02:31:02.258Z',
  criado_em: '2026-12-09T02:31:02.258Z',
}

// Contas de teste (todas com a senha abaixo)
const SENHA = 'senha12345'
const contas = {
  [admin.email]: admin,
  'ana@exemplo.com': { ...admin, nome: 'Ana Silva', email: 'ana@exemplo.com', papel: 'usuario' },
  'porconfirmar@exemplo.com': { ...admin, email_confirmado_em: null },
}

const JANELA = 15 * 60 * 1000
const falhas = {} // email -> instantes das tentativas falhadas

// POST /auth/login
export async function login(email, senha) {
  await atraso()
  if (cenario === 'erro') throw new ErroApi(500, { erro: 'Erro interno do servidor' })

  const chave = email.toLowerCase()
  const recentes = (falhas[chave] ?? []).filter((t) => Date.now() - t < JANELA)

  if (recentes.length >= 5) {
    const segundos = Math.ceil((recentes[0] + JANELA - Date.now()) / 1000)
    throw new ErroApi(429, {
      erro: `Demasiados pedidos. Tenta novamente dentro de ${Math.ceil(segundos / 60)} minutos.`,
      tentar_novamente_em_s: segundos,
    })
  }

  const usuario = contas[chave]
  if (!usuario || senha !== SENHA) {
    falhas[chave] = [...recentes, Date.now()]
    throw new ErroApi(401, { erro: 'Email ou senha inválidos' })
  }
  if (!usuario.email_confirmado_em) {
    throw new ErroApi(403, {
      erro: 'Confirma o teu email antes de entrar',
      codigo: 'EMAIL_NAO_CONFIRMADO',
    })
  }
  return { token: 'mock-token', refresh_token: `mock-refresh-${Date.now()}`, usuario }
}

// POST /auth/logout
export async function logout() {
  await atraso()
}

// POST /auth/refresh
export async function refresh(refreshToken) {
  await atraso()
  if (cenario === 'erro') throw new ErroApi(500, { erro: 'Erro interno do servidor' })
  if (!refreshToken) {
    throw new ErroApi(401, { erro: 'Sessão inválida ou expirada. Entra novamente' })
  }
  return { token: 'mock-token', refresh_token: `mock-refresh-${Date.now()}` }
}

// GET /auth/me
export async function me() {
  await atraso()
  return admin
}

// ---------- Listas paginadas ----------
function paginar(lista, { page, limit }, padrao = 20) {
  const p = Math.max(parseInt(page) || 1, 1)
  const l = Math.min(Math.max(parseInt(limit) || padrao, 1), 100)
  return {
    total: lista.length,
    pagina: p,
    paginas: Math.ceil(lista.length / l),
    dados: lista.slice((p - 1) * l, p * l),
  }
}

const dias = (n) => new Date(Date.now() - n * 86400000).toISOString()
const nomes = ['Ana', 'Rui', 'Marta', 'Paulo', 'Sónia', 'Edson', 'Luzia', 'Kiala', 'Dina']

const usuarios = Array.from({ length: 45 }, (_, i) => ({
  ...admin,
  id: `u-${i}`,
  nome: `${nomes[i % nomes.length]} ${i + 1}`,
  email: `pessoa${i + 1}@exemplo.com`,
  papel: i === 0 ? 'admin' : i % 9 === 0 ? 'nutricionista' : 'usuario',
  criado_em: dias(i),
}))

const alimentos = [
  ['Funge de bombó', 'cozido', 'Cereais'], ['Calulu de peixe seco', 'cozido', 'Pratos'],
  ['Feijão de óleo de palma', 'cozido', 'Leguminosas'], ['Mandioca', 'cru', 'Raízes'],
  ['Banana-pão', 'frito', 'Frutas'], ['Gindungo', 'seco', 'Temperos'],
  ['Batata-doce', 'cozido', 'Raízes'], ['Quiabo', 'cru', 'Legumes'],
  ['Milho', 'seco', 'Cereais'], ['Kizaka', 'cozido', 'Legumes'],
  ['Inhame', 'cozido', 'Raízes'], ['Ginguba', 'seco', 'Oleaginosas'],
]
const ingredientesPendentes = alimentos.map(([nome, estado, categoria], i) => ({
  id: `i-${i}`, nome_principal: nome, estado, categoria,
  carbo_100g: 10 + i * 3, fibra_100g: 1 + (i % 4), indice_glicemico: null,
  origem_angola: true, status: 'pendente', categoria_id: `c-${i}`, fonte_dados_id: null,
  proposto_por: `u-${i + 1}`, revisado_por: null, motivo_rejeicao: null,
  imagem: null, imagem_url: null, proposto_em: dias(i * 0.7),
}))

const receitas = (n, base, extra) =>
  Array.from({ length: n }, (_, i) => ({
    id: `${base}-${i}`, nome: extra.nomes[i % extra.nomes.length],
    autor: { id: `u-${i + 2}`, nome: nomes[(i + 2) % nomes.length], email: `pessoa${i + 3}@exemplo.com` },
    num_porcoes: 4 + i, carbo_total_g: 120 + i * 20, carbo_por_porcao_g: 30,
    imagem_url: null, publica: extra.publica, criada_em: dias(i + 3),
    denuncias_abertas: extra.denuncias ? Math.max(extra.denuncias - i, 1) : 0,
    moderacao: null,
  }))
const denunciadas = receitas(7, 'rd', {
  nomes: ['Bolo de milho', 'Muamba de galinha', 'Sumo detox', 'Pudim sem açúcar', 'Cachupa angolana', 'Mousse de cacau', 'Pão de ginguba'],
  publica: true, denuncias: 5,
})
const revisaoPedida = receitas(3, 'rr', { nomes: ['Doce de abóbora', 'Funge integral', 'Arroz de coco'], publica: false })

// GET /users
export async function listarUsuarios(params = {}) {
  await atraso()
  return paginar(usuarios, params)
}

// GET /ingredientes?status=pendente
export async function listarIngredientes(params = {}) {
  await atraso()
  if (params.status && params.status !== 'pendente') return paginar([], params)
  return paginar(ingredientesPendentes, params)
}

// GET /moderacao/receitas?estado=
export async function listarReceitasModeracao(params = {}) {
  await atraso()
  const fila = { denunciadas, revisao_pedida: revisaoPedida }[params.estado ?? 'denunciadas'] ?? []
  return paginar(fila, params)
}
