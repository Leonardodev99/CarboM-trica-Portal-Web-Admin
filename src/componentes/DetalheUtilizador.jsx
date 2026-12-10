import { useEffect, useState } from 'react'
import { mudarPapel, obterUsuario } from '../api/usuarios.js'
import Dialogo from './Dialogo.jsx'
import { PAPEIS } from './papeis.js'

const dataHora = (iso) =>
  new Date(iso).toLocaleString('pt-PT', { dateStyle: 'long', timeStyle: 'short' })

export default function DetalheUtilizador({ id, ehEu, aoFechar, aoMudarPapel }) {
  const [u, setU] = useState(null)
  const [papel, setPapel] = useState('usuario')
  const [erro, setErro] = useState(null)
  const [aGuardar, setAGuardar] = useState(false)

  useEffect(() => {
    let ativo = true
    obterUsuario(id).then(
      (r) => {
        if (!ativo) return
        setU(r)
        setPapel(r.papel)
      },
      (e) => ativo && setErro(e.message),
    )
    return () => {
      ativo = false
    }
  }, [id])

  async function guardar(evento) {
    evento.preventDefault()
    setErro(null)
    setAGuardar(true)
    try {
      aoMudarPapel(await mudarPapel(id, papel))
    } catch (e) {
      setErro(e.message)
      setAGuardar(false)
    }
  }

  return (
    <Dialogo titulo={u ? u.nome : 'Utilizador'} aoFechar={aoFechar}>
      {erro && (
        <p className="dialogo-erro" role="alert">
          {erro}
        </p>
      )}

      {!u && !erro && <p className="dialogo-texto">A carregar…</p>}

      {u && (
        <form onSubmit={guardar}>
          <dl className="detalhe">
            <dt>Email</dt>
            <dd>{u.email}</dd>
            <dt>Estado do email</dt>
            <dd>
              {u.email_confirmado_em
                ? `Confirmado em ${dataHora(u.email_confirmado_em)}`
                : 'Por confirmar. Ainda não consegue entrar na app.'}
            </dd>
            <dt>Conta criada</dt>
            <dd>{dataHora(u.criado_em)}</dd>
          </dl>

          <label htmlFor="papel">Papel</label>
          <select id="papel" value={papel} disabled={ehEu} onChange={(e) => setPapel(e.target.value)}>
            {PAPEIS.map((p) => (
              <option key={p.valor} value={p.valor}>
                {p.texto}
              </option>
            ))}
          </select>
          {ehEu && <p className="dialogo-nota">Não podes alterar o teu próprio papel.</p>}

          <div className="dialogo-acoes">
            <button type="button" className="secundario" onClick={aoFechar}>
              Fechar
            </button>
            {!ehEu && (
              <button type="submit" className="principal" disabled={aGuardar || papel === u.papel}>
                {aGuardar ? 'A guardar…' : 'Guardar papel'}
              </button>
            )}
          </div>
        </form>
      )}

      {!u && erro && (
        <div className="dialogo-acoes">
          <button type="button" className="secundario" onClick={aoFechar}>
            Fechar
          </button>
        </div>
      )}
    </Dialogo>
  )
}
