import { useState } from 'react'
import { atualizarFonte, criarFonte } from '../api/fontes.js'
import Dialogo from './Dialogo.jsx'
import { NIVEIS } from './niveis.js'

/** Cria uma fonte (sem `fonte`) ou edita a que for passada. */
export default function FormularioFonte({ fonte, aoFechar, aoGuardar }) {
  const [nome, setNome] = useState(fonte?.nome ?? '')
  const [nivel, setNivel] = useState(fonte?.nivel_confianca ?? 'alto')
  const [referencia, setReferencia] = useState(fonte?.referencia ?? '')
  const [site, setSite] = useState(fonte?.site_oficial ?? '')
  const [ano, setAno] = useState(fonte?.ano ?? '')
  const [erro, setErro] = useState(null)
  const [aGuardar, setAGuardar] = useState(false)

  async function submeter(evento) {
    evento.preventDefault()
    setErro(null)
    setAGuardar(true)
    const dados = {
      nome,
      nivel_confianca: nivel,
      referencia: referencia.trim() || null,
      site_oficial: site.trim() || null,
      ano: ano === '' ? null : Number(ano),
    }
    try {
      const resultado = fonte ? await atualizarFonte(fonte.id, dados) : await criarFonte(dados)
      aoGuardar(resultado, !fonte)
    } catch (e) {
      setErro(e)
      setAGuardar(false)
    }
  }

  return (
    <Dialogo titulo={fonte ? `Editar ${fonte.nome}` : 'Nova fonte de dados'} aoFechar={aoFechar}>
      <form onSubmit={submeter}>
        {erro && (
          <div className="dialogo-erro" role="alert">
            <p>{erro.message}</p>
            {erro.detalhes && (
              <ul>
                {erro.detalhes.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="campo">
          <label htmlFor="fonte-nome">Nome</label>
          <input id="fonte-nome" required autoFocus value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>

        <div className="campo">
          <label htmlFor="fonte-nivel">Nível de confiança</label>
          <select id="fonte-nivel" value={nivel} onChange={(e) => setNivel(e.target.value)}>
            {NIVEIS.map((n) => (
              <option key={n.valor} value={n.valor}>
                {n.texto}
              </option>
            ))}
          </select>
        </div>

        <div className="campo">
          <label htmlFor="fonte-ref">Referência (opcional)</label>
          <input id="fonte-ref" value={referencia} onChange={(e) => setReferencia(e.target.value)} />
        </div>

        <div className="campo">
          <label htmlFor="fonte-site">Site oficial (opcional)</label>
          <input id="fonte-site" type="url" inputMode="url" placeholder="https://…" value={site} onChange={(e) => setSite(e.target.value)} />
        </div>

        <div className="campo">
          <label htmlFor="fonte-ano">Ano (opcional)</label>
          <input
            id="fonte-ano"
            type="number"
            inputMode="numeric"
            min="1900"
            max="2100"
            value={ano}
            onChange={(e) => setAno(e.target.value)}
          />
        </div>

        <div className="dialogo-acoes">
          <button type="button" className="secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="principal" disabled={aGuardar}>
            {aGuardar ? 'A guardar…' : fonte ? 'Guardar alterações' : 'Criar fonte'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
