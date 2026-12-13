import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apagarFonte, carregarFontes } from '../api/fontes.js'
import Dialogo from './Dialogo.jsx'
import FormularioFonte from './FormularioFonte.jsx'
import { BarraSegmentada, BarrasOrdenadas, CartaoGrafico, Pizza } from './graficos.jsx'
import { COR, numero } from './graficosBase.js'
import { NIVEIS, nomeNivel } from './niveis.js'
import '../styles/Tabela.css'
import '../styles/EcraFontes.css'
import '../styles/EcraPainel.css'

// Cor fixa por nível de confiança, igual em todos os gráficos
const FEM = { alto: 'alta', medio: 'média', baixo: 'baixa' }
const COR_NIVEL = { alto: COR.azul, medio: COR.amarelo, baixo: COR.laranja }

/** Só endereços http(s): nunca se cria uma ligação a partir de outro esquema. */
function enderecoSeguro(texto) {
  try {
    const u = new URL(texto)
    return u.protocol === 'http:' || u.protocol === 'https:' ? u : null
  } catch {
    return null
  }
}

function CartaoFonte({ f, maximo, aEditar, aApagar }) {
  const total = f.aprovados + f.pendentes
  const site = f.site_oficial ? enderecoSeguro(f.site_oficial) : null
  return (
    <article className="fonte-cartao">
      <header>
        <h3>{f.nome}</h3>
        <span className={`selo-nivel nivel-${f.nivel_confianca}`}>{nomeNivel(f.nivel_confianca)}</span>
      </header>
      {f.referencia && <p className="fonte-ref">{f.referencia}</p>}
      <p className="fonte-site">
        {site ? (
          <a href={site.href} target="_blank" rel="noopener noreferrer">
            {site.hostname.replace(/^www\./, '')}
            <span className="so-leitor"> (abre num novo separador)</span>
          </a>
        ) : (
          <span className="fonte-sem-site">Sem site oficial registado</span>
        )}
        {f.ano && <span className="fonte-ano">{f.ano}</span>}
      </p>
      <div className="fonte-uso">
        <div className="fonte-uso-linha">
          <strong>{numero(total)}</strong>
          <span>{total === 1 ? 'ingrediente' : 'ingredientes'}</span>
          {f.pendentes > 0 && <span className="fonte-pend">{f.pendentes} por rever</span>}
        </div>
        <span className="fonte-trilho" aria-hidden="true">
          <span style={{ width: `${maximo ? (total / maximo) * 100 : 0}%`, background: COR_NIVEL[f.nivel_confianca] }} />
        </span>
      </div>
      <footer>
        <Link className="secundario-pequeno ligacao-botao-pequeno" to={`/importar?fonte=${f.id}`}>
          Importar CSV
        </Link>
        <button type="button" className="secundario-pequeno" onClick={() => aEditar(f)}>
          Editar
        </button>
        <button type="button" className="perigo" onClick={() => aApagar(f)}>
          Apagar
        </button>
      </footer>
    </article>
  )
}

