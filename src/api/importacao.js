import * as api from './mocks.js'

/** Com `simular`, valida tudo sem gravar. Um 422 traz o relatório em `erro.corpo`. */
export const importarCsv = (fonteId, ficheiro, { simular }) => api.importarCsv(fonteId, ficheiro, simular)
