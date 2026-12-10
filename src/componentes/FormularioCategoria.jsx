import { useState } from 'react'
import { atualizarCategoria, criarCategoria } from '../api/categorias.js'
import Dialogo from './Dialogo.jsx'

/** Cria uma categoria (sem `categoria`) ou edita a que for passada. */
export default function FormularioCategoria({ categoria, aoFechar, aoGuardar }) {
  const [nome, setNome] = useState(categoria?.nome ?? '')
  const [erro, setErro] = useState(null)
  const [aGuardar, setAGuardar] = useState(false)

  async function submeter(evento) {
    evento.preventDefault()
    setErro(null)
    setAGuardar(true)
    try {
      const resultado = categoria
        ? await atualizarCategoria(categoria.id, { nome })
        : await criarCategoria({ nome })
      aoGuardar(resultado, !categoria)
    } catch (e) {
      setErro(e)
      setAGuardar(false)
    }
  }

  return (
    <Dialogo titulo={categoria ? `Editar ${categoria.nome}` : 'Nova categoria'} aoFechar={aoFechar}>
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
          <label htmlFor="categoria-nome">Nome</label>
          <input id="categoria-nome" required autoFocus value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>

        <div className="dialogo-acoes">
          <button type="button" className="secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="principal" disabled={aGuardar}>
            {aGuardar ? 'A guardar…' : categoria ? 'Guardar alterações' : 'Criar categoria'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
