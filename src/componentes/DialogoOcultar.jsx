import { useState } from 'react'
import { ocultarReceita } from '../api/moderacao.js'
import Dialogo from './Dialogo.jsx'

export default function DialogoOcultar({ receita, novamente, aoFechar, aoOcultar }) {
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState(null)
  const [aGuardar, setAGuardar] = useState(false)

  async function submeter(evento) {
    evento.preventDefault()
    setErro(null)
    setAGuardar(true)
    try {
      aoOcultar(await ocultarReceita(receita.id, motivo.trim()))
    } catch (e) {
      setErro(e)
      setAGuardar(false)
    }
  }

  return (
    <Dialogo titulo={`${novamente ? 'Ocultar outra vez' : 'Ocultar'} ${receita.nome}?`} aoFechar={aoFechar}>
      <form onSubmit={submeter}>
        <p className="dialogo-texto">
          A receita deixa de ser pública. Quem a criou vê o motivo na aplicação e pode pedir uma revisão.
          {novamente && ' O pedido de revisão atual é limpo.'}
        </p>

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
          <label htmlFor="motivo-ocultar">Motivo (3 a 500 caracteres)</label>
          <textarea id="motivo-ocultar" required autoFocus rows="4" maxLength="500" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        </div>

        <div className="dialogo-acoes">
          <button type="button" className="secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="perigo-cheio" disabled={aGuardar || motivo.trim().length < 3}>
            {aGuardar ? 'A ocultar…' : 'Ocultar receita'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
