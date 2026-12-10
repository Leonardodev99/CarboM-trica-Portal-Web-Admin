import { useState } from 'react'
import Dialogo from './Dialogo.jsx'

export default function DialogoConfirmar({ titulo, texto, rotulo, rotuloAtivo, aoFechar, aoConfirmar }) {
  const [erro, setErro] = useState(null)
  const [aTrabalhar, setATrabalhar] = useState(false)

  async function confirmar() {
    setErro(null)
    setATrabalhar(true)
    try {
      await aoConfirmar()
    } catch (e) {
      setErro(e.message)
      setATrabalhar(false)
    }
  }

  return (
    <Dialogo titulo={titulo} aoFechar={aoFechar}>
      <p className="dialogo-texto">{texto}</p>
      {erro && (
        <div className="dialogo-erro" role="alert">
          <p>{erro}</p>
        </div>
      )}
      <div className="dialogo-acoes">
        <button type="button" className="secundario" onClick={aoFechar}>
          Cancelar
        </button>
        <button type="button" className="principal" disabled={aTrabalhar} onClick={confirmar}>
          {aTrabalhar ? rotuloAtivo : rotulo}
        </button>
      </div>
    </Dialogo>
  )
}
