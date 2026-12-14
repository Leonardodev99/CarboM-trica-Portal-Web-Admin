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
let senhaAdmin = SENHA
const contas = {
  [admin.email]: admin,
  'ana@exemplo.com': { ...admin, nome: 'Ana Silva', email: 'ana@exemplo.com', papel: 'usuario' },
  'porconfirmar@exemplo.com': { ...admin, email_confirmado_em: null },
}

// ---------- Recuperar a senha ----------
// Mock: o código enviado por "email" é sempre 123456 (validade 15 min, 5 tentativas), só para contas que existem
const CODIGO_MOCK = '123456'
const VALIDADE_MIN = 15
const codigosRedefinicao = {} // email -> { expira, tentativas }
const pedidosCodigo = {} // email -> instantes dos pedidos (limite: 5 por hora)
const senhasNovas = {} // email -> senha redefinida

// POST /auth/esqueci-senha
export async function esqueciSenha(email) {
  await atraso()
  if (cenario === 'erro') throw new ErroApi(500, { erro: 'Erro interno do servidor' })
  const chave = String(email ?? '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(chave)) {
    throw new ErroApi(400, { erro: 'Dados inválidos', detalhes: ['Indica um email válido'] })
  }
  const HORA = 60 * 60 * 1000
  const recentes = (pedidosCodigo[chave] ?? []).filter((t) => Date.now() - t < HORA)
  if (recentes.length >= 5) {
    const segundos = Math.ceil((recentes[0] + HORA - Date.now()) / 1000)
    throw new ErroApi(429, {
      erro: `Demasiados pedidos. Tenta novamente dentro de ${Math.ceil(segundos / 60)} minutos.`,
      tentar_novamente_em_s: segundos,
    })
  }
  pedidosCodigo[chave] = [...recentes, Date.now()]
  // Responde sempre o mesmo, exista a conta ou não
  if (contas[chave]) codigosRedefinicao[chave] = { expira: Date.now() + VALIDADE_MIN * 60000, tentativas: 0 }
  return { mensagem: 'Se o email estiver registado, enviámos um código de 6 dígitos para ele.', validade_minutos: VALIDADE_MIN }
}

