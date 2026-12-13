import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { listarCategorias } from '../api/categorias.js'
import { aprovarIngrediente, listarIngredientes } from '../api/ingredientes.js'
import DialogoRejeitar from './DialogoRejeitar.jsx'
import { ESTADOS, nomeEstado } from './estados.js'
import { paramsCom } from './parametros.js'
import { STATUS } from './revisao.js'
import '../styles/Tabela.css'
import '../styles/EcraFontes.css'
import '../styles/Ingredientes.css'

const SEPARADORES = STATUS.map((s) => ({ ...s, texto: { pendente: 'Por rever', aprovado: 'Aprovados', rejeitado: 'Rejeitados' }[s.valor] }))
const gramas = (n) => `${Number(n).toLocaleString('pt-PT')} g`

export default function EcraIngredientes() {
  const [params, setParams] = useSearchParams()
  const localizacao = useLocation()

  const status = SEPARADORES.some((s) => s.valor === params.get('status')) ? params.get('status') : 'pendente'
  const categoria = params.get('categoria') ?? ''
  const estado = ESTADOS.some((e) => e.valor === params.get('estado')) ? params.get('estado') : ''
  const origem = ['true', 'false'].includes(params.get('origem')) ? params.get('origem') : ''
  const q = (params.get('q') ?? '').trim()
  const page = Math.max(parseInt(params.get('page')) || 1, 1)
  const chave = JSON.stringify([status, categoria, estado, origem, q, page])

  const [texto, setTexto] = useState(q)
  const temporizador = useRef(null)
  const [categorias, setCategorias] = useState([])
  const [lista, setLista] = useState(null)
  const [erro, setErro] = useState(null)
  const [versao, setVersao] = useState(0)
  const [aviso, setAviso] = useState(() => localizacao.state?.aviso ?? '')
  const [erroAcao, setErroAcao] = useState(null)
  const [aAprovar, setAAprovar] = useState(null)
  const [rejeitar, setRejeitar] = useState(null)

  useEffect(() => {
    let ativo = true
    listarCategorias({ limit: 100 }).then(
      (r) => ativo && setCategorias(r.dados),
      () => {}, // sem a lista, o filtro por categoria fica só com "Todas"
    )
    return () => {
      ativo = false
    }
  }, [])

  useEffect(() => () => clearTimeout(temporizador.current), [])

  useEffect(() => {
    let ativo = true
    listarIngredientes({
      status,
      categoria_id: categoria,
      estado,
      origem_angola: origem,
      q,
      page,
    }).then(
      (r) => {
        if (!ativo) return
        const busca = Array.isArray(r) // com `q` a API devolve um array simples
        const res = busca ? { total: r.length, pagina: 1, paginas: 1, dados: r } : r
        if (!busca && res.dados.length === 0 && page > 1 && res.paginas > 0) {
          setParams((ant) => paramsCom(ant, { page: res.paginas > 1 ? res.paginas : '' }), { replace: true })
          return
        }
        setLista({ ...res, busca, chave })
      },
      (e) => ativo && setErro(e.message),
    )
    return () => {
      ativo = false
    }
  }, [status, categoria, estado, origem, q, page, versao, chave, setParams])

  const recarregar = () => setVersao((v) => v + 1)
  const aCarregar = !erro && (!lista || lista.chave !== chave)
  const nomesCategorias = Object.fromEntries(categorias.map((c) => [c.id, c.nome]))
  const comFiltros = Boolean(categoria || estado || origem || q)

  function mudar(mudancas) {
    setAviso('')
    setErroAcao(null)
    setParams((ant) => paramsCom(ant, { page: '', ...mudancas }))
  }

  function pesquisar(valor) {
    setTexto(valor)
    clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => mudar({ q: valor.trim() }), 350)
  }

  function irParaPagina(n) {
    setAviso('')
    setParams((ant) => paramsCom(ant, { page: n > 1 ? n : '' }))
  }

  function tentarDeNovo() {
    setErro(null)
    recarregar()
  }

  async function aprovar(i) {
    setAviso('')
    setErroAcao(null)
    setAAprovar(i.id)
    try {
      await aprovarIngrediente(i.id)
      setAviso(`${i.nome_principal} aprovado.`)
      recarregar()
    } catch (e) {
      setErroAcao(`${i.nome_principal}: ${e.message}`)
    }
    setAAprovar(null)
  }

  function rejeitado(i) {
    setRejeitar(null)
    setAviso(`${i.nome_principal} rejeitado.`)
    recarregar()
  }

  let nota = ''
  if (lista) {
    const n = lista.total
    if (lista.busca) nota = `${n} ${n === 1 ? 'resultado' : 'resultados'} para “${q}”.`
    else {
      const rotulo = { pendente: ['por rever', 'por rever'], aprovado: ['aprovado', 'aprovados'], rejeitado: ['rejeitado', 'rejeitados'] }[status]
      nota = `${n} ${n === 1 ? rotulo[0] : rotulo[1]}.`
    }
  }

  const vazia = lista && lista.dados.length === 0
  const textoVazio = comFiltros
    ? 'Nenhum ingrediente corresponde à pesquisa e aos filtros.'
    : { pendente: 'Não há ingredientes por rever.', aprovado: 'Ainda não há ingredientes aprovados.', rejeitado: 'Não há ingredientes rejeitados.' }[status]

  return (
    <main className="pagina">
      <div className="pagina-topo">
        <div>
          <h1>Ingredientes</h1>
          <p className="pagina-nota">{erro ? '' : (nota || 'A carregar…')}</p>
        </div>
        <Link className="secundario-pequeno ligacao-botao-pequeno" to="/ingredientes/calculadora">
          Calcular carboidratos
        </Link>
      </div>

      <nav className="separadores" aria-label="Estado da revisão">
        {SEPARADORES.map((s) => (
          <button
            key={s.valor}
            type="button"
            aria-current={s.valor === status ? 'page' : undefined}
            onClick={() => mudar({ status: s.valor === 'pendente' ? '' : s.valor })}
          >
            {s.texto}
          </button>
        ))}
      </nav>

      <div className="filtros">
        <div className="filtro filtro-pesquisa">
          <label htmlFor="ing-q">Pesquisar por nome</label>
          <input id="ing-q" type="search" value={texto} onChange={(e) => pesquisar(e.target.value)} />
        </div>
        <div className="filtro">
          <label htmlFor="ing-f-cat">Categoria</label>
          <select id="ing-f-cat" value={categoria} onChange={(e) => mudar({ categoria: e.target.value })}>
            <option value="">Todas</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>
        <div className="filtro">
          <label htmlFor="ing-f-estado">Estado</label>
          <select id="ing-f-estado" value={estado} onChange={(e) => mudar({ estado: e.target.value })}>
            <option value="">Todos</option>
            {ESTADOS.map((e) => (
              <option key={e.valor} value={e.valor}>
                {e.texto}
              </option>
            ))}
          </select>
        </div>
        <div className="filtro">
          <label htmlFor="ing-f-origem">Origem</label>
          <select id="ing-f-origem" value={origem} onChange={(e) => mudar({ origem: e.target.value })}>
            <option value="">Todas</option>
            <option value="true">Angolana</option>
            <option value="false">Outra</option>
          </select>
        </div>
      </div>

      <p className="aviso" role="status">
        {aviso}
      </p>
      {erroAcao && (
        <p className="dialogo-erro erro-acao" role="alert">
          {erroAcao}
        </p>
      )}

      {erro ? (
        <div className="painel-erro" role="alert">
          <p>Não foi possível carregar os ingredientes. {erro}.</p>
          <button type="button" onClick={tentarDeNovo}>
            Tentar novamente
          </button>
        </div>
      ) : vazia ? (
        <div className="vazio">
          <p>{textoVazio}</p>
        </div>
      ) : (
        lista && (
          <>
            <div className="tabela-caixa" aria-busy={aCarregar}>
              <table className={aCarregar ? 'tabela a-carregar' : 'tabela'}>
                <caption className="so-leitor">Ingredientes, por ordem alfabética</caption>
                <thead>
                  <tr>
                    <th scope="col">Ingrediente</th>
                    <th scope="col">Carboidratos</th>
                    <th scope="col" className="col-criado">
                      Fibra
                    </th>
                    <th scope="col" className="col-criado">
                      Origem
                    </th>
                    {status === 'pendente' && (
                      <th scope="col">
                        <span className="so-leitor">Ações</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {lista.dados.map((i) => (
                    <tr key={i.id}>
                      <td>
                        <div className="com-miniatura">
                          {i.imagem_url ? (
                            <img className="miniatura" src={i.imagem_url} alt="" loading="lazy" />
                          ) : (
                            <span className="miniatura sem-foto" aria-hidden="true">
                              {i.nome_principal[0]}
                            </span>
                          )}
                          <div>
                            <Link className="ligacao" to={`/ingredientes/${i.id}`}>
                              {i.nome_principal}
                            </Link>
                            <small>
                              {nomeEstado(i.estado)}
                              {nomesCategorias[i.categoria_id] ? ` · ${nomesCategorias[i.categoria_id]}` : ''}
                            </small>
                            {i.status === 'rejeitado' && i.motivo_rejeicao && (
                              <small className="motivo">Motivo: {i.motivo_rejeicao}</small>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>{gramas(i.carbo_100g)}</td>
                      <td className="col-criado">{gramas(i.fibra_100g)}</td>
                      <td className="col-criado">{i.origem_angola ? 'Angolana' : 'Outra'}</td>
                      {status === 'pendente' && (
                        <td className="acoes">
                          <button type="button" className="aprovar" disabled={aAprovar === i.id} onClick={() => aprovar(i)}>
                            {aAprovar === i.id ? 'A aprovar…' : 'Aprovar'}
                          </button>
                          <button type="button" className="perigo" onClick={() => setRejeitar(i)}>
                            Rejeitar
                          </button>
                        </td>
                      )}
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

      {rejeitar && <DialogoRejeitar ingrediente={rejeitar} aoFechar={() => setRejeitar(null)} aoRejeitar={rejeitado} />}
    </main>
  )
}
