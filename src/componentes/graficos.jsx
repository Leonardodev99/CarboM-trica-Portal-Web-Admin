import { Link } from 'react-router-dom'
import { COR, numero, useDica } from './graficosBase.js'
import '../styles/Graficos.css'

// Cores das séries (validadas: ver README). A cor segue a entidade, nunca a posição.
const TEXTO_ESCURO = new Set([COR.amarelo]) // etiqueta dentro do amarelo é quase preta


export function CartaoGrafico({ titulo, nota, className = '', children, tabela }) {
  return (
    <section className={`cartao-grafico ${className}`}>
      <h2>{titulo}</h2>
      {nota && <p className="grafico-nota">{nota}</p>}
      {children}
      {tabela && (
        <details className="vista-tabela">
          <summary>Ver como tabela</summary>
          <table>
            <thead>
              <tr>
                {tabela.colunas.map((c, i) => (
                  <th key={c} scope="col" className={i > 0 ? 'num' : undefined}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tabela.linhas.map((l) => (
                <tr key={l[0]}>
                  {l.map((c, i) => (
                    <td key={i} className={i > 0 ? 'num' : undefined}>
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </section>
  )
}

// Teto "redondo" para o eixo: 5, 10, 15, 20, 30, 40, 50…
function tetoRedondo(max) {
  const passo = max <= 20 ? 5 : max <= 50 ? 10 : max <= 200 ? 20 : 50
  const teto = Math.max(Math.ceil(max / passo) * passo, 5)
  return teto % 2 ? teto + 1 : teto // par, para o eixo ter um valor inteiro a meio
}

/** Colunas: uma série, ao longo do tempo. Rotula o último valor e o pico; o resto fica na dica e na tabela. */
export function Colunas({ dados, cor = COR.azul, descricao }) {
  const dica = useDica()
  const max = Math.max(...dados.map((d) => d.valor))
  const teto = tetoRedondo(max)
  const ticks = [0, teto / 2, teto]
  const pico = dados.findIndex((d) => d.valor === max)
  return (
    <div className="colunas" role="group" aria-label={descricao}>
      <div className="col-eixo" aria-hidden="true">
        {ticks.map((t) => (
          <span key={t} style={{ bottom: `${(t / teto) * 100}%` }}>
            {t}
          </span>
        ))}
      </div>
      <div className="col-area">
        {ticks.map((t) => (
          <span key={t} className="col-grade" style={{ bottom: `${(t / teto) * 100}%` }} />
        ))}
        <div className="col-lista">
          {dados.map((d, i) => (
            <div key={d.rotulo} className="col" {...dica.alvo(d.rotulo, d.valor)} aria-label={`${d.rotulo}: ${d.valor}`}>
              {(i === dados.length - 1 || i === pico) && d.valor > 0 && <span className="col-valor">{d.valor}</span>}
              <span className="col-barra" style={{ height: `${(d.valor / teto) * 100}%`, background: cor }} />
            </div>
          ))}
        </div>
      </div>
      <div className="col-rotulos" aria-hidden="true">
        {dados.map((d) => (
          <span key={d.rotulo}>{d.curto ?? d.rotulo}</span>
        ))}
      </div>
      {dica.elemento}
    </div>
  )
}

/** Barras horizontais ordenadas: comparar partes e ler o valor na ponta. Uma só cor. */
export function BarrasOrdenadas({ dados, cor = COR.azul, unidade = '', empilhado = false }) {
  const dica = useDica()
  const max = Math.max(...dados.map((d) => d.valor), 1)
  return (
    <ul className={empilhado ? 'barras-ordenadas empilhado' : 'barras-ordenadas'}>
      {dados.map((d) => (
        <li key={d.rotulo} {...dica.alvo(d.rotulo, `${numero(d.valor)}${unidade}`)}>
          <span className="rank-nome">{d.para ? <Link to={d.para}>{d.rotulo}</Link> : d.rotulo}</span>
          <span className="rank-trilho">
            <span className="rank-barra" style={{ '--p': d.valor / max, background: cor }} />
            <span className="rank-fim">{numero(d.valor)}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Barra segmentada: um todo dividido em partes (até 6). O valor vai dentro do bloco quando cabe. */
export function BarraSegmentada({ partes, descricao }) {
  const dica = useDica()
  const visiveis = partes.filter((p) => p.valor > 0)
  const total = partes.reduce((t, p) => t + p.valor, 0)
  return (
    <div>
      <div className="segmentada" role="group" aria-label={descricao}>
        {visiveis.map((p) => {
          const parte = p.valor / total
          return (
            <span
              key={p.rotulo}
              className="segmento"
              style={{ flex: `${p.valor} 1 0`, background: p.cor, color: TEXTO_ESCURO.has(p.cor) ? '#0b0b0b' : '#fff' }}
              {...dica.alvo(p.rotulo, `${numero(p.valor)} (${Math.round(parte * 100)} %)`)}
              aria-label={`${p.rotulo}: ${p.valor}`}
            >
              {parte >= 0.12 ? numero(p.valor) : ''}
            </span>
          )
        })}
      </div>
      <ul className="legenda-segmentada">
        {partes.map((p) => (
          <li key={p.rotulo}>
            <span className="seg-chave" style={{ background: p.cor }} />
            {p.para ? <Link to={p.para}>{p.rotulo}</Link> : p.rotulo}
          </li>
        ))}
      </ul>
      {dica.elemento}
    </div>
  )
}

/** Pizza: um todo dividido em poucas partes (até 6). O valor e a percentagem estão na dica, na legenda e na tabela. */
export function Pizza({ partes, descricao, rotuloTotal = 'no total' }) {
  const dica = useDica()
  const total = partes.reduce((t, p) => t + p.valor, 0)
  const R = 90
  const C = 100
  const presentes = partes.filter((p) => p.valor > 0)
  const fatias = presentes.map((p, k) => {
      const antes = presentes.slice(0, k).reduce((t, x) => t + x.valor, 0)
      const inicio = antes / total
      const fim = (antes + p.valor) / total
      const ponto = (f, r = R) => [C + r * Math.sin(f * 2 * Math.PI), C - r * Math.cos(f * 2 * Math.PI)]
      const [x1, y1] = ponto(inicio)
      const [x2, y2] = ponto(fim)
      const meio = ponto((inicio + fim) / 2, R * 0.62)
      // uma só fatia ocupa o círculo inteiro
      const d =
        fim - inicio >= 0.9999
          ? `M ${C} ${C - R} A ${R} ${R} 0 1 1 ${C - 0.01} ${C - R} Z`
          : `M ${C} ${C} L ${x1} ${y1} A ${R} ${R} 0 ${fim - inicio > 0.5 ? 1 : 0} 1 ${x2} ${y2} Z`
      return { ...p, d, meio, parte: p.valor / total }
  })
  if (total === 0) return <p className="grafico-nota">Ainda não há dados para mostrar.</p>
  return (
    <div className="pizza">
      <svg viewBox="0 0 200 200" role="group" aria-label={descricao} className="pizza-svg">
        {fatias.map((f) => (
          <path
            key={f.rotulo}
            d={f.d}
            fill={f.cor}
            stroke="#fff"
            strokeWidth="2"
            className="pizza-fatia"
            {...dica.alvo(f.rotulo, `${numero(f.valor)} (${Math.round(f.parte * 100)} %)`)}
            aria-label={`${f.rotulo}: ${f.valor}`}
          />
        ))}
        {fatias.map(
          (f) =>
            f.parte >= 0.1 && (
              <text
                key={f.rotulo}
                x={f.meio[0]}
                y={f.meio[1]}
                textAnchor="middle"
                dominantBaseline="central"
                className="pizza-texto"
                fill={TEXTO_ESCURO.has(f.cor) ? '#0b0b0b' : '#fff'}
              >
                {Math.round(f.parte * 100)} %
              </text>
            ),
        )}
      </svg>
      <ul className="pizza-legenda">
        {partes.map((p) => (
          <li key={p.rotulo}>
            <span className="seg-chave" style={{ background: p.cor }} />
            <span className="pizza-nome">{p.rotulo}</span>
            <strong>{numero(p.valor)}</strong>
          </li>
        ))}
        <li className="pizza-total">
          <span>
            {numero(total)} {rotuloTotal}
          </span>
        </li>
      </ul>
      {dica.elemento}
    </div>
  )
}
