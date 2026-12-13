import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { carregarCategoria } from '../api/categorias.js'
import { ESTADOS, nomeEstado } from './estados.js'
import { BarraSegmentada, BarrasOrdenadas, CartaoGrafico, Pizza } from './graficos.jsx'
import { COR, numero } from './graficosBase.js'
import '../styles/Tabela.css'
import '../styles/EcraFontes.css'
import '../styles/EcraPainel.css'
import '../styles/Categorias.css'

const POR_PAGINA = 20
const gramas = (n) => `${Number(n).toLocaleString('pt-PT')} g`
const casas = (n) => Math.round(n * 10) / 10
const media = (lista, campo) => (lista.length ? lista.reduce((t, i) => t + Number(i[campo] ?? 0), 0) / lista.length : 0)
const COR_ESTADO = { cru: COR.azul, cozido: COR.laranja, seco: COR.aqua, frito: COR.amarelo }

export default function EcraCategoria() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const page = Math.max(parseInt(params.get('page')) || 1, 1)

  const [dados, setDados] = useState(null) // { id, categoria, ingredientes }
  const [erro, setErro] = useState(null)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    let ativo = true
    carregarCategoria(id).then(
      (r) => ativo && setDados({ id, ...r }),
      (e) => ativo && setErro(e),
    )
    return () => {
      ativo = false
    }
  }, [id, versao])

  const pronto = dados?.id === id
  const ingredientes = useMemo(() => (pronto ? dados.ingredientes : []), [pronto, dados])
  const paginas = Math.ceil(ingredientes.length / POR_PAGINA)
  const visiveis = ingredientes.slice((page - 1) * POR_PAGINA, page * POR_PAGINA)

  useEffect(() => {
    if (pronto && page > 1 && page > paginas) setParams(paginas > 1 ? { page: paginas } : {}, { replace: true })
  }, [pronto, page, paginas, setParams])

  if (erro?.status === 404) {
    return (
      <main className="pagina">
        <h1>Categoria não encontrada</h1>
        <p className="pagina-nota">Pode ter sido apagada.</p>
        <Link className="botao-principal ligacao-botao" to="/categorias">
          Voltar às categorias
        </Link>
      </main>
    )
  }

  const n = ingredientes.length
  const angolanos = ingredientes.filter((i) => i.origem_angola).length
  const maisCarbo = [...ingredientes].sort((a, b) => b.carbo_100g - a.carbo_100g).slice(0, 10)
  const barras = maisCarbo.map((i) => ({ rotulo: `${i.nome_principal} (${nomeEstado(i.estado).toLowerCase()})`, valor: casas(i.carbo_100g), para: `/ingredientes/${i.id}` }))
  const estados = ESTADOS.map((e) => ({ rotulo: e.texto, valor: ingredientes.filter((i) => i.estado === e.valor).length, cor: COR_ESTADO[e.valor] }))
  const origem = [
    { rotulo: 'Origem angolana', valor: angolanos, cor: COR.azul },
    { rotulo: 'Outra origem', valor: n - angolanos, cor: COR.laranja },
  ]
  const tab = (partes, extra) => ({ colunas: ['Parte', extra], linhas: partes.map((p) => [p.rotulo, numero(p.valor)]) })

  return (
    <main className="pagina pagina-painel">
      <Link className="voltar" to="/categorias">
        Voltar às categorias
      </Link>
      <h1>{pronto ? dados.categoria.nome : 'Categoria'}</h1>
      <p className="pagina-nota" aria-live="polite">
        {pronto
          ? n === 0
            ? 'Esta categoria ainda não tem ingredientes aprovados.'
            : `${n} ${n === 1 ? 'ingrediente aprovado' : 'ingredientes aprovados'}.`
          : erro
            ? ''
            : 'A carregar…'}
      </p>

      {erro && (
        <div className="painel-erro" role="alert">
          <p>Não foi possível carregar os ingredientes. {erro.message}.</p>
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
      )}

      {pronto && n > 0 && (
        <>
          <div className="indicadores">
            <div className="indicador">
              <span className="indicador-valor">{n}</span>
              <span className="indicador-texto">Ingredientes aprovados</span>
              <span className="indicador-extra">{angolanos} de origem angolana</span>
            </div>
            <div className="indicador">
              <span className="indicador-valor">{numero(casas(media(ingredientes, 'carbo_100g')))} g</span>
              <span className="indicador-texto">Carboidratos médios</span>
              <span className="indicador-extra">Por 100 g</span>
            </div>
            <div className="indicador">
              <span className="indicador-valor">{numero(casas(media(ingredientes, 'fibra_100g')))} g</span>
              <span className="indicador-texto">Fibra média</span>
              <span className="indicador-extra">Por 100 g</span>
            </div>
            <div className="indicador">
              <span className="indicador-valor fonte-nome-grande">{maisCarbo[0]?.nome_principal}</span>
              <span className="indicador-texto">Mais carboidratos</span>
              <span className="indicador-extra">{gramas(casas(maisCarbo[0]?.carbo_100g ?? 0))} por 100 g</span>
            </div>
          </div>

          <div className="graficos">
            <CartaoGrafico
              className="largo"
              titulo="Carboidratos por ingrediente"
              nota={n > 10 ? 'Os 10 ingredientes com mais carboidratos, em gramas por 100 g.' : 'Gramas de carboidratos por 100 g.'}
              tabela={tab(barras, 'g por 100 g')}
            >
              <BarrasOrdenadas dados={barras} unidade=" g" />
            </CartaoGrafico>

            <CartaoGrafico titulo="Ingredientes por estado" nota="Cru, cozido, seco ou frito." tabela={tab(estados, 'Ingredientes')}>
              <BarraSegmentada partes={estados} descricao="Ingredientes por estado do alimento" />
            </CartaoGrafico>

            <CartaoGrafico titulo="Origem dos ingredientes" nota="Quantos são de origem angolana." tabela={tab(origem, 'Ingredientes')}>
              <Pizza partes={origem} descricao="Origem dos ingredientes" rotuloTotal="ingredientes" />
            </CartaoGrafico>
          </div>

          <div className="tabela-caixa">
            <table className="tabela">
              <caption className="so-leitor">Ingredientes aprovados desta categoria, por ordem alfabética</caption>
              <thead>
                <tr>
                  <th scope="col">Ingrediente</th>
                  <th scope="col">Carboidratos</th>
                  <th scope="col" className="col-criado">
                    Fibra
                  </th>
                  <th scope="col" className="col-criado">
                    Origem angolana
                  </th>
                </tr>
              </thead>
              <tbody>
                {visiveis.map((i) => (
                  <tr key={i.id}>
                    <td>
                      <Link className="cat-tabela-nome" to={`/ingredientes/${i.id}`}>
                        {i.nome_principal}
                      </Link>
                      <small>{nomeEstado(i.estado)}</small>
                    </td>
                    <td>{gramas(i.carbo_100g)}</td>
                    <td className="col-criado">{gramas(i.fibra_100g)}</td>
                    <td className="col-criado">{i.origem_angola ? 'Sim' : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="relatorio-nota">Valores por 100 g.</p>

          {paginas > 1 && (
            <nav className="paginacao" aria-label="Páginas">
              <button type="button" disabled={page <= 1} onClick={() => setParams(page - 1 > 1 ? { page: page - 1 } : {})}>
                Anterior
              </button>
              <span>
                Página {page} de {paginas}
              </span>
              <button type="button" disabled={page >= paginas} onClick={() => setParams({ page: page + 1 })}>
                Seguinte
              </button>
            </nav>
          )}
        </>
      )}
    </main>
  )
}
