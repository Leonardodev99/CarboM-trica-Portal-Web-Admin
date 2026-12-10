import { useState } from 'react'
import { atualizarIngrediente } from '../api/ingredientes.js'
import Dialogo from './Dialogo.jsx'
import { ESTADOS } from './estados.js'

const numero = (texto) => (texto === '' ? null : Number(texto))

export default function FormularioIngrediente({ ingrediente, categorias, fontes, aoFechar, aoGuardar }) {
  const [nome, setNome] = useState(ingrediente.nome_principal)
  const [estado, setEstado] = useState(ingrediente.estado)
  const [carbo, setCarbo] = useState(String(ingrediente.carbo_100g))
  const [fibra, setFibra] = useState(String(ingrediente.fibra_100g ?? ''))
  const [ig, setIg] = useState(ingrediente.indice_glicemico == null ? '' : String(ingrediente.indice_glicemico))
  const [origem, setOrigem] = useState(ingrediente.origem_angola)
  const [categoriaId, setCategoriaId] = useState(ingrediente.categoria_id)
  const [fonteId, setFonteId] = useState(ingrediente.fonte_dados_id ?? '')
  const [erro, setErro] = useState(null)
  const [aGuardar, setAGuardar] = useState(false)

  async function submeter(evento) {
    evento.preventDefault()
    setErro(null)
    setAGuardar(true)
    try {
      const resultado = await atualizarIngrediente(ingrediente.id, {
        nome_principal: nome,
        estado,
        carbo_100g: numero(carbo),
        fibra_100g: numero(fibra) ?? 0,
        indice_glicemico: numero(ig),
        origem_angola: origem,
        categoria_id: categoriaId,
        fonte_dados_id: fonteId || null,
      })
      aoGuardar(resultado)
    } catch (e) {
      setErro(e)
      setAGuardar(false)
    }
  }

  return (
    <Dialogo titulo={`Editar ${ingrediente.nome_principal}`} aoFechar={aoFechar}>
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
          <label htmlFor="ing-nome">Nome</label>
          <input id="ing-nome" required autoFocus value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>

        <div className="campos-2">
          <div className="campo">
            <label htmlFor="ing-estado">Estado</label>
            <select id="ing-estado" value={estado} onChange={(e) => setEstado(e.target.value)}>
              {ESTADOS.map((e) => (
                <option key={e.valor} value={e.valor}>
                  {e.texto}
                </option>
              ))}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="ing-categoria">Categoria</label>
            <select id="ing-categoria" required value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="campos-2">
          <div className="campo">
            <label htmlFor="ing-carbo">Carboidratos (g por 100 g)</label>
            <input id="ing-carbo" type="number" required min="0" max="100" step="any" inputMode="decimal" value={carbo} onChange={(e) => setCarbo(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor="ing-fibra">Fibra (g por 100 g)</label>
            <input id="ing-fibra" type="number" min="0" max="100" step="any" inputMode="decimal" value={fibra} onChange={(e) => setFibra(e.target.value)} />
          </div>
        </div>

        <div className="campos-2">
          <div className="campo">
            <label htmlFor="ing-ig">Índice glicémico (opcional)</label>
            <input id="ing-ig" type="number" min="0" max="200" step="1" inputMode="numeric" value={ig} onChange={(e) => setIg(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor="ing-fonte">Fonte de dados</label>
            <select id="ing-fonte" value={fonteId} onChange={(e) => setFonteId(e.target.value)}>
              <option value="">Sem fonte</option>
              {fontes.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nome}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="campo-check">
          <input type="checkbox" checked={origem} onChange={(e) => setOrigem(e.target.checked)} />
          Alimento de origem angolana
        </label>

        <div className="dialogo-acoes">
          <button type="button" className="secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="principal" disabled={aGuardar}>
            {aGuardar ? 'A guardar…' : 'Guardar alterações'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}
