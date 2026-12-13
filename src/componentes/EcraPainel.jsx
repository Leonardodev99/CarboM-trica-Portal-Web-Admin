import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { obterUsuario } from '../api/auth.js'
import { carregarPainel } from '../api/painel.js'
import { nomeEstado } from './estados.js'
import { BarraSegmentada, BarrasOrdenadas, CartaoGrafico, Colunas } from './graficos.jsx'
import { COR, numero } from './graficosBase.js'
import '../styles/EcraPainel.css'

const saudacao = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 19 ? 'Boa tarde' : 'Boa noite'
}

const dia = (iso) => new Date(iso).toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' })
const hora = (iso) => new Date(iso).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })

function Indicador({ valor, texto, para, destaque, extra }) {
  return (
    <Link to={para} className={destaque && valor > 0 ? 'indicador destaque' : 'indicador'}>
      <span className="indicador-valor">{valor == null ? '–' : numero(valor)}</span>
      <span className="indicador-texto">{texto}</span>
      {extra && <span className="indicador-extra">{extra}</span>}
    </Link>
  )
}

function Fila({ titulo, para, vazio, itens, linha }) {
  return (
    <section className="fila">
      <header>
        <h2>{titulo}</h2>
        <Link to={para}>Ver todas</Link>
      </header>
      {itens.length === 0 ? <p className="fila-vazia">{vazio}</p> : <ul>{itens.map(linha)}</ul>}
    </section>
  )
}

const PAPEIS = [
  ['usuario', 'Utilizadores', COR.azul],
  ['nutricionista', 'Nutricionistas', COR.aqua],
  ['admin', 'Administradores', COR.laranja],
]

function Graficos({ d }) {
  const { usuarios: u, ingredientes: i, receitas: r } = d
  const semanas = u.novosPorSemana.map((s, k, a) => ({
    rotulo: `Semana de ${dia(s.inicio)}`,
    curto: k === a.length - 1 ? 'Agora' : dia(s.inicio),
    valor: s.valor,
  }))
  const papeis = PAPEIS.map(([k, rotulo, cor]) => ({ rotulo, cor, valor: u.papeis[k] ?? 0 }))
  const categorias = i.porCategoria.map((c) => ({ rotulo: c.nome, valor: c.total, para: `/categorias/${c.id}` }))
  const estadosIng = [
    { rotulo: 'Aprovados', valor: i.aprovados, cor: COR.azul },
    { rotulo: 'Por rever', valor: i.pendentes, cor: COR.laranja },
    { rotulo: 'Rejeitados', valor: i.rejeitados, cor: COR.aqua },
  ]
  const semDenuncia = Math.max(r.publicas - r.denunciadas, 0)
  const semPedido = Math.max(r.ocultadas - r.revisaoPedida, 0)
  const situacao = [
    { rotulo: 'Públicas', valor: semDenuncia, cor: COR.azul, para: '/moderacao?estado=publicas' },
    { rotulo: 'Denunciadas', valor: r.denunciadas, cor: COR.laranja, para: '/moderacao' },
    { rotulo: 'Ocultadas', valor: semPedido, cor: COR.aqua, para: '/moderacao?estado=ocultadas' },
    { rotulo: 'Revisão pedida', valor: r.revisaoPedida, cor: COR.amarelo, para: '/moderacao?estado=revisao_pedida' },
  ]
  const tab = (partes) => ({
    colunas: ['Parte', 'Total'],
    linhas: partes.map((p) => [p.rotulo, numero(p.valor)]),
  })

  return (
    <div className="graficos">
      <CartaoGrafico
        className="largo"
        titulo="Novos utilizadores por semana"
        nota={`Últimas 8 semanas. Nos últimos 7 dias entraram ${numero(u.novos7dias)}.`}
        tabela={tab(semanas)}
      >
        <Colunas dados={semanas} descricao="Novos utilizadores por semana" />
      </CartaoGrafico>

      <CartaoGrafico titulo="Utilizadores por papel" nota={`${numero(u.total)} contas, ${numero(u.confirmados)} com e-mail confirmado.`} tabela={tab(papeis)}>
        <BarraSegmentada partes={papeis} descricao="Utilizadores por papel" />
      </CartaoGrafico>

      <CartaoGrafico titulo="Ingredientes por estado" nota="Estado de revisão da base de ingredientes." tabela={tab(estadosIng)}>
        <BarraSegmentada partes={estadosIng} descricao="Ingredientes por estado" />
      </CartaoGrafico>

      <CartaoGrafico className="largo" titulo="Receitas por situação" nota="Todas as receitas públicas e as ocultadas." tabela={tab(situacao)}>
        <BarraSegmentada partes={situacao} descricao="Receitas por situação" />
      </CartaoGrafico>

      <CartaoGrafico
        className="largo"
        titulo="Ingredientes aprovados por categoria"
        nota="Ordenadas da maior para a menor."
        tabela={tab(categorias)}
      >
        <BarrasOrdenadas dados={categorias} />
      </CartaoGrafico>
    </div>
  )
}

