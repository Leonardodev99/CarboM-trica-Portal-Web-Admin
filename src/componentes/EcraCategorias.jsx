import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apagarCategoria, listarCategorias } from '../api/categorias.js'
import Dialogo from './Dialogo.jsx'
import FormularioCategoria from './FormularioCategoria.jsx'
import '../styles/Tabela.css'
import '../styles/EcraFontes.css'

export default function EcraCategorias() {
  const [params, setParams] = useSearchParams()
  const page = Math.max(parseInt(params.get('page')) || 1, 1)

  const [lista, setLista] = useState(null)
  const [erro, setErro] = useState(null)
  const [versao, setVersao] = useState(0)
  const [aviso, setAviso] = useState('')
  const [formulario, setFormulario] = useState(null) // { categoria } (nula = criar)
  const [apagar, setApagar] = useState(null)
  const [erroApagar, setErroApagar] = useState(null)
  const [aApagar, setAApagar] = useState(false)

  useEffect(() => {
    let ativo = true
    listarCategorias({ page }).then(
      (r) => {
        if (!ativo) return
        if (r.dados.length === 0 && page > 1 && r.paginas > 0) {
          setParams({ page: r.paginas }, { replace: true })
          return
        }
        setLista(r)
      },
      (e) => ativo && setErro(e.message),
    )
    return () => {
      ativo = false
    }
  }, [page, versao, setParams])

  const recarregar = () => setVersao((v) => v + 1)
  const aCarregar = !erro && (!lista || lista.pagina !== page)

  function tentarDeNovo() {
    setErro(null)
    recarregar()
  }

  function irParaPagina(n) {
    setAviso('')
    setParams(n > 1 ? { page: n } : {})
  }

  function guardada(categoria, nova) {
    setFormulario(null)
    setAviso(`Categoria ${categoria.nome} ${nova ? 'criada' : 'atualizada'}.`)
    recarregar()
  }

  function pedirApagar(categoria) {
    setErroApagar(null)
    setApagar(categoria)
  }

  async function confirmarApagar() {
    setAApagar(true)
    setErroApagar(null)
    try {
      await apagarCategoria(apagar.id)
      setAviso(`Categoria ${apagar.nome} apagada.`)
      setApagar(null)
      recarregar()
    } catch (e) {
      setErroApagar(e.message)
    }
    setAApagar(false)
  }

  const vazia = lista && lista.dados.length === 0

  return (
    <main className="pagina">
      <div className="pagina-topo">
        <div>
          <h1>Categorias</h1>
          <p className="pagina-nota">
            {lista
              ? `${lista.total} ${lista.total === 1 ? 'categoria' : 'categorias'}.`
              : erro
                ? ''
                : 'A carregar…'}
          </p>
        </div>
        <button type="button" className="botao-principal" onClick={() => setFormulario({ categoria: null })}>
          Nova categoria
        </button>
      </div>

      <p className="aviso" role="status">
        {aviso}
      </p>

      {erro ? (
        <div className="painel-erro" role="alert">
          <p>Não foi possível carregar as categorias. {erro}.</p>
          <button type="button" onClick={tentarDeNovo}>
            Tentar novamente
          </button>
        </div>
      ) : vazia ? (
        <div className="vazio">
          <p>Ainda não há categorias. Cria a primeira para organizar os ingredientes.</p>
          <button type="button" className="botao-principal" onClick={() => setFormulario({ categoria: null })}>
            Nova categoria
          </button>
        </div>
      ) : (
        lista && (
          <>
            <div className="tabela-caixa" aria-busy={aCarregar}>
              <table className={aCarregar ? 'tabela a-carregar' : 'tabela'}>
                <caption className="so-leitor">Categorias de ingredientes, por ordem alfabética</caption>
                <thead>
                  <tr>
                    <th scope="col">Nome</th>
                    <th scope="col">
                      <span className="so-leitor">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lista.dados.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.nome}</strong>
                      </td>
                      <td className="acoes">
                        <Link className="secundario-pequeno ligacao-botao-pequeno" to={`/categorias/${c.id}`}>
                          Ver ingredientes
                        </Link>
                        <button type="button" className="secundario-pequeno" onClick={() => setFormulario({ categoria: c })}>
                          Editar
                        </button>
                        <button type="button" className="perigo" onClick={() => pedirApagar(c)}>
                          Apagar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {lista.paginas > 1 && (
              <nav className="paginacao" aria-label="Páginas">
                <button type="button" disabled={page <= 1} onClick={() => irParaPagina(page - 1)}>
                  Anterior
                </button>
                <span>
                  Página {lista.pagina} de {lista.paginas}
                </span>
                <button type="button" disabled={page >= lista.paginas} onClick={() => irParaPagina(page + 1)}>
                  Seguinte
                </button>
              </nav>
            )}
          </>
        )
      )}

      {formulario && (
        <FormularioCategoria categoria={formulario.categoria} aoFechar={() => setFormulario(null)} aoGuardar={guardada} />
      )}

      {apagar && (
        <Dialogo titulo={`Apagar ${apagar.nome}?`} aoFechar={() => setApagar(null)}>
          <p className="dialogo-texto">
            Só é possível apagar uma categoria que não tenha ingredientes associados. Não se pode desfazer.
          </p>
          {erroApagar && (
            <p className="dialogo-erro" role="alert">
              {erroApagar}
            </p>
          )}
          <div className="dialogo-acoes">
            <button type="button" className="secundario" onClick={() => setApagar(null)}>
              Cancelar
            </button>
            <button type="button" className="perigo-cheio" disabled={aApagar} onClick={confirmarApagar}>
              {aApagar ? 'A apagar…' : 'Apagar categoria'}
            </button>
          </div>
        </Dialogo>
      )}
    </main>
  )
}
