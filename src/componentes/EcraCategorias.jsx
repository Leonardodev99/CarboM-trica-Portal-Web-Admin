import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apagarCategoria, carregarCategorias } from '../api/categorias.js'
import Dialogo from './Dialogo.jsx'
import FormularioCategoria from './FormularioCategoria.jsx'
import { BarrasOrdenadas, CartaoGrafico, Pizza } from './graficos.jsx'
import { COR, numero } from './graficosBase.js'
import '../styles/Tabela.css'
import '../styles/EcraFontes.css'
import '../styles/EcraPainel.css'
import '../styles/EcraUtilizadores.css'
import '../styles/Categorias.css'

const semAcentos = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
const casas = (n) => Math.round(n * 10) / 10

function CartaoCategoria({ c, maximo, aEditar, aApagar }) {
  return (
    <article className="cat-cartao">
      <header>
        <h3>{c.nome}</h3>
        {c.pendentes > 0 && <span className="cat-pend">{c.pendentes} por rever</span>}
      </header>
      <div className="cat-uso">
        <div className="cat-uso-linha">
          <strong>{numero(c.aprovados)}</strong>
          <span>{c.aprovados === 1 ? 'ingrediente aprovado' : 'ingredientes aprovados'}</span>
        </div>
        <span className="cat-trilho" aria-hidden="true">
          <span style={{ width: `${maximo ? (c.aprovados / maximo) * 100 : 0}%` }} />
        </span>
      </div>
      <p className="cat-meta">
        {c.aprovados > 0
          ? `Média de ${numero(casas(c.carboMedio))} g de carboidratos por 100 g · ${c.angolanos} de origem angolana`
          : 'Ainda sem ingredientes aprovados.'}
      </p>
      <footer>
        <Link className="secundario-pequeno ligacao-botao-pequeno" to={`/categorias/${c.id}`}>
          Ver ingredientes
        </Link>
        <button type="button" className="secundario-pequeno" onClick={() => aEditar(c)}>
          Editar
        </button>
        <button type="button" className="perigo" onClick={() => aApagar(c)}>
          Apagar
        </button>
      </footer>
    </article>
  )
}

