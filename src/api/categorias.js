import * as api from './mocks.js'
import { listarIngredientes } from './ingredientes.js'
import { todasAsPaginas } from './paginas.js'

export const listarCategorias = (params) => api.listarCategorias(params)
export const obterCategoria = (id) => api.obterCategoria(id)
export const listarIngredientesDaCategoria = (id, params) => api.listarIngredientesDaCategoria(id, params)
export const criarCategoria = (dados) => api.criarCategoria(dados)
export const atualizarCategoria = (id, dados) => api.atualizarCategoria(id, dados)
export const apagarCategoria = (id) => api.apagarCategoria(id)

const media = (lista, campo) => (lista.length ? lista.reduce((t, i) => t + Number(i[campo] ?? 0), 0) / lista.length : 0)

/**
 * Tudo o que a tela de categorias mostra. O contrato não tem estatísticas por categoria: contam-se no browser
 * os ingredientes aprovados e por rever (todas as páginas, `limit=100`), agrupados por `categoria_id`.
 */
export async function carregarCategorias() {
  const [categorias, aprovados, pendentes] = await Promise.all([
    todasAsPaginas((page) => api.listarCategorias({ page, limit: 100 })),
    todasAsPaginas((page) => listarIngredientes({ status: 'aprovado', page, limit: 100 })),
    todasAsPaginas((page) => listarIngredientes({ status: 'pendente', page, limit: 100 })),
  ])
  return {
    categorias: categorias.map((c) => {
      const aprov = aprovados.filter((i) => i.categoria_id === c.id)
      return {
        ...c,
        aprovados: aprov.length,
        pendentes: pendentes.filter((i) => i.categoria_id === c.id).length,
        carboMedio: media(aprov, 'carbo_100g'),
        angolanos: aprov.filter((i) => i.origem_angola).length,
      }
    }),
  }
}

/** Categoria e todos os seus ingredientes aprovados (para os indicadores e gráficos do detalhe). */
export async function carregarCategoria(id) {
  const [categoria, ingredientes] = await Promise.all([
    api.obterCategoria(id),
    todasAsPaginas((page) => api.listarIngredientesDaCategoria(id, { page, limit: 100 })),
  ])
  return { categoria, ingredientes }
}
