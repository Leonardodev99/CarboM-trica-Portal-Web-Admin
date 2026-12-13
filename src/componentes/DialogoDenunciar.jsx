import { useState } from 'react'
import { denunciarReceita } from '../api/moderacao.js'
import Dialogo from './Dialogo.jsx'

export default function DialogoDenunciar({ receita, aoFechar, aoDenunciar }) {
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState(null)
  const [aGuardar, setAGuardar] = useState(false)

  async function submeter(evento) {
    evento.preventDefault()
    setErro(null)
    setAGuardar(true)
    try {
      aoDenunciar(await denunciarReceita(receita.id, motivo.trim()))
    } catch (e) {
      setErro(e)
      setAGuardar(false)
    }
  }

  return (
    <Dialogo titulo={`Denunciar ${receita.nome}?`} aoFechar={aoFechar}>
      <form onSubmit={submeter}>
        <p className="dialogo-texto">
          A denúncia entra na fila de moderação em nome da tua conta. A receita continua pública até a ocultares.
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
          <label htmlFor="motivo-denuncia">Motivo (5 a 500 caracteres)</label>
          <textarea id="motivo-denuncia" required autoFocus rows="4" maxLength="500" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        </div>

        <div className="dialogo-acoes">
          <button type="button" className="secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="perigo-cheio" disabled={aGuardar || motivo.trim().length < 5}>
            {aGuardar ? 'A denunciar…' : 'Denunciar receita'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
