import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { carregarEstatisticasModeracao, listarReceitas } from '../api/moderacao.js'
import { BarrasOrdenadas, CartaoGrafico, Colunas, Pizza } from './graficos.jsx'
import { COR, numero } from './graficosBase.js'
import { paramsCom } from './parametros.js'
import { SEPARADORES_MOD, data, textoDenuncias } from './estadosReceita.js'
import '../styles/Tabela.css'
import '../styles/EcraFontes.css'
import '../styles/Ingredientes.css'
import '../styles/EcraPainel.css'
import '../styles/Moderacao.css'

const DIA = 86400000
const SEMANAS = 6
const dia = (t) => new Date(t).toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' })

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
  const [estat, setEstat] = useState(null) // todas as receitas, para indicadores e gráficos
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

  useEffect(() => {
    let ativo = true
    carregarEstatisticasModeracao().then(
      (r) => ativo && setEstat(r),
      () => {}, // sem estatísticas, a fila continua a funcionar
    )
    return () => {
      ativo = false
    }
  }, [versao])

  const [agora] = useState(() => Date.now())
  const resumo = useMemo(() => {
    if (!estat) return null
    const { publicas, ocultadas } = estat
    const denunciadas = publicas.filter((r) => r.denuncias_abertas > 0)
    const revisao = ocultadas.filter((r) => r.moderacao?.revisao_pedida_em)
    const todas = [...publicas, ...ocultadas]
    const semanas = Array.from({ length: SEMANAS }, (_, k) => {
      const w = SEMANAS - 1 - k
      return {
        rotulo: `Semana de ${dia(agora - (w * 7 + 6) * DIA)}`,
        curto: w === 0 ? 'Agora' : dia(agora - (w * 7 + 6) * DIA),
        valor: todas.filter((r) => {
          const idade = Math.floor((agora - new Date(r.criada_em).getTime()) / DIA)
          return idade >= w * 7 && idade < w * 7 + 7
        }).length,
      }
    })
    const motivos = new Map()
    ocultadas.forEach((r) => {
      const m = r.moderacao?.motivo?.trim()
      if (m) motivos.set(m, (motivos.get(m) ?? 0) + 1)
    })
    return {
      total: todas.length,
      n: { denunciadas: denunciadas.length, revisao_pedida: revisao.length, publicas: publicas.length, ocultadas: ocultadas.length },
      denunciasAbertas: denunciadas.reduce((t, r) => t + r.denuncias_abertas, 0),
      situacao: [
        { rotulo: 'Públicas', valor: publicas.length - denunciadas.length, cor: COR.azul },
        { rotulo: 'Denunciadas', valor: denunciadas.length, cor: COR.laranja },
        { rotulo: 'Ocultadas', valor: ocultadas.length - revisao.length, cor: COR.aqua },
        { rotulo: 'Revisão pedida', valor: revisao.length, cor: COR.amarelo },
      ],
      semanas,
      maisDenunciadas: [...denunciadas]
        .sort((a, b) => b.denuncias_abertas - a.denuncias_abertas)
        .slice(0, 6)
        .map((r) => ({ rotulo: r.nome, valor: r.denuncias_abertas, para: `/moderacao/${r.id}` })),
      motivos: [...motivos].sort((a, b) => b[1] - a[1]).map(([rotulo, valor]) => ({ rotulo, valor })),
    }
  }, [estat, agora])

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
    <main className="pagina pagina-painel">
      <h1>Moderação</h1>
      <p className="pagina-nota">{erro ? '' : nota}</p>

      {resumo && (
        <>
          <div className="indicadores">
            <button type="button" className={resumo.n.denunciadas > 0 ? 'indicador destaque' : 'indicador'} aria-pressed={estado === 'denunciadas'} onClick={() => mudar({ estado: '' })}>
              <span className="indicador-valor">{resumo.n.denunciadas}</span>
              <span className="indicador-texto">Receitas denunciadas</span>
              <span className="indicador-extra">{resumo.denunciasAbertas} denúncias abertas</span>
            </button>
            <button type="button" className={resumo.n.revisao_pedida > 0 ? 'indicador destaque' : 'indicador'} aria-pressed={estado === 'revisao_pedida'} onClick={() => mudar({ estado: 'revisao_pedida' })}>
              <span className="indicador-valor">{resumo.n.revisao_pedida}</span>
              <span className="indicador-texto">Revisão pedida</span>
              <span className="indicador-extra">Autores a contestar a ocultação</span>
            </button>
            <button type="button" className="indicador" aria-pressed={estado === 'publicas'} onClick={() => mudar({ estado: 'publicas' })}>
              <span className="indicador-valor">{resumo.n.publicas}</span>
              <span className="indicador-texto">Receitas públicas</span>
              <span className="indicador-extra">{resumo.n.denunciadas} com denúncias abertas</span>
            </button>
            <button type="button" className="indicador" aria-pressed={estado === 'ocultadas'} onClick={() => mudar({ estado: 'ocultadas' })}>
              <span className="indicador-valor">{resumo.n.ocultadas}</span>
              <span className="indicador-texto">Receitas ocultadas</span>
              <span className="indicador-extra">{resumo.n.revisao_pedida} com revisão pedida</span>
            </button>
          </div>

          <details className="ing-graficos" open>
            <summary>Gráficos e estatísticas</summary>
            <div className="graficos">
              <CartaoGrafico
                titulo="Receitas por situação"
                nota={`${numero(resumo.total)} receitas no total.`}
                tabela={{ colunas: ['Situação', 'Receitas'], linhas: resumo.situacao.map((p) => [p.rotulo, numero(p.valor)]) }}
              >
                <Pizza partes={resumo.situacao} descricao="Receitas por situação" rotuloTotal="receitas" />
              </CartaoGrafico>

              <CartaoGrafico
                titulo="Receitas criadas por semana"
                nota="Últimas 6 semanas, públicas e ocultadas."
                tabela={{ colunas: ['Semana', 'Receitas'], linhas: resumo.semanas.map((w) => [w.rotulo, numero(w.valor)]) }}
              >
                <Colunas dados={resumo.semanas} descricao="Receitas criadas por semana" />
              </CartaoGrafico>

              <CartaoGrafico
                titulo="Receitas mais denunciadas"
                nota="Denúncias abertas por receita."
                tabela={{ colunas: ['Receita', 'Denúncias abertas'], linhas: resumo.maisDenunciadas.map((r) => [r.rotulo, numero(r.valor)]) }}
              >
                {resumo.maisDenunciadas.length > 0 ? (
                  <BarrasOrdenadas dados={resumo.maisDenunciadas} cor={COR.laranja} />
                ) : (
                  <p className="grafico-nota">Nenhuma receita tem denúncias abertas.</p>
                )}
              </CartaoGrafico>

              <CartaoGrafico
                titulo="Motivos das ocultações"
                nota="Porque foram ocultadas as receitas que estão fora da vista pública."
                tabela={{ colunas: ['Motivo', 'Receitas'], linhas: resumo.motivos.map((m) => [m.rotulo, numero(m.valor)]) }}
              >
                {resumo.motivos.length > 0 ? (
                  <BarrasOrdenadas dados={resumo.motivos} cor={COR.aqua} empilhado />
                ) : (
                  <p className="grafico-nota">Não há receitas ocultadas.</p>
                )}
              </CartaoGrafico>
            </div>
          </details>
        </>
      )}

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
