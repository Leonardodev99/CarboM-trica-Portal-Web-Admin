import { useEffect, useState } from 'react'
import { obterProgresso } from '../api/usuarios.js'
import { gramas } from './perfilSaude.js'

const dia = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-PT', { weekday: 'short', day: 'numeric' })
const decimal = (n) => String(n).replace('.', ',')

export default function ProgressoPerfil({ id, versao }) {
  const [estado, setEstado] = useState({ chave: null, dados: null }) // dados null = sem metas
  const [erro, setErro] = useState(null)
  const [tentativa, setTentativa] = useState(0)
  const chave = `${id}|${versao}|${tentativa}`

  useEffect(() => {
    let ativo = true
    obterProgresso(id).then(
      (dados) => ativo && setEstado({ chave, dados }),
      (e) => ativo && (e.status === 404 ? setEstado({ chave, dados: null }) : setErro(e.message)),
    )
    return () => {
      ativo = false
    }
  }, [id, chave])

  const carregado = estado.chave === chave
  const p = estado.dados
  const escala = p ? Math.max(p.meta_carbo_dia_g * 1.4, ...p.dias.map((d) => d.total_g)) : 1
  const hoje = p?.dias[p.dias.length - 1]

  return (
    <section className="cartao">
      <h2>Progresso</h2>
      <p className="cartao-nota">Carboidratos consumidos nos últimos 7 dias, face à meta diária. O hoje pode estar incompleto.</p>

      {erro ? (
        <div className="painel-erro" role="alert">
          <p>Não foi possível carregar o progresso. {erro}.</p>
          <button type="button" onClick={() => { setErro(null); setTentativa((t) => t + 1) }}>
            Tentar novamente
          </button>
        </div>
      ) : !carregado ? (
        <p className="cartao-vazio">A carregar…</p>
      ) : !p ? (
        <p className="cartao-vazio">Sem meta diária definida, não há progresso para mostrar.</p>
      ) : (
        <>
          <dl className="detalhe resumo-progresso">
            <dt>Hoje</dt>
            <dd>
              {gramas(hoje.total_g)} ({decimal(hoje.percentagem_da_meta)} % da meta)
            </dd>
            <dt>Média por dia</dt>
            <dd>{gramas(p.media_dia_g)}</dd>
            <dt>Acima da meta</dt>
            <dd>
              {p.dias_acima_da_meta} {p.dias_acima_da_meta === 1 ? 'dia' : 'dias'} em 7
            </dd>
          </dl>

          <div className="barras" aria-hidden="true">
            <span className="linha-meta" style={{ bottom: `${(p.meta_carbo_dia_g / escala) * 100}%` }}>
              Meta {gramas(p.meta_carbo_dia_g)}
            </span>
            {p.dias.map((d) => (
              <div key={d.data} className="barra-dia">
                <span className="barra-valor">{decimal(Math.round(d.total_g))}</span>
                <span className={d.acima_da_meta ? 'barra acima' : 'barra'} style={{ height: `${(d.total_g / escala) * 100}%` }} />
                <span className="barra-nome">{dia(d.data)}</span>
              </div>
            ))}
          </div>
          <p className="legenda-barras" aria-hidden="true">
            <span className="chave chave-ok" /> Dentro da meta <span className="chave chave-acima" /> Acima da meta
          </p>

          <table className="so-leitor">
            <caption>Carboidratos por dia</caption>
            <thead>
              <tr>
                <th scope="col">Dia</th>
                <th scope="col">Total</th>
                <th scope="col">Da meta</th>
              </tr>
            </thead>
            <tbody>
              {p.dias.map((d) => (
                <tr key={d.data}>
                  <td>{dia(d.data)}</td>
                  <td>{gramas(d.total_g)}</td>
                  <td>
                    {decimal(d.percentagem_da_meta)} %{d.acima_da_meta ? ', acima da meta' : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  )
}
