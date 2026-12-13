import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { obterUsuario as eu } from '../api/auth.js'
import { apagarUsuario, listarTodosUsuarios } from '../api/usuarios.js'
import Dialogo from './Dialogo.jsx'
import { nomePapel } from './papeis.js'
import { paramsCom } from './parametros.js'
import '../styles/Tabela.css'
import '../styles/EcraFontes.css'
import '../styles/EcraPainel.css'
import '../styles/EcraUtilizadores.css'

const POR_PAGINA = 20
const data = (iso) => new Date(iso).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric' })
const DIA = 86400000
const PAPEIS = [
  ['usuario', 'Utilizadores'],
  ['nutricionista', 'Nutricionistas'],
  ['admin', 'Administradores'],
]
const semAcentos = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
const iniciais = (nome = '') =>
  nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('')

export default function EcraUtilizadores() {
  const [params, setParams] = useSearchParams()
  const localizacao = useLocation()
  const page = Math.max(parseInt(params.get('page')) || 1, 1)
  const q = (params.get('q') ?? '').trim()
  const papel = PAPEIS.some(([k]) => k === params.get('papel')) ? params.get('papel') : ''
  const pendentes = params.get('conta') === 'pendente'
  const meuId = eu()?.id

  const [texto, setTexto] = useState(q)
  const temporizador = useRef(null)
  const [todos, setTodos] = useState(null) // todas as contas: o contrato não tem filtros nem pesquisa
  const [erro, setErro] = useState(null)
  const [versao, setVersao] = useState(0) // sobe para voltar a pedir a lista
  const [aviso, setAviso] = useState(() => localizacao.state?.aviso ?? '')
  const [apagar, setApagar] = useState(null) // utilizador
  const [erroApagar, setErroApagar] = useState(null)
  const [aApagar, setAApagar] = useState(false)

  useEffect(() => () => clearTimeout(temporizador.current), [])

  useEffect(() => {
    let ativo = true
    listarTodosUsuarios().then(
      (r) => ativo && setTodos(r),
      (e) => ativo && setErro(e.message),
    )
    return () => {
      ativo = false
    }
  }, [versao])

  const [agora] = useState(() => Date.now())
  const resumo = useMemo(() => {
    if (!todos) return null
    const porPapel = { usuario: 0, nutricionista: 0, admin: 0 }
    todos.forEach((u) => {
      porPapel[u.papel] = (porPapel[u.papel] ?? 0) + 1
    })
    return {
      total: todos.length,
      porPapel,
      novos: todos.filter((u) => agora - new Date(u.criado_em).getTime() < 7 * DIA).length,
      pendentes: todos.filter((u) => !u.email_confirmado_em).length,
    }
  }, [todos, agora])

  const filtrados = useMemo(() => {
    if (!todos) return []
    const termo = semAcentos(q)
    return todos.filter(
      (u) =>
        (!papel || u.papel === papel) &&
        (!pendentes || !u.email_confirmado_em) &&
        (!termo || semAcentos(u.nome).includes(termo) || semAcentos(u.email).includes(termo)),
    )
  }, [todos, q, papel, pendentes])

  const paginas = Math.ceil(filtrados.length / POR_PAGINA)
  const visiveis = filtrados.slice((page - 1) * POR_PAGINA, page * POR_PAGINA)
  const temFiltro = Boolean(q || papel || pendentes)

  // Página para lá do fim (ex.: depois de apagar o último da última página)
  useEffect(() => {
    if (todos && page > 1 && page > paginas) {
      setParams((ant) => paramsCom(ant, { page: paginas > 1 ? paginas : '' }), { replace: true })
    }
  }, [todos, page, paginas, setParams])

  function tentarDeNovo() {
    setErro(null)
    setVersao((v) => v + 1)
  }

  function mudar(novos) {
    setAviso('')
    setParams((ant) => paramsCom(ant, { page: '', ...novos }))
  }

  function pesquisar(valor) {
    setTexto(valor)
    clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => mudar({ q: valor.trim() }), 350)
  }

  function limparTudo() {
    clearTimeout(temporizador.current)
    setTexto('')
    mudar({ q: '', papel: '', conta: '' })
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
      setVersao((v) => v + 1)
    } catch (e) {
      setErroApagar(e.message)
    }
    setAApagar(false)
  }

  const n = filtrados.length
  let nota = erro ? '' : 'A carregar…'
  if (todos) {
    nota = temFiltro
      ? `${n} ${n === 1 ? 'resultado' : 'resultados'} em ${resumo.total} contas.`
      : `${resumo.total} ${resumo.total === 1 ? 'conta registada' : 'contas registadas'}.`
  }

  const filtros = resumo && [
    { chave: 'todos', texto: 'Todos', valor: resumo.total, ativo: !papel && !pendentes, aoClicar: () => mudar({ papel: '', conta: '' }) },
    ...PAPEIS.map(([k, nome]) => ({
      chave: k, texto: nome, valor: resumo.porPapel[k], ativo: papel === k && !pendentes,
      aoClicar: () => mudar({ papel: papel === k ? '' : k, conta: '' }),
    })),
    { chave: 'pendente', texto: 'Por confirmar', valor: resumo.pendentes, ativo: pendentes, aoClicar: () => mudar({ papel: '', conta: pendentes ? '' : 'pendente' }) },
  ]

  return (
    <main className="pagina pagina-painel">
      <h1>Utilizadores</h1>
      <p className="pagina-nota" aria-live="polite">
        {nota}
      </p>

      {resumo && (
        <div className="indicadores">
          <div className="indicador">
            <span className="indicador-valor">{resumo.total}</span>
            <span className="indicador-texto">Contas registadas</span>
            <span className="indicador-extra">
              <span className="positivo">+{resumo.novos} nos últimos 7 dias</span>
            </span>
          </div>
          <div className="indicador">
            <span className="indicador-valor">{resumo.porPapel.nutricionista}</span>
            <span className="indicador-texto">Nutricionistas</span>
            <span className="indicador-extra">{Math.round((resumo.porPapel.nutricionista / (resumo.total || 1)) * 100)} % das contas</span>
          </div>
          <div className="indicador">
            <span className="indicador-valor">{resumo.porPapel.admin}</span>
            <span className="indicador-texto">Administradores</span>
            <span className="indicador-extra">Com acesso a este portal</span>
          </div>
          <div className={resumo.pendentes > 0 ? 'indicador destaque' : 'indicador'}>
            <span className="indicador-valor">{resumo.pendentes}</span>
            <span className="indicador-texto">Por confirmar</span>
            <span className="indicador-extra">E-mail ainda não confirmado</span>
          </div>
        </div>
      )}

      <div className="ul-ferramentas">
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
            <button type="button" className="limpar" onClick={() => { clearTimeout(temporizador.current); setTexto(''); mudar({ q: '' }) }} aria-label="Limpar pesquisa">
              ×
            </button>
          )}
        </div>
        {filtros && (
          <div className="ul-filtros" role="group" aria-label="Filtrar por papel ou estado da conta">
            {filtros.map((f) => (
              <button key={f.chave} type="button" className={f.ativo ? 'ul-filtro ativo' : 'ul-filtro'} aria-pressed={f.ativo} onClick={f.aoClicar}>
                {f.texto}
                <span>{f.valor}</span>
              </button>
            ))}
          </div>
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
      ) : todos && n === 0 ? (
        <div className="vazio">
          <p>{temFiltro ? 'Nenhum utilizador corresponde a estes filtros.' : 'Ainda não há utilizadores.'}</p>
          {temFiltro && (
            <button type="button" className="secundario-pequeno" onClick={limparTudo}>
              Limpar filtros
            </button>
          )}
        </div>
      ) : (
        todos && (
          <>
            <div className="tabela-caixa lista-utilizadores">
              <table className="tabela">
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
                  {visiveis.map((u) => (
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

            {paginas > 1 && (
              <nav className="paginacao" aria-label="Páginas">
                <button type="button" disabled={page <= 1} onClick={() => irParaPagina(page - 1)}>
                  Anterior
                </button>
                <span>
                  Página {page} de {paginas}
                </span>
                <button type="button" disabled={page >= paginas} onClick={() => irParaPagina(page + 1)}>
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
