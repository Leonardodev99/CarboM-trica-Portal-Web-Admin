import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { listarIngredientesDaCategoria, obterCategoria } from '../api/categorias.js'
import { nomeEstado } from './estados.js'
import '../styles/Tabela.css'
import '../styles/EcraFontes.css'

const gramas = (n) => `${Number(n).toLocaleString('pt-PT')} g`

export default function EcraCategoria() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const page = Math.max(parseInt(params.get('page')) || 1, 1)

  const [dados, setDados] = useState(null) // { id, page, categoria, lista }
  const [erro, setErro] = useState(null)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    let ativo = true
    Promise.all([obterCategoria(id), listarIngredientesDaCategoria(id, { page })]).then(
      ([categoria, lista]) => {
        if (!ativo) return
        if (lista.dados.length === 0 && page > 1 && lista.paginas > 0) {
          setParams({ page: lista.paginas }, { replace: true })
          return
        }
        setDados({ id, page, categoria, lista })
      },
      (e) => ativo && setErro(e),
    )
    return () => {
      ativo = false
    }
  }, [id, page, versao, setParams])

  const aCarregar = !erro && (!dados || dados.id !== id || dados.page !== page)
  const lista = dados?.lista

  if (erro?.status === 404) {
    return (
      <main className="pagina">
        <h1>Categoria não encontrada</h1>
        <p className="pagina-nota">Pode ter sido apagada.</p>
        <Link className="botao-principal ligacao-botao" to="/categorias">
          Voltar às categorias
        </Link>
      </main>
    )
  }

  return (
    <main className="pagina">
      <Link className="voltar" to="/categorias">
        Voltar às categorias
      </Link>
      <h1>{dados?.categoria.nome ?? 'Categoria'}</h1>
      <p className="pagina-nota">
        {lista
          ? lista.total === 0
            ? 'Esta categoria ainda não tem ingredientes aprovados.'
            : `${lista.total} ${lista.total === 1 ? 'ingrediente aprovado' : 'ingredientes aprovados'}.`
          : erro
            ? ''
            : 'A carregar…'}
      </p>

      {erro ? (
        <div className="painel-erro" role="alert">
          <p>Não foi possível carregar os ingredientes. {erro.message}.</p>
          <button
            type="button"
            onClick={() => {
              setErro(null)
              setVersao((v) => v + 1)
            }}
          >
            Tentar novamente
          </button>
        </div>
      ) : (
        lista &&
        lista.total > 0 && (
          <>
            <div className="tabela-caixa" aria-busy={aCarregar}>
              <table className={aCarregar ? 'tabela a-carregar' : 'tabela'}>
                <caption className="so-leitor">Ingredientes aprovados desta categoria, por ordem alfabética</caption>
                <thead>
                  <tr>
                    <th scope="col">Ingrediente</th>
                    <th scope="col">Carboidratos</th>
                    <th scope="col" className="col-criado">
                      Fibra
                    </th>
                    <th scope="col" className="col-criado">
                      Origem angolana
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lista.dados.map((i) => (
                    <tr key={i.id}>
                      <td>
                        <strong>{i.nome_principal}</strong>
                        <small>{nomeEstado(i.estado)}</small>
                      </td>
                      <td>{gramas(i.carbo_100g)}</td>
                      <td className="col-criado">{gramas(i.fibra_100g)}</td>
                      <td className="col-criado">{i.origem_angola ? 'Sim' : '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="relatorio-nota">Valores por 100 g.</p>

            {lista.paginas > 1 && (
              <nav className="paginacao" aria-label="Páginas">
                <button type="button" disabled={page <= 1} onClick={() => setParams(page - 1 > 1 ? { page: page - 1 } : {})}>
                  Anterior
                </button>
                <span>
                  Página {lista.pagina} de {lista.paginas}
                </span>
                <button type="button" disabled={page >= lista.paginas} onClick={() => setParams({ page: page + 1 })}>
                  Seguinte
                </button>
              </nav>
            )}
          </>
        )
      )}
    </main>
  )
}
