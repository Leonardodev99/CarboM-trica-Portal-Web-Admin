import { useState } from 'react'
import { adicionarMedida, adicionarSinonimo } from '../api/ingredientes.js'
import Dialogo from './Dialogo.jsx'

function Erro({ erro }) {
  if (!erro) return null
  return (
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
  )
}

function Acoes({ aoFechar, aGuardar, texto }) {
  return (
    <div className="dialogo-acoes">
      <button type="button" className="secundario" onClick={aoFechar}>
        Cancelar
      </button>
      <button type="submit" className="principal" disabled={aGuardar}>
        {aGuardar ? 'A guardar…' : texto}
      </button>
    </div>
  )
}

export function DialogoSinonimo({ ingredienteId, aoFechar, aoGuardar }) {
  const [nome, setNome] = useState('')
  const [idioma, setIdioma] = useState('pt')
  const [erro, setErro] = useState(null)
  const [aGuardar, setAGuardar] = useState(false)

  async function submeter(evento) {
    evento.preventDefault()
    setErro(null)
    setAGuardar(true)
    try {
      aoGuardar(await adicionarSinonimo(ingredienteId, { nome, idioma }))
    } catch (e) {
      setErro(e)
      setAGuardar(false)
    }
  }

  return (
    <Dialogo titulo="Novo sinónimo" aoFechar={aoFechar}>
      <form onSubmit={submeter}>
        <Erro erro={erro} />
        <div className="campo">
          <label htmlFor="sin-nome">Nome alternativo</label>
          <input id="sin-nome" required autoFocus value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor="sin-idioma">Idioma</label>
          <input id="sin-idioma" required list="idiomas" value={idioma} onChange={(e) => setIdioma(e.target.value)} />
          <datalist id="idiomas">
            <option value="pt" />
            <option value="en" />
            <option value="kmb" />
            <option value="umb" />
            <option value="kg" />
          </datalist>
        </div>
        <Acoes aoFechar={aoFechar} aGuardar={aGuardar} texto="Adicionar sinónimo" />
      </form>
    </Dialogo>
  )
}

export function DialogoMedida({ ingredienteId, aoFechar, aoGuardar }) {
  const [descricao, setDescricao] = useState('')
  const [gramas, setGramas] = useState('')
  const [erro, setErro] = useState(null)
  const [aGuardar, setAGuardar] = useState(false)

  async function submeter(evento) {
    evento.preventDefault()
    setErro(null)
    setAGuardar(true)
    try {
      aoGuardar(await adicionarMedida(ingredienteId, { descricao, gramas_equivalentes: Number(gramas) }))
    } catch (e) {
      setErro(e)
      setAGuardar(false)
    }
  }

  return (
    <Dialogo titulo="Nova medida caseira" aoFechar={aoFechar}>
      <form onSubmit={submeter}>
        <Erro erro={erro} />
        <div className="campo">
          <label htmlFor="med-desc">Medida</label>
          <input id="med-desc" required autoFocus placeholder="Ex.: 1 colher de sopa" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor="med-gramas">Equivale a (gramas)</label>
          <input id="med-gramas" type="number" required min="0" step="any" inputMode="decimal" value={gramas} onChange={(e) => setGramas(e.target.value)} />
        </div>
        <Acoes aoFechar={aoFechar} aGuardar={aGuardar} texto="Adicionar medida" />
      </form>
    </Dialogo>
  )
}