export default function EcraFontes() {
  const [params, setParams] = useSearchParams()
  const nivel = NIVEIS.some((n) => n.valor === params.get('nivel')) ? params.get('nivel') : ''

  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState(null)
  const [aviso, setAviso] = useState('')
  const [formulario, setFormulario] = useState(null) // { fonte } (fonte nula = criar)
  const [apagar, setApagar] = useState(null)
  const [erroApagar, setErroApagar] = useState(null)
  const [aApagar, setAApagar] = useState(false)

  const carregar = useCallback(() => {
    carregarFontes().then(
      (r) => {
        setDados(r)
        setErro(null)
      },
      (e) => setErro(e.message),
    )
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  const resumo = useMemo(() => {
    if (!dados) return null
    const { fontes, semFonte } = dados
    const porNivel = { alto: 0, medio: 0, baixo: 0 }
    const ingNivel = { alto: 0, medio: 0, baixo: 0 }
    fontes.forEach((f) => {
      porNivel[f.nivel_confianca] += 1
      ingNivel[f.nivel_confianca] += f.aprovados + f.pendentes
    })
    const comFonte = fontes.reduce((t, f) => t + f.aprovados + f.pendentes, 0)
    const semF = semFonte.aprovados + semFonte.pendentes
    const maisUsada = [...fontes].sort((a, b) => b.aprovados + b.pendentes - (a.aprovados + a.pendentes))[0]
    return { porNivel, ingNivel, comFonte, semF, maisUsada, todos: comFonte + semF }
  }, [dados])

  function mudarFiltro(valor) {
    setAviso('')
    setParams(valor ? { nivel: valor } : {})
  }

  function guardada(fonte, nova) {
    setFormulario(null)
    setAviso(`Fonte ${fonte.nome} ${nova ? 'criada' : 'atualizada'}.`)
    carregar()
  }

  function pedirApagar(fonte) {
    setErroApagar(null)
    setApagar(fonte)
  }

  async function confirmarApagar() {
    setAApagar(true)
    setErroApagar(null)
    try {
      await apagarFonte(apagar.id)
      setAviso(`Fonte ${apagar.nome} apagada.`)
      setApagar(null)
      carregar()
    } catch (e) {
      setErroApagar(e.message)
    }
    setAApagar(false)
  }

  const fontes = dados?.fontes ?? []
  const visiveis = fontes.filter((f) => !nivel || f.nivel_confianca === nivel)
  const maximo = Math.max(...fontes.map((f) => f.aprovados + f.pendentes), 0)

  // Gráficos
  const partesNivel = NIVEIS.map((n) => ({ rotulo: n.texto, valor: resumo?.porNivel[n.valor] ?? 0, cor: COR_NIVEL[n.valor] }))
  const barras = fontes
    .map((f) => ({ rotulo: f.nome, valor: f.aprovados + f.pendentes }))
    .sort((a, b) => b.valor - a.valor || a.rotulo.localeCompare(b.rotulo, 'pt'))
  const partesIng = resumo && [
    ...NIVEIS.map((n) => ({ rotulo: `Confiança ${FEM[n.valor]}`, valor: resumo.ingNivel[n.valor], cor: COR_NIVEL[n.valor] })),
    { rotulo: 'Sem fonte', valor: resumo.semF, cor: COR.aqua },
  ]
  const tabela = (partes, extra = 'Total') => ({ colunas: ['Parte', extra], linhas: partes.map((p) => [p.rotulo, numero(p.valor)]) })

  return (
    <main className="pagina pagina-painel">
      <div className="pagina-topo">
        <div>
          <h1>Fontes de dados</h1>
          <p className="pagina-nota" aria-live="polite">
            {dados
              ? `${fontes.length} ${fontes.length === 1 ? 'fonte' : 'fontes'} de onde vêm os valores nutricionais.`
              : erro
                ? ''
                : 'A carregar…'}
          </p>
        </div>
        <button type="button" className="botao-principal" onClick={() => setFormulario({ fonte: null })}>
          Nova fonte
        </button>
      </div>

      <p className="aviso" role="status">
        {aviso}
      </p>

      {erro && (
        <div className="painel-erro" role="alert">
          <p>Não foi possível carregar as fontes de dados. {erro}.</p>
          <button type="button" onClick={() => { setErro(null); carregar() }}>
            Tentar novamente
          </button>
        </div>
      )}

      {resumo && (
        <>
          <div className="indicadores">
            <div className="indicador">
              <span className="indicador-valor">{fontes.length}</span>
              <span className="indicador-texto">Fontes registadas</span>
              <span className="indicador-extra">{resumo.porNivel.alto} de confiança alta</span>
            </div>
            <div className="indicador">
              <span className="indicador-valor">{numero(resumo.comFonte)}</span>
              <span className="indicador-texto">Ingredientes com fonte</span>
              <span className="indicador-extra">
                {resumo.todos ? Math.round((resumo.comFonte / resumo.todos) * 100) : 0} % dos ingredientes
              </span>
            </div>
            <div className={resumo.semF > 0 ? 'indicador destaque' : 'indicador'}>
              <span className="indicador-valor">{numero(resumo.semF)}</span>
              <span className="indicador-texto">Ingredientes sem fonte</span>
              <span className="indicador-extra">Sem origem do valor indicada</span>
            </div>
            <div className="indicador">
              <span className="indicador-valor fonte-nome-grande">{resumo.maisUsada?.nome ?? '–'}</span>
              <span className="indicador-texto">Fonte mais usada</span>
              <span className="indicador-extra">
                {resumo.maisUsada ? `${numero(resumo.maisUsada.aprovados + resumo.maisUsada.pendentes)} ingredientes` : ''}
              </span>
            </div>
          </div>

          {fontes.length > 0 && (
            <div className="graficos">
              <CartaoGrafico titulo="Fontes por nível de confiança" nota="Quantas fontes há em cada nível." tabela={tabela(partesNivel, 'Fontes')}>
                <Pizza partes={partesNivel} descricao="Fontes por nível de confiança" rotuloTotal={fontes.length === 1 ? 'fonte' : 'fontes'} />
              </CartaoGrafico>

              <CartaoGrafico
                titulo="Ingredientes por nível de confiança"
                nota="Em que nível de confiança assentam os valores dos ingredientes."
                tabela={tabela(partesIng, 'Ingredientes')}
              >
                <BarraSegmentada partes={partesIng} descricao="Ingredientes por nível de confiança da fonte" />
              </CartaoGrafico>

              <CartaoGrafico
                className="largo"
                titulo="Ingredientes extraídos de cada fonte"
                nota="Aprovados e por rever, da fonte com mais ingredientes para a que tem menos."
                tabela={{
                  colunas: ['Fonte', 'Aprovados', 'Por rever'],
                  linhas: [...fontes]
                    .sort((a, b) => b.aprovados + b.pendentes - (a.aprovados + a.pendentes) || a.nome.localeCompare(b.nome, 'pt'))
                    .map((f) => [f.nome, numero(f.aprovados), numero(f.pendentes)]),
                }}
              >
                <BarrasOrdenadas dados={barras} />
              </CartaoGrafico>
            </div>
          )}

          <div className="ul-filtros fontes-filtros" role="group" aria-label="Filtrar por nível de confiança">
            <button type="button" className={!nivel ? 'ul-filtro ativo' : 'ul-filtro'} aria-pressed={!nivel} onClick={() => mudarFiltro('')}>
              Todas<span>{fontes.length}</span>
            </button>
            {NIVEIS.map((n) => (
              <button
                key={n.valor}
                type="button"
                className={nivel === n.valor ? 'ul-filtro ativo' : 'ul-filtro'}
                aria-pressed={nivel === n.valor}
                onClick={() => mudarFiltro(nivel === n.valor ? '' : n.valor)}
              >
                {n.texto}
                <span>{resumo.porNivel[n.valor]}</span>
              </button>
            ))}
          </div>

          {visiveis.length === 0 ? (
            <div className="vazio">
              <p>
                {nivel
                  ? `Nenhuma fonte tem nível de confiança ${nomeNivel(nivel).toLowerCase()}.`
                  : 'Ainda não há fontes de dados. Cria a primeira para poderes importar ingredientes.'}
              </p>
              {!nivel && (
                <button type="button" className="botao-principal" onClick={() => setFormulario({ fonte: null })}>
                  Nova fonte
                </button>
              )}
            </div>
          ) : (
            <div className="fontes-grelha">
              {visiveis.map((f) => (
                <CartaoFonte key={f.id} f={f} maximo={maximo} aEditar={(x) => setFormulario({ fonte: x })} aApagar={pedirApagar} />
              ))}
            </div>
          )}
        </>
      )}

      {formulario && (
        <FormularioFonte fonte={formulario.fonte} aoFechar={() => setFormulario(null)} aoGuardar={guardada} />
      )}

      {apagar && (
        <Dialogo titulo={`Apagar ${apagar.nome}?`} aoFechar={() => setApagar(null)}>
          <p className="dialogo-texto">
            Só é possível apagar uma fonte que não tenha ingredientes associados. Não se pode desfazer.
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
              {aApagar ? 'A apagar…' : 'Apagar fonte'}
            </button>
          </div>
        </Dialogo>
      )}
    </main>
  )
}
