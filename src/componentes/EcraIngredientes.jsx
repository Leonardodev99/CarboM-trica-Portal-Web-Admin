import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { listarCategorias } from '../api/categorias.js'
import { aprovarIngrediente, carregarEstatisticasIngredientes, listarIngredientes } from '../api/ingredientes.js'
import DialogoRejeitar from './DialogoRejeitar.jsx'
import { ESTADOS, nomeEstado } from './estados.js'
import { BarraSegmentada, BarrasOrdenadas, CartaoGrafico, Colunas, Pizza } from './graficos.jsx'
import { COR, numero } from './graficosBase.js'
import { paramsCom } from './parametros.js'
import { STATUS } from './revisao.js'
import '../styles/Tabela.css'
import '../styles/EcraFontes.css'
import '../styles/EcraPainel.css'
import '../styles/Ingredientes.css'

const SEPARADORES = STATUS.map((s) => ({ ...s, texto: { pendente: 'Por rever', aprovado: 'Aprovados', rejeitado: 'Rejeitados' }[s.valor] }))
const FAIXAS = [
  ['0–10', 0, 10],
  ['10–20', 10, 20],
  ['20–30', 20, 30],
  ['30–40', 30, 40],
  ['40–50', 40, 50],
  ['50+', 50, Infinity],
]
const COR_ESTADO = { cru: COR.azul, cozido: COR.laranja, seco: COR.aqua, frito: COR.amarelo }
const pc = (parte, todo) => (todo ? Math.round((parte / todo) * 100) : 0)
const casas = (n) => Math.round(n * 10) / 10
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
  const [estat, setEstat] = useState(null) // todas as listas, para indicadores e gráficos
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
    carregarEstatisticasIngredientes().then(
      (r) => ativo && setEstat(r),
      () => {}, // sem estatísticas, a fila de revisão continua a funcionar
    )
    return () => {
      ativo = false
    }
  }, [versao])

  const resumo = useMemo(() => {
    if (!estat) return null
    const { pendentes, aprovados, rejeitados } = estat
    const todos = pendentes.length + aprovados.length + rejeitados.length
    const decididos = aprovados.length + rejeitados.length
    const angolanos = aprovados.filter((i) => i.origem_angola).length
    const comFoto = aprovados.filter((i) => i.imagem_url).length
    const faixas = FAIXAS.map(([rotulo, de, ate]) => ({
      rotulo: `${rotulo} g por 100 g`,
      curto: rotulo,
      valor: aprovados.filter((i) => i.carbo_100g >= de && i.carbo_100g < ate).length,
    }))
    const estados = ESTADOS.map((e) => ({ rotulo: e.texto, valor: aprovados.filter((i) => i.estado === e.valor).length, cor: COR_ESTADO[e.valor] }))
    const top = [...aprovados]
      .sort((a, b) => b.carbo_100g - a.carbo_100g)
      .slice(0, 8)
      .map((i) => ({ rotulo: `${i.nome_principal} (${nomeEstado(i.estado).toLowerCase()})`, valor: casas(i.carbo_100g), para: `/ingredientes/${i.id}` }))
    return {
      todos,
      n: { pendente: pendentes.length, aprovado: aprovados.length, rejeitado: rejeitados.length },
      taxa: pc(aprovados.length, decididos),
      angolanos,
      comFoto,
      faixas,
      estados,
      top,
      carboMedio: aprovados.length ? aprovados.reduce((t, i) => t + Number(i.carbo_100g), 0) / aprovados.length : 0,
    }
  }, [estat])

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
    <main className="pagina pagina-painel">
      <div className="pagina-topo">
        <div>
          <h1>Ingredientes</h1>
          <p className="pagina-nota">{erro ? '' : (nota || 'A carregar…')}</p>
        </div>
        <Link className="secundario-pequeno ligacao-botao-pequeno" to="/ingredientes/calculadora">
          Calcular carboidratos
        </Link>
      </div>

      {resumo && (
        <>
          <div className="indicadores">
            <button type="button" className={resumo.n.pendente > 0 ? 'indicador destaque' : 'indicador'} aria-pressed={status === 'pendente'} onClick={() => mudar({ status: '' })}>
              <span className="indicador-valor">{resumo.n.pendente}</span>
              <span className="indicador-texto">Por rever</span>
              <span className="indicador-extra">À espera de decisão</span>
            </button>
            <button type="button" className="indicador" aria-pressed={status === 'aprovado'} onClick={() => mudar({ status: 'aprovado' })}>
              <span className="indicador-valor">{numero(resumo.n.aprovado)}</span>
              <span className="indicador-texto">Aprovados</span>
              <span className="indicador-extra">
                {pc(resumo.angolanos, resumo.n.aprovado)} % de origem angolana · {pc(resumo.comFoto, resumo.n.aprovado)} % com foto
              </span>
            </button>
            <button type="button" className="indicador" aria-pressed={status === 'rejeitado'} onClick={() => mudar({ status: 'rejeitado' })}>
              <span className="indicador-valor">{resumo.n.rejeitado}</span>
              <span className="indicador-texto">Rejeitados</span>
              <span className="indicador-extra">Com o motivo registado</span>
            </button>
            <div className="indicador">
              <span className="indicador-valor">{resumo.taxa} %</span>
              <span className="indicador-texto">Taxa de aprovação</span>
              <span className="indicador-extra">Carboidratos médios: {numero(casas(resumo.carboMedio))} g por 100 g</span>
            </div>
          </div>

          <details className="ing-graficos" open>
            <summary>Gráficos e estatísticas</summary>
            <div className="graficos">
              <CartaoGrafico
                titulo="Ingredientes por estado de revisão"
                nota={`${numero(resumo.todos)} ingredientes propostos até agora.`}
                tabela={{
                  colunas: ['Estado', 'Ingredientes'],
                  linhas: [['Aprovados', numero(resumo.n.aprovado)], ['Por rever', numero(resumo.n.pendente)], ['Rejeitados', numero(resumo.n.rejeitado)]],
                }}
              >
                <Pizza
                  partes={[
                    { rotulo: 'Aprovados', valor: resumo.n.aprovado, cor: COR.azul },
                    { rotulo: 'Por rever', valor: resumo.n.pendente, cor: COR.laranja },
                    { rotulo: 'Rejeitados', valor: resumo.n.rejeitado, cor: COR.aqua },
                  ]}
                  descricao="Ingredientes por estado de revisão"
                  rotuloTotal="ingredientes"
                />
              </CartaoGrafico>

              <CartaoGrafico
                titulo="Aprovados por estado do alimento"
                nota="Cru, cozido, seco ou frito."
                tabela={{ colunas: ['Estado', 'Ingredientes'], linhas: resumo.estados.map((e) => [e.rotulo, numero(e.valor)]) }}
              >
                <BarraSegmentada partes={resumo.estados} descricao="Ingredientes aprovados por estado do alimento" />
              </CartaoGrafico>

              <CartaoGrafico
                className="largo"
                titulo="Carboidratos nos ingredientes aprovados"
                nota="Quantos ingredientes há em cada faixa de gramas de carboidratos por 100 g."
                tabela={{ colunas: ['Faixa', 'Ingredientes'], linhas: resumo.faixas.map((f) => [f.rotulo, numero(f.valor)]) }}
              >
                <Colunas dados={resumo.faixas} descricao="Ingredientes aprovados por faixa de carboidratos" />
              </CartaoGrafico>

              <CartaoGrafico
                className="largo"
                titulo="Os que têm mais carboidratos"
                nota="Os 8 ingredientes aprovados com mais gramas de carboidratos por 100 g."
                tabela={{ colunas: ['Ingrediente', 'g por 100 g'], linhas: resumo.top.map((t) => [t.rotulo, numero(t.valor)]) }}
              >
                <BarrasOrdenadas dados={resumo.top} unidade=" g" />
              </CartaoGrafico>
            </div>
          </details>
        </>
      )}

      <nav className="separadores" aria-label="Estado da revisão">
        {SEPARADORES.map((s) => (
          <button
            key={s.valor}
            type="button"
            aria-current={s.valor === status ? 'page' : undefined}
            onClick={() => mudar({ status: s.valor === 'pendente' ? '' : s.valor })}
          >
            {s.texto}
            {resumo && <span className="ing-contagem">{resumo.n[s.valor]}</span>}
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
