import { useState } from 'react'
import { rejeitarIngrediente } from '../api/ingredientes.js'
import Dialogo from './Dialogo.jsx'

export default function DialogoRejeitar({ ingrediente, aoFechar, aoRejeitar }) {
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState(null)
  const [aGuardar, setAGuardar] = useState(false)

  async function submeter(evento) {
    evento.preventDefault()
    setErro(null)
    setAGuardar(true)
    try {
      aoRejeitar(await rejeitarIngrediente(ingrediente.id, motivo))
    } catch (e) {
      setErro(e)
      setAGuardar(false)
    }
  }

  return (
    <Dialogo titulo={`Rejeitar ${ingrediente.nome_principal}?`} aoFechar={aoFechar}>
      <form onSubmit={submeter}>
        <p className="dialogo-texto">
          O motivo fica guardado no ingrediente, para quem o propôs poder corrigi-lo.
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
          <label htmlFor="motivo">Motivo da rejeição</label>
          <textarea id="motivo" required autoFocus rows="4" maxLength="500" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        </div>

        <div className="dialogo-acoes">
          <button type="button" className="secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="perigo-cheio" disabled={aGuardar || !motivo.trim()}>
            {aGuardar ? 'A rejeitar…' : 'Rejeitar ingrediente'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
