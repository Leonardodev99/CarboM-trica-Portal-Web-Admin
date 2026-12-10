// Aplica mudanças ao endereço: valores vazios saem, e mudar de filtro volta à página 1
export function paramsCom(anteriores, mudancas) {
  const novos = new URLSearchParams(anteriores)
  for (const [chave, valor] of Object.entries(mudancas)) {
    if (valor === '' || valor == null) novos.delete(chave)
    else novos.set(chave, valor)
  }
  return novos
}
