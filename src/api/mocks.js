import { ErroApi } from './erros.js'

/*
  Cenários para testar no browser:
    /?simular=sessao  há sessão de admin guardada
    /?simular=erro    o servidor falha (500)
    /?simular=erro-lista  só a lista de utilizadores falha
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
usuarios[0] = { ...admin, criado_em: dias(0) }
usuarios[1].papel = 'admin'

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
  if (cenario === 'erro-lista') throw new ErroApi(500, { erro: 'Erro interno do servidor' })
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

// GET /users/:id
export async function obterUsuario(id) {
  await atraso()
  const u = usuarios.find((x) => x.id === id)
  if (!u) throw new ErroApi(404, { erro: 'Utilizador não encontrado' })
  return { ...u }
}

// PUT /users/:id/papel
export async function mudarPapel(id, papel) {
  await atraso()
  if (!['usuario', 'nutricionista', 'admin'].includes(papel)) {
    throw new ErroApi(400, {
      erro: 'Dados inválidos',
      detalhes: ["papel deve ser 'usuario', 'nutricionista' ou 'admin'"],
    })
  }
  if (id === admin.id) throw new ErroApi(400, { erro: 'Não podes alterar o teu próprio papel' })
  const u = usuarios.find((x) => x.id === id)
  if (!u) throw new ErroApi(404, { erro: 'Utilizador não encontrado' })
  u.papel = papel
  return { ...u }
}

// DELETE /users/:id
export async function apagarUsuario(id) {
  await atraso()
  const i = usuarios.findIndex((x) => x.id === id)
  if (i < 0) throw new ErroApi(404, { erro: 'Utilizador não encontrado' })
  const admins = usuarios.filter((x) => x.papel === 'admin').length
  if (usuarios[i].papel === 'admin' && admins === 1) {
    throw new ErroApi(409, { erro: 'Não é possível apagar o último administrador' })
  }
  usuarios.splice(i, 1)
}

// ---------- Fontes de dados ----------
let proximaFonte = 7
const fontes = [
  { id: 'f-1', nome: 'TACO', referencia: 'Tabela Brasileira de Composição de Alimentos', ano: 2011, nivel_confianca: 'alto' },
  { id: 'f-2', nome: 'USDA FoodData Central', referencia: 'Departamento de Agricultura dos EUA', ano: 2023, nivel_confianca: 'alto' },
  { id: 'f-3', nome: 'INSA Portugal', referencia: 'Tabela da Composição de Alimentos', ano: 2021, nivel_confianca: 'alto' },
  { id: 'f-4', nome: 'Levantamento piloto Luanda', referencia: 'Recolha da equipa em mercados de Luanda', ano: 2026, nivel_confianca: 'medio' },
  { id: 'f-5', nome: 'Rótulos de fabricantes', referencia: null, ano: null, nivel_confianca: 'baixo' },
  { id: 'f-6', nome: 'Contribuições da comunidade', referencia: null, ano: 2026, nivel_confianca: 'baixo' },
]
const fontesEmUso = new Set(['f-1', 'f-2', 'f-4'])
const NIVEIS = ['alto', 'medio', 'baixo']

function validarFonte(d) {
  const detalhes = []
  const nome = typeof d.nome === 'string' ? d.nome.trim() : ''
  if (nome.length < 2 || nome.length > 150) detalhes.push('O nome deve ter entre 2 e 150 caracteres')
  if (!NIVEIS.includes(d.nivel_confianca)) detalhes.push("nivel_confianca deve ser 'alto', 'medio' ou 'baixo'")
  if (d.ano != null && (!Number.isInteger(d.ano) || d.ano < 1900 || d.ano > 2100)) {
    detalhes.push('O ano deve ser um número entre 1900 e 2100')
  }
  if (detalhes.length) throw new ErroApi(400, { erro: 'Dados inválidos', detalhes })
  return {
    nome,
    nivel_confianca: d.nivel_confianca,
    referencia: d.referencia?.trim() || null,
    ano: d.ano ?? null,
  }
}

const nomeRepetido = (nome, idIgnorado) =>
  fontes.some((f) => f.id !== idIgnorado && f.nome.toLowerCase() === nome.toLowerCase())

// GET /fontes-dados
export async function listarFontes(params = {}) {
  await atraso()
  if (cenario === 'erro-lista') throw new ErroApi(500, { erro: 'Erro interno do servidor' })
  if (params.nivel_confianca && !NIVEIS.includes(params.nivel_confianca)) {
    throw new ErroApi(400, { erro: 'Dados inválidos', detalhes: ["nivel_confianca deve ser 'alto', 'medio' ou 'baixo'"] })
  }
  const lista = fontes
    .filter((f) => !params.nivel_confianca || f.nivel_confianca === params.nivel_confianca)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt'))
  return paginar(lista, params, 50)
}

// POST /fontes-dados
export async function criarFonte(dados) {
  await atraso()
  const limpo = validarFonte(dados)
  if (nomeRepetido(limpo.nome)) throw new ErroApi(409, { erro: 'Já existe uma fonte de dados com este nome' })
  const fonte = { id: `f-${proximaFonte++}`, ...limpo }
  fontes.push(fonte)
  return { ...fonte }
}

// PUT /fontes-dados/:id
export async function atualizarFonte(id, dados) {
  await atraso()
  const fonte = fontes.find((f) => f.id === id)
  if (!fonte) throw new ErroApi(404, { erro: 'Fonte de dados não encontrada' })
  const limpo = validarFonte(dados)
  if (nomeRepetido(limpo.nome, id)) throw new ErroApi(409, { erro: 'Já existe uma fonte de dados com este nome' })
  Object.assign(fonte, limpo)
  return { ...fonte }
}

// DELETE /fontes-dados/:id
export async function apagarFonte(id) {
  await atraso()
  const i = fontes.findIndex((f) => f.id === id)
  if (i < 0) throw new ErroApi(404, { erro: 'Fonte de dados não encontrada' })
  if (fontesEmUso.has(id)) {
    throw new ErroApi(409, { erro: 'Não é possível apagar: a fonte tem ingredientes associados' })
  }
  fontes.splice(i, 1)
}

// ---------- Importação CSV ----------
const CATEGORIAS = ['Cereais', 'Raízes', 'Leguminosas', 'Frutas', 'Legumes', 'Temperos', 'Oleaginosas', 'Pratos']
const ESTADOS = ['cru', 'cozido', 'seco', 'frito']
const COLUNAS_OBRIGATORIAS = ['nome_principal', 'estado', 'carbo_100g', 'categoria']
const semAcentos = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

// Ingredientes que já existem em cada fonte (nome|estado)
const existentes = {
  'f-1': new Set(['arroz|cozido', 'feijao preto|cozido', 'mandioca|cru']),
  'f-2': new Set(['banana|cru']),
}

function dividirLinha(linha, sep) {
  const campos = []
  let atual = ''
  let aspas = false
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i]
    if (c === '"') {
      if (aspas && linha[i + 1] === '"') { atual += '"'; i++ } else aspas = !aspas
    } else if (c === sep && !aspas) {
      campos.push(atual); atual = ''
    } else atual += c
  }
  campos.push(atual)
  return campos.map((x) => x.trim())
}

function numero(texto) {
  if (texto === '') return null
  const n = Number(texto.replace(',', '.'))
  return Number.isFinite(n) && n >= 0 ? n : NaN
}

// POST /fontes-dados/:id/importar?simular=true
export async function importarCsv(fonteId, ficheiro, simular) {
  await atraso()
  if (cenario === 'erro') throw new ErroApi(500, { erro: 'Erro interno do servidor' })
  if (!fontes.some((f) => f.id === fonteId)) throw new ErroApi(404, { erro: 'Fonte de dados não encontrada' })
  if (ficheiro.size > 2 * 1024 * 1024) throw new ErroApi(413, { erro: 'Ficheiro demasiado grande' })

  const linhas = (await ficheiro.text()).replace(/^\uFEFF/, '').split(/\r?\n/)
  if (!linhas[0]?.trim()) throw new ErroApi(400, { erro: 'O ficheiro está vazio' })

  const sep = (linhas[0].match(/;/g) ?? []).length > (linhas[0].match(/,/g) ?? []).length ? ';' : ','
  const cabecalho = dividirLinha(linhas[0], sep).map((c) => c.toLowerCase())
  const faltam = COLUNAS_OBRIGATORIAS.filter((c) => !cabecalho.includes(c))
  if (faltam.length) {
    throw new ErroApi(400, { erro: 'Dados inválidos', detalhes: faltam.map((c) => `Falta a coluna "${c}"`) })
  }
  const dados = linhas.slice(1).map((texto, i) => ({ texto, linha: i + 2 })).filter((l) => l.texto.trim())
  if (dados.length > 5000) throw new ErroApi(400, { erro: 'O ficheiro tem mais de 5000 linhas' })

  const jaExistem = (existentes[fonteId] ??= new Set())
  const novos = new Set()
  const ignorados = []
  const erros = []

  for (const { texto, linha } of dados) {
    const valores = dividirLinha(texto, sep)
    const c = Object.fromEntries(cabecalho.map((nome, i) => [nome, valores[i] ?? '']))
    const nome = c.nome_principal
    const estado = c.estado.toLowerCase()
    const mensagens = []
    if (!nome) mensagens.push('nome_principal é obrigatório')
    if (!ESTADOS.includes(estado)) mensagens.push('estado deve ser cru, cozido, seco ou frito')
    if (c.carbo_100g === '') mensagens.push('carbo_100g é obrigatório')
    else if (Number.isNaN(numero(c.carbo_100g))) mensagens.push('carbo_100g deve ser um número')
    if (c.fibra_100g && Number.isNaN(numero(c.fibra_100g))) mensagens.push('fibra_100g deve ser um número')
    if (!CATEGORIAS.some((x) => semAcentos(x) === semAcentos(c.categoria))) {
      mensagens.push(c.categoria ? `A categoria "${c.categoria}" não existe` : 'categoria é obrigatória')
    }
    if (mensagens.length) { erros.push({ linha, mensagem: mensagens[0] }); continue }

    const chave = `${semAcentos(nome)}|${estado}`
    if (jaExistem.has(chave) || novos.has(chave)) {
      ignorados.push({ linha, nome, motivo: 'Já existe nesta fonte (mesmo nome e estado)' })
    } else novos.add(chave)
  }

  const relatorio = { simulacao: Boolean(simular), total_linhas: dados.length, criados: novos.size, ignorados, erros }
  if (novos.size === 0 && erros.length > 0) throw new ErroApi(422, relatorio)
  if (!simular) novos.forEach((k) => jaExistem.add(k))
  return relatorio
}

// ---------- Categorias ----------
let proximaCategoria = 9
const categorias = CATEGORIAS.map((nome, i) => ({ id: `c-${i + 1}`, nome }))
// "Pratos" só tem um ingrediente pendente: não aparece na lista, mas impede apagar
const categoriasEmUso = new Set(['c-1', 'c-2', 'c-3', 'c-4', 'c-5', 'c-8'])

const nomesPorCategoria = {
  Cereais: ['Arroz branco', 'Arroz integral', 'Milho', 'Fubá de milho', 'Funge de bombó', 'Funge de milho', 'Aveia', 'Trigo', 'Cevada', 'Centeio', 'Quinoa', 'Pão de trigo', 'Massa', 'Macarrão', 'Cuscuz', 'Bolacha de água e sal', 'Pão de milho', 'Papa de milho', 'Farinha de trigo', 'Farinha de milho', 'Farinha de mandioca', 'Sorgo', 'Massambala'],
  Raízes: ['Mandioca', 'Batata-doce', 'Batata', 'Inhame', 'Cenoura'],
  Leguminosas: ['Feijão preto', 'Feijão de óleo de palma', 'Lentilhas', 'Grão-de-bico'],
  Frutas: ['Banana', 'Banana-pão', 'Manga', 'Ananás', 'Papaia', 'Maracujá'],
  Legumes: ['Quiabo', 'Kizaka', 'Abóbora', 'Tomate'],
}
const ingredientesAprovados = Object.entries(nomesPorCategoria).flatMap(([categoria, nomes]) => {
  const cat = categorias.find((c) => c.nome === categoria)
  return nomes.map((nome, i) => ({
    id: `ia-${cat.id}-${i}`,
    nome_principal: nome,
    estado: ESTADOS[i % ESTADOS.length],
    carbo_100g: 5 + ((i * 7) % 60),
    fibra_100g: (i * 3) % 9,
    indice_glicemico: null,
    origem_angola: i % 3 === 0,
    status: 'aprovado',
    categoria_id: cat.id,
    fonte_dados_id: null,
    proposto_por: null,
    revisado_por: admin.id,
    motivo_rejeicao: null,
    imagem: null,
    imagem_url: null,
  }))
})

function validarCategoria(d) {
  const nome = typeof d.nome === 'string' ? d.nome.trim() : ''
  if (nome.length < 2 || nome.length > 100) {
    throw new ErroApi(400, { erro: 'Dados inválidos', detalhes: ['O nome deve ter entre 2 e 100 caracteres'] })
  }
  return nome
}
const categoriaRepetida = (nome, idIgnorado) =>
  categorias.some((c) => c.id !== idIgnorado && semAcentos(c.nome) === semAcentos(nome))
const procurarCategoria = (id) => {
  const c = categorias.find((x) => x.id === id)
  if (!c) throw new ErroApi(404, { erro: 'Categoria não encontrada' })
  return c
}

// GET /categorias
export async function listarCategorias(params = {}) {
  await atraso()
  if (cenario === 'erro-lista') throw new ErroApi(500, { erro: 'Erro interno do servidor' })
  const lista = [...categorias].sort((a, b) => a.nome.localeCompare(b.nome, 'pt'))
  return paginar(lista, params, 50)
}

// GET /categorias/:id
export async function obterCategoria(id) {
  await atraso()
  return { ...procurarCategoria(id) }
}

// GET /categorias/:id/ingredientes (só aprovados)
export async function listarIngredientesDaCategoria(id, params = {}) {
  await atraso()
  procurarCategoria(id)
  const lista = ingredientesAprovados
    .filter((i) => i.categoria_id === id)
    .sort((a, b) => a.nome_principal.localeCompare(b.nome_principal, 'pt'))
  return paginar(lista, params)
}

// POST /categorias
export async function criarCategoria(dados) {
  await atraso()
  const nome = validarCategoria(dados)
  if (categoriaRepetida(nome)) throw new ErroApi(409, { erro: 'Já existe uma categoria com este nome' })
  const categoria = { id: `c-${proximaCategoria++}`, nome }
  categorias.push(categoria)
  return { ...categoria }
}

// PUT /categorias/:id
export async function atualizarCategoria(id, dados) {
  await atraso()
  const categoria = procurarCategoria(id)
  const nome = validarCategoria(dados)
  if (categoriaRepetida(nome, id)) throw new ErroApi(409, { erro: 'Já existe uma categoria com este nome' })
  categoria.nome = nome
  return { ...categoria }
}

// DELETE /categorias/:id
export async function apagarCategoria(id) {
  await atraso()
  const categoria = procurarCategoria(id)
  if (categoriasEmUso.has(id)) {
    throw new ErroApi(409, { erro: 'Não é possível apagar: a categoria tem ingredientes associados' })
  }
  categorias.splice(categorias.indexOf(categoria), 1)
}