// POST /auth/redefinir-senha
export async function redefinirSenha({ email, codigo, nova_senha: nova }) {
  await atraso()
  if (cenario === 'erro') throw new ErroApi(500, { erro: 'Erro interno do servidor' })
  const chave = String(email ?? '').trim().toLowerCase()
  const detalhes = []
  if (!/^\d{6}$/.test(String(codigo ?? ''))) detalhes.push('O código tem 6 dígitos')
  if (typeof nova !== 'string' || nova.length < 8 || nova.length > 72) detalhes.push('A senha nova deve ter entre 8 e 72 caracteres')
  if (detalhes.length) throw new ErroApi(400, { erro: 'Dados inválidos', detalhes })

  // Email desconhecido, código errado, expirado ou usado: a mesma resposta
  const invalido = new ErroApi(400, { erro: 'Código inválido ou expirado' })
  const pedido = codigosRedefinicao[chave]
  if (!pedido || Date.now() > pedido.expira || pedido.tentativas >= 5) throw invalido
  if (codigo !== CODIGO_MOCK) {
    pedido.tentativas += 1
    throw invalido
  }
  delete codigosRedefinicao[chave]
  if (chave === admin.email) senhaAdmin = nova
  else senhasNovas[chave] = nova
  delete falhas[chave]
  contas[chave].email_confirmado_em ??= new Date().toISOString()
  return { mensagem: 'Senha redefinida. Já podes entrar com a nova senha.' }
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
  if (!usuario || senha !== (senhasNovas[chave] ?? (usuario.email === admin.email ? senhaAdmin : SENHA))) {
    falhas[chave] = [...recentes, Date.now()]
    throw new ErroApi(401, { erro: 'Email ou senha inválidos' })
  }
  if (!usuario.email_confirmado_em) {
    throw new ErroApi(403, {
      erro: 'Confirma o teu email antes de entrar',
      codigo: 'EMAIL_NAO_CONFIRMADO',
    })
  }
  return { token: 'mock-token', refresh_token: `mock-refresh-${Date.now()}`, usuario: { ...usuario } }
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
  return { ...admin }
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
  papel: i === 0 ? 'admin' : i % 9 === 0 ? 'nutricionista' : 'usuario', email_confirmado_em: i % 11 === 5 ? null : admin.email_confirmado_em,
  criado_em: dias(Math.round(Math.pow(i, 1.35) * 0.5)),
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

// GET /users
export async function listarUsuarios(params = {}) {
  await atraso()
  if (cenario === 'erro-lista') throw new ErroApi(500, { erro: 'Erro interno do servidor' })
  return paginar(usuarios, params)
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
  { id: 'f-1', nome: 'TACO', site_oficial: 'https://www.nepa.unicamp.br/taco/', referencia: 'Tabela Brasileira de Composição de Alimentos', ano: 2011, nivel_confianca: 'alto' },
  { id: 'f-2', nome: 'USDA FoodData Central', site_oficial: 'https://fdc.nal.usda.gov/', referencia: 'Departamento de Agricultura dos EUA', ano: 2023, nivel_confianca: 'alto' },
  { id: 'f-3', nome: 'INSA Portugal', site_oficial: 'https://portfir.insa.pt/', referencia: 'Tabela da Composição de Alimentos', ano: 2021, nivel_confianca: 'alto' },
  { id: 'f-4', nome: 'Levantamento piloto Luanda', referencia: 'Recolha da equipa em mercados de Luanda', ano: 2026, nivel_confianca: 'medio' },
  { id: 'f-5', nome: 'Rótulos de fabricantes', referencia: null, ano: null, nivel_confianca: 'baixo' },
  { id: 'f-6', nome: 'Contribuições da comunidade', referencia: null, ano: 2026, nivel_confianca: 'baixo' },
]
const NIVEIS = ['alto', 'medio', 'baixo']

function validarFonte(d) {
  const detalhes = []
  const nome = typeof d.nome === 'string' ? d.nome.trim() : ''
  if (nome.length < 2 || nome.length > 150) detalhes.push('O nome deve ter entre 2 e 150 caracteres')
  if (!NIVEIS.includes(d.nivel_confianca)) detalhes.push("nivel_confianca deve ser 'alto', 'medio' ou 'baixo'")
  if (d.ano != null && (!Number.isInteger(d.ano) || d.ano < 1900 || d.ano > 2100)) {
    detalhes.push('O ano deve ser um número entre 1900 e 2100')
  }
  const site = typeof d.site_oficial === 'string' ? d.site_oficial.trim() : ''
  if (site && (site.length > 300 || !/^https?:\/\/[^\s/]+\.[^\s/]+/i.test(site))) {
    detalhes.push('O site oficial deve ser um endereço http:// ou https:// válido')
  }
  if (detalhes.length) throw new ErroApi(400, { erro: 'Dados inválidos', detalhes })
  return {
    nome,
    site_oficial: site || null,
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
  if (ingredientes.some((x) => x.fonte_dados_id === id)) {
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
  const lista = ingredientes
    .filter((i) => i.status === 'aprovado' && i.categoria_id === id)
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
  if (ingredientes.some((i) => i.categoria_id === id)) {
    throw new ErroApi(409, { erro: 'Não é possível apagar: a categoria tem ingredientes associados' })
  }
  categorias.splice(categorias.indexOf(categoria), 1)
}

// ---------- Ingredientes ----------
const idCategoria = (nome) => categorias.find((c) => c.nome === nome).id
const alvoPendentes = { Gindungo: 'Legumes', Ginguba: 'Leguminosas' } // o gindungo é um legume e a ginguba, uma leguminosa

ingredientesAprovados.forEach((i, n) => {
  i.fonte_dados_id = [null, 'f-1', 'f-2', 'f-4'][n % 4]
  i.proposto_por = n % 3 === 0 ? null : `u-${(n % 20) + 2}`
})
ingredientesAprovados.find((i) => i.id === 'ia-c-2-0').fonte_dados_id = null // Mandioca (cru), sem fonte

// Imagens de exemplo (SVG), só para a lista mostrar miniaturas; a API devolve o endereço de uma foto real
const imagemDeExemplo = (nome, n) => {
  const cores = ['#e07a26', '#3274b4', '#5a9e6f', '#c9553d', '#8a6bb0']
  const cor = cores[n % cores.length]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="${cor}"/><circle cx="48" cy="48" r="30" fill="#fff" fill-opacity=".25"/><text x="48" y="62" font-family="sans-serif" font-size="40" font-weight="700" fill="#fff" text-anchor="middle">${nome[0].toUpperCase()}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
ingredientesAprovados.forEach((i, n) => {
  if (n % 3 === 1) i.imagem_url = imagemDeExemplo(i.nome_principal, n)
})

const pendentes = alimentos.map(([nome, estado, categoria], i) => ({
  id: `ip-${i}`, nome_principal: nome, estado,
  carbo_100g: 10 + i * 3, fibra_100g: 1 + (i % 4), indice_glicemico: null,
  origem_angola: true, status: 'pendente',
  categoria_id: idCategoria(alvoPendentes[nome] ?? categoria),
  fonte_dados_id: i % 4 === 1 ? 'f-4' : null,
  proposto_por: `u-${i + 2}`, revisado_por: null, motivo_rejeicao: null,
  imagem: null, imagem_url: null,
}))

const rejeitados = [
  ['Bolo de aniversário', 'cozido', 'Pratos', 120, 'Os carboidratos estão acima do plausível. Confirma o valor por 100 g.'],
  ['Sumo de laranja', 'cru', 'Frutas', 9, 'Já existe um ingrediente equivalente com outro nome.'],
  ['Pirão', 'cozido', 'Pratos', 22, 'Falta indicar a fonte do valor nutricional.'],
].map(([nome, estado, categoria, carbo, motivo], i) => ({
  id: `ir-${i}`, nome_principal: nome, estado, carbo_100g: carbo, fibra_100g: 1, indice_glicemico: null,
  origem_angola: false, status: 'rejeitado', categoria_id: idCategoria(categoria), fonte_dados_id: null,
  proposto_por: `u-${i + 8}`, revisado_por: admin.id, motivo_rejeicao: motivo, imagem: null, imagem_url: null,
}))

const ingredientes = [...ingredientesAprovados, ...pendentes, ...rejeitados]
const ingredientesEmReceitas = new Set(['ia-c-1-0', 'ia-c-2-0'])
let proximoItem = 1
const sinonimosDe = {
  'ia-c-2-0': [
    { id: 's-0', ingrediente_id: 'ia-c-2-0', nome: 'Macaxeira', idioma: 'pt' },
    { id: 's-1', ingrediente_id: 'ia-c-2-0', nome: 'Aipim', idioma: 'pt' },
  ],
  'ia-c-1-0': [{ id: 's-2', ingrediente_id: 'ia-c-1-0', nome: 'Rice', idioma: 'en' }],
}
const medidasDe = {
  'ia-c-1-0': [
    { id: 'm-0', ingrediente_id: 'ia-c-1-0', descricao: '1 colher de sopa', gramas_equivalentes: 20 },
    { id: 'm-1', ingrediente_id: 'ia-c-1-0', descricao: '1 concha', gramas_equivalentes: 90 },
  ],
}

const procurarIngrediente = (id) => {
  const i = ingredientes.find((x) => x.id === id)
  if (!i) throw new ErroApi(404, { erro: 'Ingrediente não encontrado' })
  return i
}
const chaveDuplicado = (i) => `${semAcentos(i.nome_principal)}|${i.estado}|${i.fonte_dados_id ?? ''}`
const colide = (i) =>
  ingredientes.some((o) => o.id !== i.id && o.status !== 'rejeitado' && chaveDuplicado(o) === chaveDuplicado(i))
const erroDuplicado = () =>
  new ErroApi(409, { erro: 'Já existe um ingrediente com o mesmo nome, estado e fonte' })

// GET /ingredientes (com `q` devolve um array simples, sem paginação)
export async function listarIngredientes(params = {}) {
  await atraso()
  if (cenario === 'erro-lista') throw new ErroApi(500, { erro: 'Erro interno do servidor' })
  const status = params.status ?? 'aprovado'
  if (!['pendente', 'aprovado', 'rejeitado'].includes(status)) {
    throw new ErroApi(400, { erro: 'Dados inválidos', detalhes: ["status deve ser 'pendente', 'aprovado' ou 'rejeitado'"] })
  }
  const termo = semAcentos(params.q ?? '')
  const lista = ingredientes
    .filter((i) => i.status === status)
    .filter((i) => !params.categoria_id || i.categoria_id === params.categoria_id)
    .filter((i) => !params.estado || i.estado === params.estado)
    .filter((i) => params.origem_angola == null || String(i.origem_angola) === String(params.origem_angola))
    .filter(
      (i) =>
        !termo ||
        semAcentos(i.nome_principal).includes(termo) ||
        (sinonimosDe[i.id] ?? []).some((s) => semAcentos(s.nome).includes(termo)),
    )
    .sort((a, b) => a.nome_principal.localeCompare(b.nome_principal, 'pt'))
  return termo ? lista.map((i) => ({ ...i })) : paginar(lista, params)
}

// GET /ingredientes/:id
export async function obterIngrediente(id) {
  await atraso()
  const i = procurarIngrediente(id)
  const fonte = i.fonte_dados_id ? fontes.find((f) => f.id === i.fonte_dados_id) : null
  return {
    ...i,
    categoria: { ...categorias.find((c) => c.id === i.categoria_id) },
    fonte: fonte ? { ...fonte } : null,
    sinonimos: [...(sinonimosDe[id] ?? [])],
    medidas: [...(medidasDe[id] ?? [])],
  }
}

// POST /ingredientes/:id/aprovar
export async function aprovarIngrediente(id) {
  await atraso()
  const i = procurarIngrediente(id)
  if (colide({ ...i, status: 'aprovado' })) throw erroDuplicado()
  Object.assign(i, { status: 'aprovado', revisado_por: admin.id, motivo_rejeicao: null })
  return { ...i }
}

// POST /ingredientes/:id/rejeitar
export async function rejeitarIngrediente(id, motivo) {
  await atraso()
  const i = procurarIngrediente(id)
  if (!motivo?.trim()) {
    throw new ErroApi(400, { erro: 'Dados inválidos', detalhes: ['O motivo da rejeição é obrigatório'] })
  }
  Object.assign(i, { status: 'rejeitado', revisado_por: admin.id, motivo_rejeicao: motivo.trim() })
  return { ...i }
}

// PUT /ingredientes/:id
export async function atualizarIngrediente(id, dados) {
  await atraso()
  const i = procurarIngrediente(id)
  const detalhes = []
  const intervalo = (campo, max) =>
    campo in dados &&
    (typeof dados[campo] !== 'number' || dados[campo] < 0 || dados[campo] > max) &&
    detalhes.push(`${campo} deve ser um número entre 0 e ${max}`)
  if ('nome_principal' in dados && !(dados.nome_principal?.trim().length >= 2 && dados.nome_principal.trim().length <= 150)) {
    detalhes.push('O nome deve ter entre 2 e 150 caracteres')
  }
  if ('estado' in dados && !ESTADOS.includes(dados.estado)) detalhes.push('estado deve ser cru, cozido, seco ou frito')
  intervalo('carbo_100g', 100)
  intervalo('fibra_100g', 100)
  if ('indice_glicemico' in dados && dados.indice_glicemico !== null) intervalo('indice_glicemico', 200)
  if ('categoria_id' in dados && !categorias.some((c) => c.id === dados.categoria_id)) detalhes.push('A categoria não existe')
  if ('fonte_dados_id' in dados && dados.fonte_dados_id !== null && !fontes.some((f) => f.id === dados.fonte_dados_id)) {
    detalhes.push('A fonte de dados não existe')
  }
  if (detalhes.length) throw new ErroApi(400, { erro: 'Dados inválidos', detalhes })

  const novo = { ...i, ...dados, nome_principal: (dados.nome_principal ?? i.nome_principal).trim() }
  if (novo.status !== 'rejeitado' && colide(novo)) throw erroDuplicado()
  Object.assign(i, novo)
  return { ...i }
}

// DELETE /ingredientes/:id
export async function apagarIngrediente(id) {
  await atraso()
  const i = procurarIngrediente(id)
  if (ingredientesEmReceitas.has(id)) {
    throw new ErroApi(409, { erro: 'Não é possível apagar: o ingrediente está em receitas' })
  }
  ingredientes.splice(ingredientes.indexOf(i), 1)
}

// POST /ingredientes/:id/sinonimos
export async function adicionarSinonimo(id, { nome, idioma }) {
  await atraso()
  procurarIngrediente(id)
  const detalhes = []
  if (!(nome?.trim().length >= 2 && nome.trim().length <= 150)) detalhes.push('O nome deve ter entre 2 e 150 caracteres')
  if (!(idioma?.trim().length >= 2 && idioma.trim().length <= 10)) detalhes.push('O idioma deve ter entre 2 e 10 caracteres')
  if (detalhes.length) throw new ErroApi(400, { erro: 'Dados inválidos', detalhes })
  const lista = (sinonimosDe[id] ??= [])
  if (lista.some((s) => semAcentos(s.nome) === semAcentos(nome) && s.idioma === idioma.trim().toLowerCase())) {
    throw new ErroApi(409, { erro: 'Já existe este sinónimo neste idioma' })
  }
  const novo = { id: `s-${proximoItem++}x`, ingrediente_id: id, nome: nome.trim(), idioma: idioma.trim().toLowerCase() }
  lista.push(novo)
  return { ...novo }
}

// POST /ingredientes/:id/medidas
export async function adicionarMedida(id, { descricao, gramas_equivalentes: gramas }) {
  await atraso()
  procurarIngrediente(id)
  const detalhes = []
  if (!(descricao?.trim().length >= 2 && descricao.trim().length <= 100)) detalhes.push('A descrição deve ter entre 2 e 100 caracteres')
  if (typeof gramas !== 'number' || !(gramas > 0) || gramas > 5000) detalhes.push('gramas_equivalentes deve ser um número maior que 0 e até 5000')
  if (detalhes.length) throw new ErroApi(400, { erro: 'Dados inválidos', detalhes })
  const lista = (medidasDe[id] ??= [])
  if (lista.some((m) => semAcentos(m.descricao) === semAcentos(descricao))) {
    throw new ErroApi(409, { erro: 'Já existe uma medida com esta descrição' })
  }
  const nova = { id: `m-${proximoItem++}x`, ingrediente_id: id, descricao: descricao.trim(), gramas_equivalentes: gramas }
  lista.push(nova)
  return { ...nova }
}

// POST /ingredientes/:id/imagem
export async function enviarImagemIngrediente(id, ficheiro) {
  await atraso()
  const i = procurarIngrediente(id)
  if (ficheiro.size > 5 * 1024 * 1024) throw new ErroApi(413, { erro: 'Ficheiro demasiado grande' })
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(ficheiro.type)) {
    throw new ErroApi(400, { erro: 'A imagem tem de ser PNG, JPEG ou WEBP' })
  }
  if (i.imagem_url?.startsWith('blob:')) URL.revokeObjectURL(i.imagem_url)
  i.imagem = `${crypto.randomUUID()}.${ficheiro.type.split('/')[1]}`
  i.imagem_url = URL.createObjectURL(ficheiro) // só nos mocks; a API devolve um endereço público
  return { ...i }
}

// DELETE /ingredientes/:id/imagem
export async function removerImagemIngrediente(id) {
  await atraso()
  const i = procurarIngrediente(id)
  if (i.imagem_url?.startsWith('blob:')) URL.revokeObjectURL(i.imagem_url)
  i.imagem = null
  i.imagem_url = null
}

// ---------- Moderação de receitas ----------
const nomesReceitas = [
  'Bolo de milho', 'Muamba de galinha', 'Sumo detox', 'Pudim sem açúcar', 'Cachupa angolana', 'Mousse de cacau', 'Pão de ginguba',
  'Funge com calulu', 'Arroz de feijão', 'Salada de manga', 'Batata-doce assada', 'Papa de milho',
  'Doce de mandioca', 'Bolachas de aveia', 'Bebida energética caseira', 'Pizza de banana-pão',
  'Doce de abóbora', 'Funge integral', 'Arroz de coco',
]
const motivosDenuncia = [
  'Os valores de carboidratos não batem certo com os ingredientes.',
  'Receita copiada de outro autor.',
  'A receita promete curar a diabetes, o que é falso.',
  'Conteúdo ofensivo na descrição.',
  'Parece spam.',
]
const modoPreparo = 'Lava e corta os ingredientes.\nCozinha em lume brando durante 25 minutos.\nMistura tudo, ajusta o sal e serve quente.'
const aprovadosParaReceitas = ingredientesAprovados.filter((i) => i.carbo_100g > 0)

const receitasMod = nomesReceitas.map((nome, k) => {
  const itens = Array.from({ length: 3 + (k % 2) }, (_, j) => {
    const ing = aprovadosParaReceitas[(k * 3 + j * 5) % aprovadosParaReceitas.length]
    const quantidade = 50 + ((k + j) % 4) * 50
    return {
      id: `ri-${k}-${j}`, ingrediente_id: ing.id, quantidade_g: quantidade,
      carbo_g: Math.round((quantidade * ing.carbo_100g) / 10) / 10, medida_caseira_id: null,
      ingrediente: { id: ing.id, nome_principal: ing.nome_principal, estado: ing.estado },
    }
  })
  const total = Math.round(itens.reduce((t, i) => t + i.carbo_g, 0) * 10) / 10
  const porcoes = 2 + (k % 5)
  const oculta = k >= 13
  const denuncias = []
  if (k <= 6) {
    const abertas = [5, 4, 3, 2, 1, 1, 1][k]
    for (let d = 0; d < abertas; d++) {
      denuncias.push({
        id: `d-${k}-${d}`, motivo: motivosDenuncia[(k + d) % motivosDenuncia.length], status: 'aberta', resolucao: null,
        criada_em: dias(d + 1), resolvida_em: null,
        denunciante: k === 0 && d === 4 ? null : { id: `u-${(k + d) % 20 + 3}`, nome: `${nomes[(k + d + 3) % 9]} ${(k + d) % 20 + 4}` },
      })
    }
  }
  if (k === 1 || k === 7) {
    denuncias.push({
      id: `d-${k}-x`, motivo: 'Achei a receita pouco saudável.', status: 'resolvida', resolucao: 'dispensada',
      criada_em: dias(20), resolvida_em: dias(18), denunciante: { id: 'u-10', nome: 'Dina 11' },
    })
  }
  return {
    id: `r-${k}`, nome, descricao: `${nome}, uma receita simples para o dia a dia.`, modo_preparo: modoPreparo,
    peso_final_g: itens.reduce((t, i) => t + i.quantidade_g, 0) - 40, itens,
    autor: { id: `u-${k + 2}`, nome: `${nomes[(k + 2) % 9]} ${k + 3}`, email: `pessoa${k + 3}@exemplo.com` },
    num_porcoes: porcoes, carbo_total_g: total, carbo_por_porcao_g: Math.round((total / porcoes) * 10) / 10,
    imagem_url: k % 3 !== 2 ? imagemDeExemplo(nome, k + 1) : null, publica: !oculta, criada_em: dias(k + 3), denuncias,
    moderacao: oculta
      ? {
          ocultada_em: dias(k - 10), ocultada_por: admin.id,
          motivo: k >= 17 ? 'Os valores de carboidratos estão errados.' : 'Conteúdo enganoso sobre saúde.',
          revisao_pedida_em: k >= 17 ? dias(k - 15) : null,
        }
      : null,
  }
})

const abertas = (r) => r.denuncias.filter((d) => d.status === 'aberta').length
const resumoReceita = (r) => ({
  id: r.id, nome: r.nome, autor: { ...r.autor }, num_porcoes: r.num_porcoes, carbo_total_g: r.carbo_total_g,
  carbo_por_porcao_g: r.carbo_por_porcao_g, imagem_url: r.imagem_url, publica: r.publica, criada_em: r.criada_em,
  denuncias_abertas: abertas(r), moderacao: r.moderacao ? { ...r.moderacao } : null,
})
const procurarReceita = (id) => {
  const r = receitasMod.find((x) => x.id === id)
  if (!r) throw new ErroApi(404, { erro: 'Receita não encontrada' })
  return r
}
const quando = (d) => new Date(d).getTime()

// GET /moderacao/receitas?estado=
export async function listarReceitasModeracao(params = {}) {
  await atraso()
  if (cenario === 'erro-lista') throw new ErroApi(500, { erro: 'Erro interno do servidor' })
  const estado = params.estado ?? 'denunciadas'
  const filas = {
    denunciadas: () => receitasMod.filter((r) => r.publica && abertas(r) > 0).sort((a, b) => abertas(b) - abertas(a)),
    publicas: () => receitasMod.filter((r) => r.publica).sort((a, b) => quando(b.criada_em) - quando(a.criada_em)),
    ocultadas: () => receitasMod.filter((r) => !r.publica).sort((a, b) => quando(b.moderacao.ocultada_em) - quando(a.moderacao.ocultada_em)),
    revisao_pedida: () => receitasMod.filter((r) => !r.publica && r.moderacao?.revisao_pedida_em).sort((a, b) => quando(a.moderacao.revisao_pedida_em) - quando(b.moderacao.revisao_pedida_em)),
  }
  if (!filas[estado]) {
    throw new ErroApi(400, { erro: 'Dados inválidos', detalhes: ["estado deve ser 'denunciadas', 'publicas', 'ocultadas' ou 'revisao_pedida'"] })
  }
  const termo = semAcentos(params.q ?? '')
  const lista = filas[estado]().filter((r) => !termo || semAcentos(r.nome).includes(termo))
  return paginar(lista.map(resumoReceita), params)
}

// GET /moderacao/receitas/:id
export async function obterReceitaModeracao(id) {
  await atraso()
  return structuredClone(procurarReceita(id))
}

// POST /moderacao/receitas/:id/ocultar
export async function ocultarReceita(id, motivo) {
  await atraso()
  const texto = typeof motivo === 'string' ? motivo.trim() : ''
  if (texto.length < 3 || texto.length > 500) {
    throw new ErroApi(400, { erro: 'Dados inválidos', detalhes: ['motivo deve ter entre 3 e 500 caracteres'] })
  }
  const r = procurarReceita(id)
  if (!r.publica && !r.moderacao?.revisao_pedida_em) throw new ErroApi(409, { erro: 'A receita já está ocultada' })
  r.publica = false
  r.moderacao = { ocultada_em: new Date().toISOString(), ocultada_por: admin.id, motivo: texto, revisao_pedida_em: null }
  r.denuncias.forEach((d) => {
    if (d.status === 'aberta') Object.assign(d, { status: 'resolvida', resolucao: 'ocultada', resolvida_em: r.moderacao.ocultada_em })
  })
  return { id: r.id, publica: false, moderacao: { ...r.moderacao } }
}

// POST /moderacao/receitas/:id/restaurar
export async function restaurarReceita(id) {
  await atraso()
  const r = procurarReceita(id)
  if (r.publica) throw new ErroApi(409, { erro: 'A receita não está ocultada' })
  r.publica = true
  r.moderacao = null
  return { id: r.id, publica: true, moderacao: null }
}

// POST /moderacao/receitas/:id/dispensar-denuncias
export async function dispensarDenuncias(id) {
  await atraso()
  const r = procurarReceita(id)
  const n = abertas(r)
  if (n === 0) throw new ErroApi(409, { erro: 'A receita não tem denúncias abertas' })
  const agora = new Date().toISOString()
  r.denuncias.forEach((d) => {
    if (d.status === 'aberta') Object.assign(d, { status: 'resolvida', resolucao: 'dispensada', resolvida_em: agora })
  })
  return { id: r.id, denuncias_dispensadas: n }
}

// ---------- A minha conta ----------
export const CODIGO_EMAIL = '123456' // o código "enviado" por email nos mocks
let emailPendente = null // { email, tentativas, pedidoEm }

const agoraMenos = (min) => new Date(Date.now() - min * 60000).toISOString()
const sessoes = [
  { id: 's-0', user_agent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', entrou_em: agoraMenos(25), ultima_renovacao_em: agoraMenos(1), expira_em: dias(-30), atual: true },
  { id: 's-1', user_agent: 'CarboMetrica/1.2 (iPhone; iOS 18.1)', entrou_em: dias(3), ultima_renovacao_em: agoraMenos(90), expira_em: dias(-27), atual: false },
  { id: 's-2', user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0', entrou_em: dias(9), ultima_renovacao_em: dias(2), expira_em: dias(-21), atual: false },
  { id: 's-3', user_agent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15', entrou_em: dias(14), ultima_renovacao_em: dias(11), expira_em: dias(-16), atual: false },
]

// PUT /users/:id (a própria conta)
export async function atualizarMinhaConta({ nome, email }) {
  await atraso()
  const detalhes = []
  if (nome !== undefined && (typeof nome !== 'string' || nome.trim().length < 2 || nome.trim().length > 150)) {
    detalhes.push('O nome deve ter entre 2 e 150 caracteres')
  }
  const novo = typeof email === 'string' ? email.trim().toLowerCase() : undefined
  if (email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(novo ?? '')) detalhes.push('Email inválido')
  if (detalhes.length) throw new ErroApi(400, { erro: 'Dados inválidos', detalhes })

  const mudaEmail = novo !== undefined && novo !== admin.email.toLowerCase()
  if (mudaEmail && (usuarios.some((u) => u.email.toLowerCase() === novo) || Object.keys(contas).includes(novo))) {
    throw new ErroApi(409, { erro: 'Já existe uma conta com este email' })
  }

  // Só grava depois de tudo validado: se o pedido falha, o nome também não muda
  if (nome !== undefined) {
    admin.nome = nome.trim()
    usuarios[0].nome = admin.nome
  }
  if (!mudaEmail) return { ...admin }

  // O email não muda já: vai um código para o endereço novo (no máximo 1 por minuto)
  if (!emailPendente || emailPendente.email !== novo || Date.now() - emailPendente.pedidoEm > 60000) {
    emailPendente = { email: novo, tentativas: 0, pedidoEm: Date.now() }
  }
  return { ...admin, email_pendente: emailPendente.email }
}

// POST /users/me/email/confirmar
export async function confirmarNovoEmail(codigo) {
  await atraso()
  const invalido = () => new ErroApi(400, { erro: 'Código inválido ou expirado' })
  if (!emailPendente || emailPendente.tentativas >= 5) throw invalido()
  if (String(codigo).trim() !== CODIGO_EMAIL) {
    emailPendente.tentativas += 1
    if (emailPendente.tentativas >= 5) emailPendente = null // ao fim de 5 tentativas o código morre
    throw invalido()
  }
  admin.email = emailPendente.email
  usuarios[0].email = admin.email
  admin.email_confirmado_em = new Date().toISOString()
  emailPendente = null
  return { ...admin }
}

// PUT /users/me/senha
export async function mudarMinhaSenha({ senha_atual: atual, nova_senha: nova }) {
  await atraso()
  const detalhes = []
  if (typeof nova !== 'string' || nova.length < 8 || nova.length > 72) detalhes.push('A nova senha deve ter entre 8 e 72 caracteres')
  if (detalhes.length) throw new ErroApi(400, { erro: 'Dados inválidos', detalhes })
  if (atual !== senhaAdmin) throw new ErroApi(400, { erro: 'A senha atual está incorreta' })
  senhaAdmin = nova
  sessoes.splice(0, sessoes.length, ...sessoes.filter((s) => s.atual)) // as outras sessões terminam
  return { mensagem: 'Senha alterada com sucesso', token: 'mock-token', refresh_token: `mock-refresh-${Date.now()}` }
}

// POST /users/me/foto
export async function enviarMinhaFoto(ficheiro) {
  await atraso()
  if (ficheiro.size > 5 * 1024 * 1024) throw new ErroApi(413, { erro: 'Ficheiro demasiado grande' })
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(ficheiro.type)) {
    throw new ErroApi(400, { erro: 'A imagem tem de ser PNG, JPEG ou WEBP' })
  }
  if (admin.foto_url?.startsWith('blob:')) URL.revokeObjectURL(admin.foto_url)
  admin.foto = `${crypto.randomUUID()}.${ficheiro.type.split('/')[1]}`
  admin.foto_url = URL.createObjectURL(ficheiro) // só nos mocks; a API devolve um endereço público
  return { ...admin }
}

// DELETE /users/me/foto
export async function removerMinhaFoto() {
  await atraso()
  if (admin.foto_url?.startsWith('blob:')) URL.revokeObjectURL(admin.foto_url)
  admin.foto = null
  admin.foto_url = null
}

// GET /auth/sessoes (a mais recente primeiro)
export async function listarSessoes() {
  await atraso()
  if (cenario === 'erro-lista') throw new ErroApi(500, { erro: 'Erro interno do servidor' })
  return [...sessoes].sort((a, b) => quando(b.ultima_renovacao_em) - quando(a.ultima_renovacao_em)).map((s) => ({ ...s }))
}

// DELETE /auth/sessoes/:id
export async function terminarSessao(id) {
  await atraso()
  const i = sessoes.findIndex((s) => s.id === id)
  if (i < 0) throw new ErroApi(404, { erro: 'Sessão não encontrada' })
  sessoes.splice(i, 1)
}

// DELETE /auth/sessoes (todas menos a atual)
export async function terminarOutrasSessoes() {
  await atraso()
  const outras = sessoes.filter((s) => !s.atual).length
  sessoes.splice(0, sessoes.length, ...sessoes.filter((s) => s.atual))
  return { terminadas: outras }
}

// ---------- Utilizadores: dados, perfil de saúde e progresso (vistos pelo admin) ----------
// ATENÇÃO: o contrato não descreve estas respostas. Os campos vêm da documentação técnica
// (tabela perfil_saude); os valores de `tipo_diabetes` e o formato do progresso são suposições.
export const TIPOS_DIABETES = ['tipo_1', 'tipo_2', 'gestacional', 'pre_diabetes']

const perfis = new Map()
usuarios.forEach((u, n) => {
  if (n % 4 === 3) return // alguns utilizadores ainda não definiram o perfil
  perfis.set(u.id, {
    usuario_id: u.id, tipo_diabetes: TIPOS_DIABETES[n % 4], peso_kg: 55 + ((n * 3) % 40),
    meta_carbo_dia_g: 150 + (n % 5) * 25, meta_carbo_refeicao_g: 40 + (n % 4) * 10,
    definido_por: n % 3 === 0 ? 'medico' : 'proprio',
  })
})

const procurarUsuario = (id) => {
  const u = usuarios.find((x) => x.id === id)
  if (!u) throw new ErroApi(404, { erro: 'Utilizador não encontrado' })
  return u
}

// PUT /users/:id (admin a editar outra pessoa: o email muda logo e fica confirmado)
export async function atualizarUsuario(id, { nome, email }) {
  await atraso()
  if (id === admin.id) throw new ErroApi(400, { erro: 'Edita os teus próprios dados em A minha conta' })
  const u = procurarUsuario(id)
  const detalhes = []
  if (nome !== undefined && (typeof nome !== 'string' || nome.trim().length < 2 || nome.trim().length > 150)) {
    detalhes.push('O nome deve ter entre 2 e 150 caracteres')
  }
  const novo = typeof email === 'string' ? email.trim().toLowerCase() : undefined
  if (email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(novo ?? '')) detalhes.push('Email inválido')
  if (detalhes.length) throw new ErroApi(400, { erro: 'Dados inválidos', detalhes })
  const mudaEmail = novo !== undefined && novo !== u.email.toLowerCase()
  if (mudaEmail && (usuarios.some((o) => o.email.toLowerCase() === novo) || Object.keys(contas).includes(novo))) {
    throw new ErroApi(409, { erro: 'Já existe uma conta com este email' })
  }
  if (nome !== undefined) u.nome = nome.trim()
  if (mudaEmail) {
    u.email = novo
    u.email_confirmado_em ??= new Date().toISOString()
  }
  return { ...u }
}

// GET /users/:id/perfil
export async function obterPerfilSaude(id) {
  await atraso()
  procurarUsuario(id)
  const p = perfis.get(id)
  if (!p) throw new ErroApi(404, { erro: 'Perfil de saúde ainda não definido' })
  return { ...p }
}

// PUT /users/:id/perfil (cria ou atualiza)
export async function atualizarPerfilSaude(id, dados) {
  await atraso()
  procurarUsuario(id)
  const anterior = perfis.get(id)
  const detalhes = []
  const entre = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
  if (dados.tipo_diabetes !== undefined && !TIPOS_DIABETES.includes(dados.tipo_diabetes)) {
    detalhes.push(`tipo_diabetes deve ser ${TIPOS_DIABETES.map((t) => `'${t}'`).join(', ')}`)
  }
  if (!anterior && dados.tipo_diabetes === undefined) detalhes.push('tipo_diabetes é obrigatório')
  if (dados.peso_kg != null && !entre(dados.peso_kg, 1, 500)) detalhes.push('O peso deve estar entre 1 e 500 kg')
  if (dados.meta_carbo_dia_g != null && !entre(dados.meta_carbo_dia_g, 1, 1000)) detalhes.push('A meta diária deve estar entre 1 e 1000 g')
  if (dados.meta_carbo_refeicao_g != null && !entre(dados.meta_carbo_refeicao_g, 1, 1000)) detalhes.push('A meta por refeição deve estar entre 1 e 1000 g')
  if (detalhes.length) throw new ErroApi(400, { erro: 'Dados inválidos', detalhes })

  const novo = { usuario_id: id, tipo_diabetes: null, peso_kg: null, meta_carbo_dia_g: null, meta_carbo_refeicao_g: null, definido_por: 'proprio', ...anterior, ...dados }
  const metasMudaram = ['meta_carbo_dia_g', 'meta_carbo_refeicao_g'].some((k) => novo[k] !== (anterior?.[k] ?? null))
  // Quem muda as metas de outra pessoa passa a ser "médico"; só muda se as metas mudarem de facto
  if (metasMudaram && id !== admin.id) novo.definido_por = 'medico'
  perfis.set(id, novo)
  return { ...novo }
}

// GET /users/:id/perfil/progresso (os últimos 7 dias face às metas)
export async function obterProgressoPerfil(id) {
  await atraso()
  procurarUsuario(id)
  const p = perfis.get(id)
  if (!p?.meta_carbo_dia_g) throw new ErroApi(404, { erro: 'Perfil de saúde ainda não definido' })
  const n = usuarios.findIndex((u) => u.id === id)
  const lista = Array.from({ length: 7 }, (_, k) => {
    const d = 6 - k
    const fator = d === 0 ? 0.35 + ((n * 5) % 4) / 10 : 0.5 + ((n * 7 + d * 13) % 9) / 10
    const total = Math.round(p.meta_carbo_dia_g * fator * 10) / 10
    return {
      data: dias(d).slice(0, 10), total_g: total,
      percentagem_da_meta: Math.round((total / p.meta_carbo_dia_g) * 1000) / 10, acima_da_meta: total > p.meta_carbo_dia_g,
    }
  })
  const soma = lista.reduce((t, x) => t + x.total_g, 0)
  return {
    meta_carbo_dia_g: p.meta_carbo_dia_g, meta_carbo_refeicao_g: p.meta_carbo_refeicao_g,
    dias: lista, media_dia_g: Math.round((soma / 7) * 10) / 10, dias_acima_da_meta: lista.filter((x) => x.acima_da_meta).length,
  }
}

// GET /ingredientes/:id/calcular?gramas=
// Formato igual ao da API real (exemplo do Insomnia): o nome do ingrediente, não o id.
export async function calcularCarboidratos(id, gramas) {
  await atraso()
  const i = procurarIngrediente(id)
  const g = Number(String(gramas ?? '').replace(',', '.'))
  if (!Number.isFinite(g) || g <= 0 || g > 100000) {
    throw new ErroApi(400, { erro: 'Dados inválidos', detalhes: ['gramas deve ser um número maior que 0'] })
  }
  const arredondar = (n) => Math.round(n * 100) / 100
  return {
    ingrediente: i.nome_principal, estado: i.estado, gramas: g,
    carbo_g: arredondar((i.carbo_100g * g) / 100),
    carbo_liquido_g: arredondar((Math.max(i.carbo_100g - (i.fibra_100g ?? 0), 0) * g) / 100),
    aprovado: i.status === 'aprovado',
  }
}

// POST /receitas/:id/denunciar (o admin também pode denunciar, como qualquer utilizador)
// Regras: receita pública de outra pessoa; motivo de 5 a 500 caracteres; uma denúncia por pessoa e receita.
export async function denunciarReceita(id, motivo) {
  await atraso()
  const texto = typeof motivo === 'string' ? motivo.trim() : ''
  if (texto.length < 5 || texto.length > 500) {
    throw new ErroApi(400, { erro: 'Dados inválidos', detalhes: ['motivo deve ter entre 5 e 500 caracteres'] })
  }
  const r = receitasMod.find((x) => x.id === id)
  if (!r || !r.publica) throw new ErroApi(404, { erro: 'Receita não encontrada' }) // privada ou ocultada: como se não existisse
  if (r.autor.id === admin.id) throw new ErroApi(409, { erro: 'Não podes denunciar a tua própria receita' })
  const minha = r.denuncias.find((d) => d.denunciante?.id === admin.id)
  if (minha?.status === 'aberta') throw new ErroApi(409, { erro: 'Já denunciaste esta receita' })
  const agora = new Date().toISOString()
  if (minha) {
    // Denunciar outra vez depois de resolvida volta a abrir a mesma denúncia, com a data nova
    Object.assign(minha, { motivo: texto, status: 'aberta', resolucao: null, criada_em: agora, resolvida_em: null })
    return { id: minha.id, receita_id: r.id, status: 'aberta', criada_em: agora }
  }
  const d = {
    id: `d-${r.id}-${agora}`, motivo: texto, status: 'aberta', resolucao: null, criada_em: agora, resolvida_em: null,
    denunciante: { id: admin.id, nome: admin.nome },
  }
  r.denuncias.push(d)
  return { id: d.id, receita_id: r.id, status: 'aberta', criada_em: agora }
}
