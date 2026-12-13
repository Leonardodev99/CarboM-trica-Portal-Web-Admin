import { listarCategorias, listarIngredientesDaCategoria } from './categorias.js'
import { listarIngredientes } from './ingredientes.js'
import { listarReceitas } from './moderacao.js'
import { listarTodosUsuarios } from './usuarios.js'

const DIA = 86400000
const SEMANAS = 8

/**
 * Tudo o que o painel mostra. Não há endpoint de estatísticas: os totais vêm do `total` das listas com
 * `limit=1`, e o que depende dos próprios registos (papéis, datas de registo) conta-se sobre a lista de utilizadores.
 */
export async function carregarPainel() {
  const agora = Date.now()
  const [contas, categorias, pendentes, aprovados, rejeitados, denunciadas, revisao, ocultadas, publicas] = await Promise.all([
    listarTodosUsuarios(),
    listarCategorias({ limit: 100 }),
    listarIngredientes({ status: 'pendente', limit: 5 }),
    listarIngredientes({ status: 'aprovado', limit: 1 }),
    listarIngredientes({ status: 'rejeitado', limit: 1 }),
    listarReceitas({ estado: 'denunciadas', limit: 5 }),
    listarReceitas({ estado: 'revisao_pedida', limit: 5 }),
    listarReceitas({ estado: 'ocultadas', limit: 1 }),
    listarReceitas({ estado: 'publicas', limit: 1 }),
  ])
  const porCategoria = await Promise.all(
    categorias.dados.map(async (c) => ({ id: c.id, nome: c.nome, total: (await listarIngredientesDaCategoria(c.id, { limit: 1 })).total })),
  )

  // Utilizadores: por papel e novos registos por semana (a mais antiga primeiro; a última é a dos últimos 7 dias)
  const papeis = { usuario: 0, nutricionista: 0, admin: 0 }
  contas.forEach((u) => {
    papeis[u.papel] = (papeis[u.papel] ?? 0) + 1
  })
  const novosPorSemana = Array.from({ length: SEMANAS }, (_, k) => {
    const w = SEMANAS - 1 - k // 0 = a semana mais recente
    const valor = contas.filter((u) => {
      const idade = Math.floor((agora - new Date(u.criado_em).getTime()) / DIA)
      return idade >= w * 7 && idade < w * 7 + 7
    }).length
    return { inicio: new Date(agora - (w * 7 + 6) * DIA).toISOString(), valor }
  })

  return {
    atualizadoEm: new Date(agora).toISOString(),
    usuarios: {
      total: contas.length,
      papeis,
      confirmados: contas.filter((u) => u.email_confirmado_em).length,
      novosPorSemana,
      novos7dias: novosPorSemana[SEMANAS - 1].valor,
    },
    ingredientes: {
      pendentes: pendentes.total,
      aprovados: aprovados.total,
      rejeitados: rejeitados.total,
      porCategoria: porCategoria.sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, 'pt')),
      filaPendentes: pendentes.dados,
    },
    receitas: {
      publicas: publicas.total,
      denunciadas: denunciadas.total,
      ocultadas: ocultadas.total,
      revisaoPedida: revisao.total,
      filaDenunciadas: denunciadas.dados,
      filaRevisao: revisao.dados,
    },
  }
}
