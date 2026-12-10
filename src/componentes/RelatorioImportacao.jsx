const MAXIMO = 200 // linhas mostradas por tabela (o ficheiro pode ter 5000)

function Resumo({ numero, texto, tom }) {
  return (
    <div className={`resumo resumo-${tom}`}>
      <span className="resumo-numero">{numero}</span>
      <span className="resumo-texto">{texto}</span>
    </div>
  )
}

function Lista({ titulo, itens, colunas, linha }) {
  if (itens.length === 0) return null
  return (
    <section className="relatorio-lista">
      <h3>{titulo}</h3>
      <div className="tabela-caixa rolar" tabIndex={0} role="region" aria-label={titulo}>
        <table className="tabela">
          <thead>
            <tr>
              {colunas.map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{itens.slice(0, MAXIMO).map(linha)}</tbody>
        </table>
      </div>
      {itens.length > MAXIMO && (
        <p className="relatorio-nota">
          A mostrar as primeiras {MAXIMO} de {itens.length}.
        </p>
      )}
    </section>
  )
}

/** Relatório da API (3.7). `linha` conta a partir do cabeçalho, que é a linha 1. */
export default function RelatorioImportacao({ relatorio }) {
  const { simulacao, total_linhas: total, criados, ignorados, erros } = relatorio

  return (
    <>
      <div className="resumos">
        <Resumo numero={criados} texto={simulacao ? 'seriam criados' : 'criados'} tom="ok" />
        <Resumo numero={ignorados.length} texto="ignorados" tom="aviso" />
        <Resumo numero={erros.length} texto={erros.length === 1 ? 'linha com erro' : 'linhas com erro'} tom="erro" />
      </div>
      <p className="relatorio-nota">
        {total} {total === 1 ? 'linha lida' : 'linhas lidas'} no ficheiro.
      </p>

      <Lista
        titulo="Linhas com erro (não são importadas)"
        itens={erros}
        colunas={['Linha', 'Problema']}
        linha={(e) => (
          <tr key={e.linha}>
            <td className="num">{e.linha}</td>
            <td>{e.mensagem}</td>
          </tr>
        )}
      />
      <Lista
        titulo="Linhas ignoradas"
        itens={ignorados}
        colunas={['Linha', 'Ingrediente', 'Motivo']}
        linha={(i) => (
          <tr key={i.linha}>
            <td className="num">{i.linha}</td>
            <td>{i.nome}</td>
            <td>{i.motivo}</td>
          </tr>
        )}
      />
    </>
  )
}