export default function EcraPainel() {
  const usuario = obterUsuario()
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState(null)
  const [aAtualizar, setAAtualizar] = useState(false)

  const carregar = useCallback(() => {
    return carregarPainel()
      .then((d) => {
        setDados(d)
        setErro(null)
      })
      .catch((e) => setErro(e.message))
      .finally(() => setAAtualizar(false))
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  const atualizar = () => {
    setAAtualizar(true)
    setErro(null)
    carregar()
  }

  const u = dados?.usuarios
  const i = dados?.ingredientes
  const r = dados?.receitas
  const trabalho = dados ? i.pendentes + r.denunciadas + r.revisaoPedida : 0

  return (
    <main className="pagina pagina-painel">
      <div className="painel-topo">
        <div>
          <h1>
            {saudacao()}, {usuario?.nome}
          </h1>
          <p className="pagina-nota" aria-live="polite">
            {erro && !dados
              ? ''
              : !dados
                ? 'A carregar os números…'
                : trabalho > 0
                  ? `Tens ${trabalho} ${trabalho === 1 ? 'item' : 'itens'} à espera de decisão.`
                  : 'Não há nada à espera de decisão.'}
          </p>
        </div>
        {dados && (
          <div className="painel-atualizar">
            <span>Atualizado às {hora(dados.atualizadoEm)}</span>
            <button type="button" className="secundario-pequeno" onClick={atualizar} disabled={aAtualizar}>
              {aAtualizar ? 'A atualizar…' : 'Atualizar'}
            </button>
          </div>
        )}
      </div>

      {erro && (
        <div className="painel-erro" role="alert">
          <p>Não foi possível carregar o painel. {erro}.</p>
          <button type="button" onClick={atualizar}>
            Tentar novamente
          </button>
        </div>
      )}

      {!erro && !dados && <div className="indicadores" aria-hidden="true">{[0, 1, 2, 3].map((k) => <div key={k} className="indicador esqueleto" />)}</div>}

      {dados && (
        <>
          <div className="indicadores">
            <Indicador valor={trabalho} texto="À espera de decisão" para="/moderacao" destaque extra={`${i.pendentes} ingredientes · ${r.denunciadas} denúncias · ${r.revisaoPedida} revisões`} />
            <Indicador valor={u.total} texto="Utilizadores" para="/utilizadores" extra={<span className="positivo">+{u.novos7dias} nos últimos 7 dias</span>} />
            <Indicador valor={i.aprovados} texto="Ingredientes aprovados" para="/ingredientes" extra={`${i.porCategoria.length} categorias`} />
            <Indicador valor={r.publicas} texto="Receitas públicas" para="/moderacao?estado=publicas" extra={`${r.ocultadas} ocultadas`} />
          </div>

          <Graficos d={dados} />

          <div className="filas">
            <Fila
              titulo="Ingredientes por rever"
              para="/ingredientes"
              vazio="Todos os ingredientes propostos já foram revistos."
              itens={i.filaPendentes}
              linha={(x) => (
                <li key={x.id}>
                  <Link to={`/ingredientes/${x.id}`}>
                    <span>
                      <strong>{x.nome_principal}</strong>
                      <small>
                        {nomeEstado(x.estado)} · {x.carbo_100g} g de carboidratos por 100 g
                      </small>
                    </span>
                  </Link>
                </li>
              )}
            />
            <Fila
              titulo="Receitas denunciadas"
              para="/moderacao"
              vazio="Nenhuma receita tem denúncias abertas."
              itens={r.filaDenunciadas}
              linha={(x) => (
                <li key={x.id}>
                  <Link to={`/moderacao/${x.id}`}>
                    <span>
                      <strong>{x.nome}</strong>
                      <small>de {x.autor.nome}</small>
                    </span>
                    <span className="selo">
                      {x.denuncias_abertas} {x.denuncias_abertas === 1 ? 'denúncia' : 'denúncias'}
                    </span>
                  </Link>
                </li>
              )}
            />
          </div>
        </>
      )}
    </main>
  )
}
