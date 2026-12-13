import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { obterUsuario as eu } from '../api/auth.js'
import { apagarUsuario, listarTodosUsuarios, listarUsuarios } from '../api/usuarios.js'
import Dialogo from './Dialogo.jsx'
import { nomePapel } from './papeis.js'
import { paramsCom } from './parametros.js'
import '../styles/Tabela.css'
import '../styles/EcraFontes.css'
import '../styles/EcraUtilizadores.css'

const POR_PAGINA = 20
const data = (iso) => new Date(iso).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric' })
const semAcentos = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
const iniciais = (nome = '') =>
  nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('')

export default function EcraUtilizadores() {
  const [params, setParams] = useSearchParams()
  const localizacao = useLocation()
  const page = Math.max(parseInt(params.get('page')) || 1, 1)
  const q = (params.get('q') ?? '').trim()
  const chave = JSON.stringify([q, page])
  const meuId = eu()?.id

  const [texto, setTexto] = useState(q)
  const temporizador = useRef(null)
  const todos = useRef({ versao: -1, promessa: null }) // todas as contas, para a pesquisa
  const [lista, setLista] = useState(null)
  const [erro, setErro] = useState(null)
  const [versao, setVersao] = useState(0) // sobe para voltar a pedir a lista
  const [aviso, setAviso] = useState(() => localizacao.state?.aviso ?? '')
  const [apagar, setApagar] = useState(null) // utilizador
  const [erroApagar, setErroApagar] = useState(null)
  const [aApagar, setAApagar] = useState(false)

  useEffect(() => () => clearTimeout(temporizador.current), [])

  useEffect(() => {
    let ativo = true
    let pedido
    if (q) {
      if (todos.current.versao !== versao) todos.current = { versao, promessa: listarTodosUsuarios() }
      pedido = todos.current.promessa.then((contas) => {
        const termo = semAcentos(q)
        const achadas = contas.filter((u) => semAcentos(u.nome).includes(termo) || semAcentos(u.email).includes(termo))
        return {
          total: achadas.length,
          pagina: page,
          paginas: Math.ceil(achadas.length / POR_PAGINA),
          dados: achadas.slice((page - 1) * POR_PAGINA, page * POR_PAGINA),
        }
      })
    } else {
      pedido = listarUsuarios({ page })
    }
    pedido.then(
      (r) => {
        if (!ativo) return
        // Página para lá do fim (ex.: depois de apagar o último da última página)
        if (r.dados.length === 0 && page > 1 && r.paginas > 0) {
          setParams((ant) => paramsCom(ant, { page: r.paginas > 1 ? r.paginas : '' }), { replace: true })
          return
        }
        setLista({ ...r, chave })
      },
      (e) => ativo && setErro(e.message),
    )
    return () => {
      ativo = false
    }
  }, [q, page, versao, chave, setParams])

  const recarregar = () => setVersao((v) => v + 1)
  const aCarregar = !erro && (!lista || lista.chave !== chave)

  function tentarDeNovo() {
    setErro(null)
    todos.current = { versao: -1, promessa: null }
    recarregar()
  }

  function pesquisar(valor) {
    setTexto(valor)
    clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => {
      setAviso('')
      setParams((ant) => paramsCom(ant, { q: valor.trim(), page: '' }))
    }, 350)
  }

  function limpar() {
    clearTimeout(temporizador.current)
    setTexto('')
    setParams((ant) => paramsCom(ant, { q: '', page: '' }))
  }

  function irParaPagina(n) {
    setAviso('')
    setParams((ant) => paramsCom(ant, { page: n > 1 ? n : '' }))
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

  let nota = erro ? '' : 'A carregar…'
  if (lista) {
    const n = lista.total
    nota = q
      ? `${n} ${n === 1 ? 'resultado' : 'resultados'} para “${q}”.`
      : `${n} ${n === 1 ? 'conta registada' : 'contas registadas'}.`
  }

  return (
    <main className="pagina">
      <h1>Utilizadores</h1>
      <p className="pagina-nota">{nota}</p>

      <div className="barra-pesquisa">
        <label htmlFor="util-q" className="so-leitor">
          Pesquisar por nome ou email
        </label>
        <svg className="lupa" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
          <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="m13 13 4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <input
          id="util-q"
          type="search"
          autoComplete="off"
          placeholder="Pesquisar por nome ou email"
          value={texto}
          onChange={(e) => pesquisar(e.target.value)}
        />
        {texto && (
          <button type="button" className="limpar" onClick={limpar} aria-label="Limpar pesquisa">
            ×
          </button>
        )}
      </div>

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
      ) : lista && lista.dados.length === 0 ? (
        <div className="vazio">
          <p>{q ? `Nenhum utilizador corresponde a “${q}”.` : 'Ainda não há utilizadores.'}</p>
          {q && (
            <button type="button" className="secundario-pequeno" onClick={limpar}>
              Limpar pesquisa
            </button>
          )}
        </div>
      ) : (
        lista && (
          <>
            <div className="tabela-caixa lista-utilizadores" aria-busy={aCarregar}>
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
                        <div className="pessoa">
                          <span className={`avatar-lista papel-${u.papel}`} aria-hidden="true">
                            {iniciais(u.nome)}
                          </span>
                          <div>
                            <Link className="ligacao" to={`/utilizadores/${u.id}`} state={{ pagina: page }}>
                              {u.nome}
                            </Link>
                            {u.id === meuId && <span className="selo-eu">tu</span>}
                            <small>{u.email}</small>
                          </div>
                        </div>
                      </td>
                      <td className="col-papel">
                        <span className={`selo-papel papel-${u.papel}`}>{nomePapel(u.papel)}</span>
                      </td>
                      <td className="col-conta">
                        {u.email_confirmado_em ? (
                          <span className="estado-conta ok">Confirmada</span>
                        ) : (
                          <span className="estado-conta pendente">Por confirmar</span>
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
                <button type="button" disabled={page >= lista.paginas} onClick={() => irParaPagina(page + 1)}>
                  Seguinte
                </button>
              </nav>
            )}
          </>
        )
      )}

      {apagar && (
        <Dialogo titulo={`Apagar ${apagar.nome}?`} aoFechar={() => setApagar(null)}>
          <p className="dialogo-texto">
            Isto apaga a conta e todos os dados desta pessoa: receitas, consumos e sessões. Não se pode desfazer.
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
