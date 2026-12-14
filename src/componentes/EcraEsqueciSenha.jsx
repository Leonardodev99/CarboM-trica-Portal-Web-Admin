import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { esqueciSenha } from '../api/auth.js'
import LayoutAcesso from './LayoutAcesso.jsx'

export function ErroAcesso({ erro }) {
  if (!erro) return null
  return (
    <div className="login-erro" role="alert">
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

export default function EcraEsqueciSenha() {
  const navegar = useNavigate()
  const [email, setEmail] = useState(useLocation().state?.email ?? '')
  const [aEnviar, setAEnviar] = useState(false)
  const [erro, setErro] = useState(null)

  async function submeter(evento) {
    evento.preventDefault()
    setErro(null)
    setAEnviar(true)
    try {
      const r = await esqueciSenha(email.trim())
      navegar('/redefinir-senha', { state: { email: email.trim(), mensagem: r.mensagem, validade: r.validade_minutos } })
    } catch (e) {
      setErro(e)
      setAEnviar(false)
    }
  }

  return (
    <LayoutAcesso>
      <form onSubmit={submeter}>
        <h1>Esqueci minha senha</h1>
        <p className="login-nota">Indica o email da tua conta. Enviamos-te um código de 6 dígitos para criares uma senha nova.</p>

        <ErroAcesso erro={erro} />

        <label htmlFor="rec-email">Email</label>
        <div className="login-campo">
          <svg className="login-icone" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2.5" />
            <path d="m4 7 8 6 8-6" />
          </svg>
          <input id="rec-email" type="email" autoComplete="username" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>

        <button className="login-entrar" type="submit" disabled={aEnviar}>
          {aEnviar ? 'A enviar…' : 'Enviar código'}
        </button>

        <p className="login-links">
          <Link to="/login" state={{ email }}>
            Voltar ao início de sessão
          </Link>
        </p>
      </form>
    </LayoutAcesso>
  )
}
