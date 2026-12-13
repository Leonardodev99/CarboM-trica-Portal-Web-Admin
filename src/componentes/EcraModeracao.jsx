import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { listarReceitas } from '../api/moderacao.js'
import { paramsCom } from './parametros.js'
import { SEPARADORES_MOD, data, textoDenuncias } from './estadosReceita.js'
import '../styles/Tabela.css'
import '../styles/EcraFontes.css'
import '../styles/Ingredientes.css'
import '../styles/Moderacao.css'

function Situacao({ r }) {
  if (r.publica) {
    return r.denuncias_abertas > 0 ? (
      <span className="selo-mod selo-denuncia">{textoDenuncias(r.denuncias_abertas)}</span>
    ) : (
      <span className="selo-mod selo-publica">Pública</span>
    )
  }
  return (
    <>
      <span className="selo-mod selo-oculta">Ocultada em {data(r.moderacao.ocultada_em)}</span>
      {r.moderacao.revisao_pedida_em && (
        <span className="selo-mod selo-revisao">Revisão pedida em {data(r.moderacao.revisao_pedida_em)}</span>
      )}
    </>
  )
}

export default function EcraModeracao() {
  const [params, setParams] = useSearchParams()
  const estado = SEPARADORES_MOD.some((s) => s.valor === params.get('estado')) ? params.get('estado') : 'denunciadas'
  const q = (params.get('q') ?? '').trim()
  const page = Math.max(parseInt(params.get('page')) || 1, 1)
  const chave = JSON.stringify([estado, q, page])

  const [texto, setTexto] = useState(q)
  const temporizador = useRef(null)
  const [lista, setLista] = useState(null)
  const [contagens, setContagens] = useState({})
  const [erro, setErro] = useState(null)
  const [versao, setVersao] = useState(0)

  useEffect(() => () => clearTimeout(temporizador.current), [])

  useEffect(() => {
    let ativo = true
    listarReceitas({ estado, q, page }).then(
      (r) => {
        if (!ativo) return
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
  }, [estado, q, page, versao, chave, setParams])

  // Números nos separadores que pedem trabalho
  useEffect(() => {
    let ativo = true
    Promise.all(['denunciadas', 'revisao_pedida'].map((e) => listarReceitas({ estado: e, limit: 1 }))).then(
      ([d, r]) => ativo && setContagens({ denunciadas: d.total, revisao_pedida: r.total }),
      () => {}, // sem contagens, os separadores ficam só com o nome
    )
    return () => {
      ativo = false
    }
  }, [versao])

  const aCarregar = !erro && (!lista || lista.chave !== chave)
  const separador = SEPARADORES_MOD.find((s) => s.valor === estado)

  function mudar(mudancas) {
    setParams((ant) => paramsCom(ant, { page: '', ...mudancas }))
  }

  function pesquisar(valor) {
    setTexto(valor)
    clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => mudar({ q: valor.trim() }), 350)
  }

  function irParaPagina(n) {
    setParams((ant) => paramsCom(ant, { page: n > 1 ? n : '' }))
  }

  const n = lista?.total
  const nota = lista ? `${n} ${n === 1 ? 'receita' : 'receitas'}${q ? ` para “${q}”` : ''}.` : 'A carregar…'
  const textoVazio = q
    ? 'Nenhuma receita corresponde à pesquisa.'
    : {
        denunciadas: 'Nenhuma receita tem denúncias abertas.',
        ocultadas: 'Não há receitas ocultadas.',
        revisao_pedida: 'Ninguém pediu revisão.',
        publicas: 'Não há receitas públicas.',
      }[estado]

  return (
    <main className="pagina">
      <h1>Moderação</h1>
      <p className="pagina-nota">{erro ? '' : nota}</p>

      <nav className="separadores" aria-label="Fila de moderação">
        {SEPARADORES_MOD.map((s) => (
          <button
            key={s.valor}
            type="button"
            aria-current={s.valor === estado ? 'page' : undefined}
            onClick={() => mudar({ estado: s.valor === 'denunciadas' ? '' : s.valor })}
          >
            {s.texto}
            {contagens[s.valor] > 0 && <span className="contagem">{contagens[s.valor]}</span>}
          </button>
        ))}
      </nav>

      <div className="filtros">
        <div className="filtro filtro-pesquisa">
          <label htmlFor="mod-q">Pesquisar por nome</label>
          <input id="mod-q" type="search" value={texto} onChange={(e) => pesquisar(e.target.value)} />
        </div>
      </div>
      <p className="nota-ordem">{separador.ordem}</p>

      {erro ? (
        <div className="painel-erro" role="alert">
          <p>Não foi possível carregar as receitas. {erro}.</p>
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
      ) : lista && lista.dados.length === 0 ? (
        <div className="vazio">
          <p>{textoVazio}</p>
        </div>
      ) : (
        lista && (
          <>
            <div className="tabela-caixa" aria-busy={aCarregar}>
              <table className={aCarregar ? 'tabela a-carregar' : 'tabela'}>
                <caption className="so-leitor">Receitas, {separador.ordem.toLowerCase()}</caption>
                <thead>
                  <tr>
                    <th scope="col">Receita</th>
                    <th scope="col">Situação</th>
                    <th scope="col" className="col-criado">
                      Criada em
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lista.dados.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <div className="com-miniatura">
                          {r.imagem_url ? (
                            <img className="miniatura" src={r.imagem_url} alt="" loading="lazy" />
                          ) : (
                            <span className="miniatura sem-foto" aria-hidden="true">
                              {r.nome[0]}
                            </span>
                          )}
                          <div>
                            <Link className="ligacao" to={`/moderacao/${r.id}`}>
                              {r.nome}
                            </Link>
                            <small>
                              de {r.autor.nome} · {r.num_porcoes} porções · {String(r.carbo_por_porcao_g).replace('.', ',')} g de carboidratos por porção
                            </small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <Situacao r={r} />
                      </td>
                      <td className="col-criado">{data(r.criada_em)}</td>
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
    </main>
  )
}
