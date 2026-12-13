import { useEffect, useState } from 'react'
import { atualizarPerfilSaude, obterPerfilSaude } from '../api/usuarios.js'
import { TIPOS_DIABETES, gramas, nomeDefinidoPor, nomeTipoDiabetes } from './perfilSaude.js'

const numero = (t) => (t.trim() === '' ? undefined : Number(t.replace(',', '.')))

export default function PerfilSaude({ id, nome, aoGuardar }) {
  const [estado, setEstado] = useState({ id: null, perfil: null }) // perfil null = ainda não definido
  const [erro, setErro] = useState(null)
  const [versao, setVersao] = useState(0)
  const [aEditar, setAEditar] = useState(false)
  const [campos, setCampos] = useState({})
  const [erroForm, setErroForm] = useState(null)
  const [aGuardar, setAGuardar] = useState(false)
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    let ativo = true
    obterPerfilSaude(id).then(
      (perfil) => ativo && setEstado({ id, perfil }),
      (e) => ativo && (e.status === 404 ? setEstado({ id, perfil: null }) : setErro(e.message)),
    )
    return () => {
      ativo = false
    }
  }, [id, versao])

  const perfil = estado.id === id ? estado.perfil : undefined // undefined = a carregar

  function editar() {
    setAviso('')
    setErroForm(null)
    setCampos({
      tipo_diabetes: perfil?.tipo_diabetes ?? '',
      peso_kg: perfil?.peso_kg ?? '',
      meta_carbo_dia_g: perfil?.meta_carbo_dia_g ?? '',
      meta_carbo_refeicao_g: perfil?.meta_carbo_refeicao_g ?? '',
    })
    setAEditar(true)
  }

  const mudar = (campo) => (e) => setCampos((c) => ({ ...c, [campo]: e.target.value }))

  async function guardar(evento) {
    evento.preventDefault()
    setErroForm(null)
    setAGuardar(true)
    try {
      await atualizarPerfilSaude(id, {
        tipo_diabetes: campos.tipo_diabetes || undefined,
        peso_kg: numero(String(campos.peso_kg)),
        meta_carbo_dia_g: numero(String(campos.meta_carbo_dia_g)),
        meta_carbo_refeicao_g: numero(String(campos.meta_carbo_refeicao_g)),
      })
      setAEditar(false)
      setAviso('Perfil de saúde guardado.')
      setVersao((v) => v + 1)
      aoGuardar?.()
    } catch (e) {
      setErroForm(e)
    }
    setAGuardar(false)
  }

  return (
    <section className="cartao">
      <div className="cartao-topo">
        <h2>Perfil de saúde</h2>
        {perfil !== undefined && !aEditar && (
          <button type="button" className="secundario-pequeno" onClick={editar}>
            {perfil ? 'Editar' : 'Definir perfil'}
          </button>
        )}
      </div>

      <p className="aviso" role="status">
        {aviso}
      </p>

      {erro ? (
        <div className="painel-erro" role="alert">
          <p>Não foi possível carregar o perfil de saúde. {erro}.</p>
          <button type="button" onClick={() => { setErro(null); setVersao((v) => v + 1) }}>
            Tentar novamente
          </button>
        </div>
      ) : perfil === undefined ? (
        <p className="cartao-vazio">A carregar…</p>
      ) : aEditar ? (
        <form className="form-conta" onSubmit={guardar}>
          <p className="cartao-nota">
            Se mudares as metas de {nome}, ficam registadas como definidas por um profissional de saúde.
          </p>
          {erroForm && (
            <div className="dialogo-erro" role="alert">
              <p>{erroForm.message}</p>
              {erroForm.detalhes && (
                <ul>
                  {erroForm.detalhes.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <div className="campo">
            <label htmlFor="perfil-tipo">Tipo de diabetes</label>
            <select id="perfil-tipo" required value={campos.tipo_diabetes} onChange={mudar('tipo_diabetes')}>
              <option value="" disabled>
                Escolhe…
              </option>
              {TIPOS_DIABETES.map((t) => (
                <option key={t.valor} value={t.valor}>
                  {t.texto}
                </option>
              ))}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="perfil-peso">Peso (kg)</label>
            <input id="perfil-peso" inputMode="decimal" value={campos.peso_kg} onChange={mudar('peso_kg')} />
          </div>
          <div className="campo">
            <label htmlFor="perfil-dia">Meta de carboidratos por dia (g)</label>
            <input id="perfil-dia" inputMode="decimal" value={campos.meta_carbo_dia_g} onChange={mudar('meta_carbo_dia_g')} />
          </div>
          <div className="campo">
            <label htmlFor="perfil-refeicao">Meta de carboidratos por refeição (g)</label>
            <input id="perfil-refeicao" inputMode="decimal" value={campos.meta_carbo_refeicao_g} onChange={mudar('meta_carbo_refeicao_g')} />
          </div>
          <div className="botoes">
            <button type="submit" className="botao-principal" disabled={aGuardar}>
              {aGuardar ? 'A guardar…' : 'Guardar perfil'}
            </button>
            <button type="button" className="secundario-pequeno" disabled={aGuardar} onClick={() => setAEditar(false)}>
              Cancelar
            </button>
          </div>
        </form>
      ) : perfil === null ? (
        <p className="cartao-vazio">{nome} ainda não definiu o perfil de saúde. Podes defini-lo aqui.</p>
      ) : (
        <dl className="detalhe">
          <dt>Tipo de diabetes</dt>
          <dd>{nomeTipoDiabetes(perfil.tipo_diabetes)}</dd>
          <dt>Peso</dt>
          <dd>{perfil.peso_kg != null ? `${String(perfil.peso_kg).replace('.', ',')} kg` : 'Sem dados'}</dd>
          <dt>Meta por dia</dt>
          <dd>{perfil.meta_carbo_dia_g != null ? gramas(perfil.meta_carbo_dia_g) : 'Sem meta'}</dd>
          <dt>Meta por refeição</dt>
          <dd>{perfil.meta_carbo_refeicao_g != null ? gramas(perfil.meta_carbo_refeicao_g) : 'Sem meta'}</dd>
          <dt>Metas definidas</dt>
          <dd>{nomeDefinidoPor(perfil.definido_por)}</dd>
        </dl>
      )}
    </section>
  )
}
