import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { calcularCarbo, listarIngredientes } from '../api/ingredientes.js'
import { nomeEstado } from './estados.js'
import { nomeStatus } from './revisao.js'
import '../styles/Tabela.css'
import '../styles/EcraFontes.css'
import '../styles/Ingredientes.css'
import '../styles/Conta.css'
import '../styles/Calculadora.css'

const PORCOES = [50, 100, 150, 200]
const EH_CODIGO = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|i[apr]-[\w-]+)$/i
const numero = (n, casas = 2) => Number(n).toLocaleString('pt-PT', { maximumFractionDigits: casas })
const converter = (t) => Number(String(t).trim().replace(',', '.'))

export default function EcraCalculadora() {
  const [params, setParams] = useSearchParams()
  const idUrl = params.get('ingrediente') ?? ''
  const gramasUrl = params.get('gramas') ?? '100'
  const chave = `${idUrl}|${gramasUrl}`

  const [texto, setTexto] = useState('')
  const [escolhido, setEscolhido] = useState(null) // { id, nome_principal, estado }
  const [sugestoes, setSugestoes] = useState([])
  const [aberta, setAberta] = useState(false)
  const [ativa, setAtiva] = useState(-1)
  const [gramas, setGramas] = useState(gramasUrl)
  const [erroForm, setErroForm] = useState(null)
  const [resultado, setResultado] = useState(null) // { chave, ... }
  const [erroCalculo, setErroCalculo] = useState(null) // { chave, erro }
  const [recentes, setRecentes] = useState([])
  const temporizador = useRef(null)
  const pedido = useRef(0)

  useEffect(() => () => clearTimeout(temporizador.current), [])

  // O endereço manda: ingrediente e gramas pedem o cálculo
  useEffect(() => {
    if (!idUrl) return
    let ativo = true
    calcularCarbo(idUrl, gramasUrl).then(
      (r) => {
        if (!ativo) return
        setResultado({ chave, ...r })
        setEscolhido(r.ingrediente)
        setTexto(r.ingrediente.nome_principal)
        setGramas(String(r.gramas).replace('.', ','))
        setRecentes((ant) =>
          [{ id: r.ingrediente.id, nome: r.ingrediente.nome_principal, gramas: r.gramas, carbo_g: r.carbo_g }, ...ant.filter((x) => !(x.id === r.ingrediente.id && x.gramas === r.gramas))].slice(0, 5),
        )
      },
      (e) => ativo && setErroCalculo({ chave, erro: e }),
    )
    return () => {
      ativo = false
    }
  }, [idUrl, gramasUrl, chave])

  const aCalcular = Boolean(idUrl) && resultado?.chave !== chave && erroCalculo?.chave !== chave
  const r = resultado?.chave === chave ? resultado : null
  const erroAtual = erroCalculo?.chave === chave ? erroCalculo.erro : null

  function escrever(valor) {
    setTexto(valor)
    setEscolhido(null)
    setErroForm(null)
    setAtiva(-1)
    clearTimeout(temporizador.current)
    const termo = valor.trim()
    if (termo.length < 2 || EH_CODIGO.test(termo)) {
      setSugestoes([])
      setAberta(false)
      return
    }
    const meu = ++pedido.current
    temporizador.current = setTimeout(() => {
      listarIngredientes({ status: 'aprovado', q: termo, limit: 8 }).then(
        (lista) => {
          if (meu !== pedido.current) return
          setSugestoes((lista.dados ?? lista).slice(0, 8))
          setAberta(true)
        },
        () => meu === pedido.current && setSugestoes([]),
      )
    }, 300)
  }

  function escolher(ing) {
    pedido.current++
    setEscolhido(ing)
    setTexto(ing.nome_principal)
    setSugestoes([])
    setAberta(false)
    setErroForm(null)
  }

  function teclas(e) {
    if (!aberta || sugestoes.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setAtiva((a) => (a + 1) % sugestoes.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setAtiva((a) => (a <= 0 ? sugestoes.length - 1 : a - 1))
    } else if (e.key === 'Enter' && ativa >= 0) {
      e.preventDefault()
      escolher(sugestoes[ativa])
    } else if (e.key === 'Escape') {
      setAberta(false)
    }
  }

  function calcular(evento) {
    evento.preventDefault()
    setErroForm(null)
    const g = converter(gramas)
    if (!Number.isFinite(g) || g <= 0 || g > 100000) {
      setErroForm('Escreve uma quantidade em gramas maior que 0.')
      return
    }
    const termo = texto.trim()
    let id = escolhido?.id
    if (!id && EH_CODIGO.test(termo)) id = termo
    if (!id && sugestoes.length === 1) id = sugestoes[0].id
    if (!id) {
      setErroForm(termo ? 'Escolhe um ingrediente da lista, ou cola o código dele.' : 'Escreve o nome ou o código do ingrediente.')
      return
    }
    setAberta(false)
    setParams({ ingrediente: id, gramas: String(g) })
  }

  const ing = r?.ingrediente
  const listaAberta = aberta && sugestoes.length > 0

  return (
    <main className="pagina">
      <Link className="voltar" to="/ingredientes">
        Voltar aos ingredientes
      </Link>
      <h1>Calcular carboidratos</h1>
      <p className="pagina-nota">Escolhe um ingrediente pelo nome ou pelo código e diz quantas gramas queres calcular.</p>

      <div className="calculadora">
        <form className="cartao form-conta" onSubmit={calcular}>
          <div className="campo campo-ingrediente">
            <label htmlFor="calc-ingrediente">Ingrediente (nome ou código)</label>
            <input
              id="calc-ingrediente"
              role="combobox"
              aria-expanded={listaAberta}
              aria-controls="calc-sugestoes"
              aria-autocomplete="list"
              aria-activedescendant={ativa >= 0 ? `calc-op-${ativa}` : undefined}
              autoComplete="off"
              spellCheck="false"
              value={texto}
              onChange={(e) => escrever(e.target.value)}
              onKeyDown={teclas}
              onBlur={() => setAberta(false)}
              onFocus={() => sugestoes.length > 0 && setAberta(true)}
            />
            {listaAberta && (
              <ul id="calc-sugestoes" role="listbox" className="sugestoes">
                {sugestoes.map((s, i) => (
                  <li
                    key={s.id}
                    id={`calc-op-${i}`}
                    role="option"
                    aria-selected={i === ativa}
                    className={i === ativa ? 'ativa' : undefined}
                    onMouseDown={(e) => {
                      e.preventDefault()
                      escolher(s)
                    }}
                  >
                    {s.nome_principal}
                    <small>{nomeEstado(s.estado)}</small>
                  </li>
                ))}
              </ul>
            )}
            <span className="campo-nota">Procura também pelos sinónimos. Para usar o código, cola-o aqui.</span>
          </div>

          <div className="campo">
            <label htmlFor="calc-gramas">Quantidade (g)</label>
            <input id="calc-gramas" inputMode="decimal" value={gramas} onChange={(e) => setGramas(e.target.value)} />
            <div className="porcoes" role="group" aria-label="Quantidades comuns">
              {PORCOES.map((p) => (
                <button key={p} type="button" className="secundario-pequeno" onClick={() => setGramas(String(p))}>
                  {p} g
                </button>
              ))}
            </div>
          </div>

          {erroForm && (
            <div className="dialogo-erro" role="alert">
              <p>{erroForm}</p>
            </div>
          )}

          <div className="botoes">
            <button type="submit" className="botao-principal" disabled={aCalcular}>
              {aCalcular ? 'A calcular…' : 'Calcular'}
            </button>
          </div>
        </form>

        {erroAtual && (
          <div className="painel-erro" role="alert">
            <p>
              {erroAtual.status === 404
                ? 'Ingrediente não encontrado. Confirma o código ou procura pelo nome.'
                : `Não foi possível calcular. ${erroAtual.message}.`}
            </p>
            {erroAtual.detalhes && (
              <ul>
                {erroAtual.detalhes.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {r && (
          <section className="cartao resultado" aria-live="polite">
            <div className="resultado-topo">
              <div>
                <h2>{ing.nome_principal}</h2>
                <p className="cartao-nota">
                  {nomeEstado(ing.estado)} · {numero(r.gramas)} g
                  {!r.aprovado && (
                    <>
                      {' '}
                      <span className={`selo-status status-${ing.status}`}>{nomeStatus(ing.status)}</span>
                    </>
                  )}
                </p>
              </div>
              <Link className="secundario-pequeno ligacao-botao-pequeno" to={`/ingredientes/${ing.id}`}>
                Ver ingrediente
              </Link>
            </div>

            <div className="numeros">
              <div>
                <span className="grande-numero">{numero(r.carbo_g)} g</span>
                <span className="legenda">Carboidratos totais</span>
              </div>
              <div>
                <span className="grande-numero liquido">{numero(r.carbo_liquido_g)} g</span>
                <span className="legenda">Carboidratos líquidos</span>
              </div>
            </div>

            <dl className="detalhe">
              <dt>Carboidratos por 100 g</dt>
              <dd>{numero(ing.carbo_100g)} g</dd>
              <dt>Fibra por 100 g</dt>
              <dd>{ing.fibra_100g != null ? `${numero(ing.fibra_100g)} g` : 'Sem dados'}</dd>
              {ing.indice_glicemico != null && (
                <>
                  <dt>Índice glicémico</dt>
                  <dd>{ing.indice_glicemico}</dd>
                </>
              )}
            </dl>
            <p className="formula">
              Totais = {numero(ing.carbo_100g)} g × {numero(r.gramas)} g ÷ 100. Líquidos = totais menos a fibra, nunca abaixo de 0.
            </p>
          </section>
        )}

        {recentes.length > 1 && (
          <section className="cartao">
            <h2>Cálculos recentes</h2>
            <ul className="recentes">
              {recentes.map((x) => (
                <li key={`${x.id}-${x.gramas}`}>
                  <button type="button" className="ligacao" onClick={() => setParams({ ingrediente: x.id, gramas: String(x.gramas) })}>
                    {x.nome}
                  </button>
                  <span>
                    {numero(x.gramas)} g → {numero(x.carbo_g)} g de carboidratos
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  )
}
