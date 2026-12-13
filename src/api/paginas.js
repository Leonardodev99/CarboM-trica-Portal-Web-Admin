// Percorre todas as páginas de uma lista (o contrato limita a 100 por página)
export async function todasAsPaginas(pedir) {
  const primeira = await pedir(1)
  const resto = await Promise.all(Array.from({ length: Math.max(primeira.paginas - 1, 0) }, (_, k) => pedir(k + 2)))
  return [primeira, ...resto].flatMap((r) => r.dados)
}
