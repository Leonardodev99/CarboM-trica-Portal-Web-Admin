import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { obterUsuario as eu } from '../api/auth.js'
import { apagarUsuario, listarUsuarios } from '../api/usuarios.js'
import Dialogo from './Dialogo.jsx'
import DetalheUtilizador from './DetalheUtilizador.jsx'
import { nomePapel } from './papeis.js'
import '../styles/Tabela.css'
import '../styles/EcraUtilizadores.css'

const data = (iso) =>
  new Date(iso).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric' })

export default function EcraUtilizadores() {
  const [params, setParams] = useSearchParams()
  const page = Math.max(parseInt(params.get('page')) || 1, 1)
  const meuId = eu()?.id

  const [lista, setLista] = useState(null)
  const [erro, setErro] = useState(null)
  const [versao, setVersao] = useState(0) // sobe para voltar a pedir a lista
  const [aviso, setAviso] = useState('')
  const [detalhe, setDetalhe] = useState(null) // id
  const [apagar, setApagar] = useState(null) // utilizador
  const [erroApagar, setErroApagar] = useState(null)
  const [aApagar, setAApagar] = useState(false)

  useEffect(() => {
    let ativo = true
    listarUsuarios({ page }).then(
      (r) => {
        if (!ativo) return
        // Página para lá do fim (ex.: depois de apagar o último da última página)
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

  function papelMudado(u) {
    setDetalhe(null)
    setAviso(`O papel de ${u.nome} passou a ${nomePapel(u.papel).toLowerCase()}.`)
    recarregar()
  }

  function pedirApagar(u) {
    setErroApagar(null)
    setApagar(u)
  }

  async function confirmarApagar() {
    setAApagar(true)
    setErroApagar(null)
    try {
      await apagarUsuario(apagar.id)
      setAviso(`A conta de ${apagar.nome} foi apagada.`)
      setApagar(null)
      recarregar()
    } catch (e) {
      setErroApagar(e.message)
    }
    setAApagar(false)
  }

  return (
    <main className="pagina">
      <h1>Utilizadores</h1>
      <p className="pagina-nota">
        {lista ? `${lista.total} contas registadas.` : erro ? '' : 'A carregar…'}
      </p>

      <p className="aviso" role="status">
        {aviso}
      </p>

      {erro ? (
        <div className="painel-erro" role="alert">
          <p>Não foi possível carregar os utilizadores. {erro}.</p>
          <button type="button" onClick={tentarDeNovo}>
            Tentar novamente
          </button>
        </div>
      ) : (
        lista && (
          <>
            <div className="tabela-caixa" aria-busy={aCarregar}>
              <table className={aCarregar ? 'tabela a-carregar' : 'tabela'}>
                <caption className="so-leitor">Lista de utilizadores, mais recentes primeiro</caption>
                <thead>
                  <tr>
                    <th scope="col">Utilizador</th>
                    <th scope="col">Papel</th>
                    <th scope="col" className="col-conta">
                      Conta
                    </th>
                    <th scope="col" className="col-criado">
                      Criado em
                    </th>
                    <th scope="col">
                      <span className="so-leitor">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lista.dados.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <button type="button" className="ligacao" onClick={() => setDetalhe(u.id)}>
                          {u.nome}
                          {u.id === meuId && <span className="eu"> (tu)</span>}
                        </button>
                        <small>{u.email}</small>
                      </td>
                      <td>
                        <span className={`selo-papel papel-${u.papel}`}>{nomePapel(u.papel)}</span>
                      </td>
                      <td className="col-conta">
                        {u.email_confirmado_em ? (
                          'Confirmada'
                        ) : (
                          <span className="selo-pendente">Por confirmar</span>
                        )}
                      </td>
                      <td className="col-criado">{data(u.criado_em)}</td>
                      <td className="acoes">
                        {u.id !== meuId && (
                          <button type="button" className="perigo" onClick={() => pedirApagar(u)}>
                            Apagar
                          </button>
                        )}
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
                <button
                  type="button"
                  disabled={page >= lista.paginas}
                  onClick={() => irParaPagina(page + 1)}
                >
                  Seguinte
                </button>
              </nav>
            )}
          </>
        )
      )}

      {detalhe && (
        <DetalheUtilizador
          id={detalhe}
          ehEu={detalhe === meuId}
          aoFechar={() => setDetalhe(null)}
          aoMudarPapel={papelMudado}
        />
      )}

      {apagar && (
        <Dialogo titulo={`Apagar ${apagar.nome}?`} aoFechar={() => setApagar(null)}>
          <p className="dialogo-texto">
            Isto apaga a conta e todos os dados desta pessoa: receitas, consumos e sessões. Não
            se pode desfazer.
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
              {aApagar ? 'A apagar…' : 'Apagar utilizador'}
            </button>
          </div>
        </Dialogo>
      )}
    </main>
  )
}
