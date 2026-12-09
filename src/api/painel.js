import * as api from './mocks.js'

/** Tudo o que o painel mostra, em paralelo (não há endpoint de estatísticas). */
export async function carregarPainel() {
  const [usuarios, ingredientes, denunciadas, revisao] = await Promise.all([
    api.listarUsuarios({ limit: 1 }),
    api.listarIngredientes({ status: 'pendente', limit: 5 }),
    api.listarReceitasModeracao({ estado: 'denunciadas', limit: 5 }),
    api.listarReceitasModeracao({ estado: 'revisao_pedida', limit: 1 }),
  ])
  return {
    totais: {
      usuarios: usuarios.total,
      ingredientesPendentes: ingredientes.total,
      denunciadas: denunciadas.total,
      revisaoPedida: revisao.total,
    },
    ingredientes: ingredientes.dados,
    denunciadas: denunciadas.dados,
  }
}
