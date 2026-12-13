import * as api from './mocks.js'
import { listarIngredientes } from './ingredientes.js'
import { todasAsPaginas } from './paginas.js'

export const listarFontes = (params) => api.listarFontes(params)
export const criarFonte = (dados) => api.criarFonte(dados)
export const atualizarFonte = (id, dados) => api.atualizarFonte(id, dados)
export const apagarFonte = (id) => api.apagarFonte(id)

/**
 * Tudo o que a tela de fontes mostra. Não há endpoint de estatísticas nem filtro por fonte em /ingredientes:
 * contam-se no browser os ingredientes aprovados e por rever, agrupados por `fonte_dados_id`.
 */
export async function carregarFontes() {
  const [fontes, aprovados, pendentes] = await Promise.all([
    todasAsPaginas((page) => api.listarFontes({ page, limit: 100 })),
    todasAsPaginas((page) => listarIngredientes({ status: 'aprovado', page, limit: 100 })),
    todasAsPaginas((page) => listarIngredientes({ status: 'pendente', page, limit: 100 })),
  ])
  const contagem = (lista) => {
    const m = new Map()
    lista.forEach((i) => m.set(i.fonte_dados_id ?? null, (m.get(i.fonte_dados_id ?? null) ?? 0) + 1))
    return m
  }
  const ca = contagem(aprovados)
  const cp = contagem(pendentes)
  return {
    atualizadoEm: new Date().toISOString(),
    fontes: fontes.map((f) => ({ ...f, aprovados: ca.get(f.id) ?? 0, pendentes: cp.get(f.id) ?? 0 })),
    semFonte: { aprovados: ca.get(null) ?? 0, pendentes: cp.get(null) ?? 0 },
  }
}