export default function EcraCategorias() {
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState(null)
  const [texto, setTexto] = useState('')
  const [aviso, setAviso] = useState('')
  const [formulario, setFormulario] = useState(null) // { categoria } (nula = criar)
  const [apagar, setApagar] = useState(null)
  const [erroApagar, setErroApagar] = useState(null)
  const [aApagar, setAApagar] = useState(false)

  const carregar = useCallback(() => {
    carregarCategorias().then(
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

  const categorias = useMemo(() => dados?.categorias ?? [], [dados])
  const resumo = useMemo(() => {
    if (!dados) return null
    const aprovados = categorias.reduce((t, c) => t + c.aprovados, 0)
    const pendentes = categorias.reduce((t, c) => t + c.pendentes, 0)
    const angolanos = categorias.reduce((t, c) => t + c.angolanos, 0)
    const maior = [...categorias].sort((a, b) => b.aprovados - a.aprovados)[0]
    return { aprovados, pendentes, angolanos, vazias: categorias.filter((c) => c.aprovados === 0).length, maior }
  }, [dados, categorias])

  const termo = semAcentos(texto)
  const visiveis = categorias.filter((c) => !termo || semAcentos(c.nome).includes(termo))
  const maximo = Math.max(...categorias.map((c) => c.aprovados), 0)

  function guardada(categoria, nova) {
    setFormulario(null)
    setAviso(`Categoria ${categoria.nome} ${nova ? 'criada' : 'atualizada'}.`)
    carregar()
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
      carregar()
    } catch (e) {
      setErroApagar(e.message)
    }
    setAApagar(false)
  }

  const porAprovados = [...categorias].sort((a, b) => b.aprovados - a.aprovados || a.nome.localeCompare(b.nome, 'pt'))
  const barrasQuantidade = porAprovados.map((c) => ({ rotulo: c.nome, valor: c.aprovados, para: `/categorias/${c.id}` }))
  const barrasCarbo = categorias
    .filter((c) => c.aprovados > 0)
    .sort((a, b) => b.carboMedio - a.carboMedio)
    .map((c) => ({ rotulo: c.nome, valor: casas(c.carboMedio), para: `/categorias/${c.id}` }))
  const barrasPendentes = categorias
    .filter((c) => c.pendentes > 0)
    .sort((a, b) => b.pendentes - a.pendentes || a.nome.localeCompare(b.nome, 'pt'))
    .map((c) => ({ rotulo: c.nome, valor: c.pendentes, para: `/categorias/${c.id}` }))
  const origem = resumo && [
    { rotulo: 'Origem angolana', valor: resumo.angolanos, cor: COR.azul },
    { rotulo: 'Outra origem', valor: resumo.aprovados - resumo.angolanos, cor: COR.laranja },
  ]
  const tab = (partes, extra = 'Total') => ({ colunas: ['Categoria', extra], linhas: partes.map((p) => [p.rotulo ?? p.nome, numero(p.valor)]) })

  return (
    <main className="pagina pagina-painel">
      <div className="pagina-topo">
        <div>
          <h1>Categorias</h1>
          <p className="pagina-nota" aria-live="polite">
            {dados
              ? `${categorias.length} ${categorias.length === 1 ? 'categoria' : 'categorias'} para organizar os ingredientes.`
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

      {erro && (
        <div className="painel-erro" role="alert">
          <p>Não foi possível carregar as categorias. {erro}.</p>
          <button type="button" onClick={() => { setErro(null); carregar() }}>
            Tentar novamente
          </button>
        </div>
      )}

      {resumo && categorias.length === 0 && (
        <div className="vazio">
          <p>Ainda não há categorias. Cria a primeira para organizar os ingredientes.</p>
          <button type="button" className="botao-principal" onClick={() => setFormulario({ categoria: null })}>
            Nova categoria
          </button>
        </div>
      )}

      {resumo && categorias.length > 0 && (
        <>
          <div className="indicadores">
            <div className="indicador">
              <span className="indicador-valor">{categorias.length}</span>
              <span className="indicador-texto">Categorias</span>
              <span className="indicador-extra">{numero(resumo.angolanos)} ingredientes de origem angolana</span>
            </div>
            <div className="indicador">
              <span className="indicador-valor">{numero(resumo.aprovados)}</span>
              <span className="indicador-texto">Ingredientes aprovados</span>
              <span className="indicador-extra">{numero(resumo.pendentes)} por rever</span>
            </div>
            <div className={resumo.vazias > 0 ? 'indicador destaque' : 'indicador'}>
              <span className="indicador-valor">{resumo.vazias}</span>
              <span className="indicador-texto">Categorias vazias</span>
              <span className="indicador-extra">Sem ingredientes aprovados</span>
            </div>
            <div className="indicador">
              <span className="indicador-valor fonte-nome-grande">{resumo.maior?.nome ?? '–'}</span>
              <span className="indicador-texto">Maior categoria</span>
              <span className="indicador-extra">{resumo.maior ? `${numero(resumo.maior.aprovados)} ingredientes` : ''}</span>
            </div>
          </div>

          <div className="graficos">
            <CartaoGrafico titulo="Ingredientes aprovados por categoria" nota="Da categoria com mais ingredientes para a que tem menos." tabela={tab(barrasQuantidade, 'Aprovados')}>
              <BarrasOrdenadas dados={barrasQuantidade} />
            </CartaoGrafico>

            <CartaoGrafico titulo="Carboidratos médios por categoria" nota="Gramas de carboidratos por 100 g, média dos ingredientes aprovados." tabela={tab(barrasCarbo, 'g por 100 g')}>
              <BarrasOrdenadas dados={barrasCarbo} cor={COR.aqua} unidade=" g" />
            </CartaoGrafico>

            <CartaoGrafico titulo="Origem dos ingredientes aprovados" nota="Quantos são de origem angolana." tabela={tab(origem, 'Ingredientes')}>
              <Pizza partes={origem} descricao="Origem dos ingredientes aprovados" rotuloTotal="ingredientes" />
            </CartaoGrafico>

            <CartaoGrafico titulo="Ingredientes por rever" nota="Em que categorias estão os ingredientes propostos à espera de decisão." tabela={tab(barrasPendentes, 'Por rever')}>
              {barrasPendentes.length > 0 ? (
                <BarrasOrdenadas dados={barrasPendentes} cor={COR.laranja} />
              ) : (
                <p className="grafico-nota">Não há ingredientes por rever.</p>
              )}
            </CartaoGrafico>
          </div>

          <div className="cat-ferramentas">
            <div className="barra-pesquisa">
              <label htmlFor="cat-q" className="so-leitor">
                Pesquisar categoria
              </label>
              <svg className="lupa" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
                <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
                <path d="m13 13 4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <input id="cat-q" type="search" autoComplete="off" placeholder="Pesquisar categoria" value={texto} onChange={(e) => setTexto(e.target.value)} />
              {texto && (
                <button type="button" className="limpar" onClick={() => setTexto('')} aria-label="Limpar pesquisa">
                  ×
                </button>
              )}
            </div>
            <p className="cat-contagem" aria-live="polite">
              {termo ? `${visiveis.length} de ${categorias.length} categorias` : ''}
            </p>
          </div>

          {visiveis.length === 0 ? (
            <div className="vazio">
              <p>Nenhuma categoria corresponde a “{texto.trim()}”.</p>
              <button type="button" className="secundario-pequeno" onClick={() => setTexto('')}>
                Limpar pesquisa
              </button>
            </div>
          ) : (
            <div className="fontes-grelha">
              {visiveis.map((c) => (
                <CartaoCategoria key={c.id} c={c} maximo={maximo} aEditar={(x) => setFormulario({ categoria: x })} aApagar={pedirApagar} />
              ))}
            </div>
          )}
        </>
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
