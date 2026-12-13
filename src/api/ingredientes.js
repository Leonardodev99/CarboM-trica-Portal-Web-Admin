import * as api from './mocks.js'
import { todasAsPaginas } from './paginas.js'

// Parâmetros indefinidos não vão no pedido
const limpar = (p) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && v !== ''))

export const listarIngredientes = (params) => api.listarIngredientes(limpar(params))
export const obterIngrediente = (id) => api.obterIngrediente(id)
export const aprovarIngrediente = (id) => api.aprovarIngrediente(id)
export const rejeitarIngrediente = (id, motivo) => api.rejeitarIngrediente(id, motivo)
export const atualizarIngrediente = (id, dados) => api.atualizarIngrediente(id, dados)
export const apagarIngrediente = (id) => api.apagarIngrediente(id)
export const adicionarSinonimo = (id, dados) => api.adicionarSinonimo(id, dados)
export const adicionarMedida = (id, dados) => api.adicionarMedida(id, dados)
export const enviarImagem = (id, ficheiro) => api.enviarImagemIngrediente(id, ficheiro)
export const removerImagem = (id) => api.removerImagemIngrediente(id)

// GET /ingredientes/:id/calcular?gramas=
// A API responde { ingrediente (nome), estado, gramas, carbo_g, carbo_liquido_g, aprovado }, sem id nem dados por
// 100 g: por isso o detalhe do ingrediente vem à parte, para mostrar a fórmula e os valores por 100 g.
export async function calcularCarbo(id, gramas) {
  const [ingrediente, calculo] = await Promise.all([api.obterIngrediente(id), api.calcularCarboidratos(id, gramas)])
  return { ...calculo, ingrediente }
}

/**
 * Estatísticas dos ingredientes. O contrato não tem endpoint de estatísticas: percorrem-se as três listas
 * (`status=pendente|aprovado|rejeitado`, `limit=100`) e conta-se no browser.
 */
export async function carregarEstatisticasIngredientes() {
  const pedir = (status) => todasAsPaginas((page) => api.listarIngredientes({ status, page, limit: 100 }))
  const [pendentes, aprovados, rejeitados] = await Promise.all([pedir('pendente'), pedir('aprovado'), pedir('rejeitado')])
  return { pendentes, aprovados, rejeitados }
}
