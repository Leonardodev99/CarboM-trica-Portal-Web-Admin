import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { obterUsuario } from '../api/auth.js'
import { carregarPainel } from '../api/painel.js'
import '../styles/EcraPainel.css'

const data = (iso) => new Date(iso).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' })
const saudacao = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 19 ? 'Boa tarde' : 'Boa noite'
}

function Contador({ numero, texto, para, urgente }) {
  return (
    <Link to={para} className={urgente && numero > 0 ? 'contador urgente' : 'contador'}>
      <span className="contador-numero">{numero ?? '–'}</span>
      <span className="contador-texto">{texto}</span>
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
      {itens.length === 0 ? (
        <p className="fila-vazia">{vazio}</p>
      ) : (
        <ul>{itens.map(linha)}</ul>
      )}
    </section>
  )
}

export default function EcraPainel() {
  const usuario = obterUsuario()
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState(null)

  const carregar = useCallback(() => {
    carregarPainel().then(setDados, (e) => setErro(e.message))
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  function tentarDeNovo() {
    setErro(null)
    carregar()
  }

  const t = dados?.totais ?? {}
  const trabalho = (t.ingredientesPendentes ?? 0) + (t.denunciadas ?? 0) + (t.revisaoPedida ?? 0)

  return (
    <main className="pagina">
      <h1>
        {saudacao()}, {usuario?.nome}
      </h1>
      <p className="pagina-nota" aria-live="polite">
        {erro
          ? ''
          : !dados
            ? 'A carregar os números…'
            : trabalho > 0
              ? `Tens ${trabalho} ${trabalho === 1 ? 'item' : 'itens'} à espera de decisão.`
              : 'Não há nada à espera de decisão.'}
      </p>

      {erro ? (
        <div className="painel-erro" role="alert">
          <p>Não foi possível carregar o painel. {erro}.</p>
          <button type="button" onClick={tentarDeNovo}>
            Tentar novamente
          </button>
        </div>
      ) : (
        <>
          <div className="contadores">
            <Contador numero={t.ingredientesPendentes} texto="Ingredientes por rever" para="/ingredientes" urgente />
            <Contador numero={t.denunciadas} texto="Receitas denunciadas" para="/moderacao" urgente />
            <Contador numero={t.revisaoPedida} texto="Receitas com revisão pedida" para="/moderacao" urgente />
            <Contador numero={t.usuarios} texto="Utilizadores" para="/utilizadores" />
          </div>

          {dados && (
            <div className="filas">
              <Fila
                titulo="Ingredientes por rever"
                para="/ingredientes"
                vazio="Todos os ingredientes propostos já foram revistos."
                itens={dados.ingredientes}
                linha={(i) => (
                  <li key={i.id}>
                    <Link to="/ingredientes">
                      <span>
                        <strong>{i.nome_principal}</strong>
                        <small>
                          {i.estado} · {i.carbo_100g} g de carboidratos por 100 g
                        </small>
                      </span>
                      <time dateTime={i.proposto_em}>{data(i.proposto_em)}</time>
                    </Link>
                  </li>
                )}
              />
              <Fila
                titulo="Receitas denunciadas"
                para="/moderacao"
                vazio="Nenhuma receita tem denúncias abertas."
                itens={dados.denunciadas}
                linha={(r) => (
                  <li key={r.id}>
                    <Link to="/moderacao">
                      <span>
                        <strong>{r.nome}</strong>
                        <small>de {r.autor.nome}</small>
                      </span>
                      <span className="selo">
                        {r.denuncias_abertas} {r.denuncias_abertas === 1 ? 'denúncia' : 'denúncias'}
                      </span>
                    </Link>
                  </li>
                )}
              />
            </div>
          )}
        </>
      )}
    </main>
  )
}
