import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { esqueciSenha, redefinirSenha } from '../api/auth.js'
import { ErroAcesso } from './EcraEsqueciSenha.jsx'
import LayoutAcesso from './LayoutAcesso.jsx'

const ESPERA_REENVIO = 60 // o backend só aceita um pedido por minuto

export default function EcraRedefinirSenha() {
  const navegar = useNavigate()
  const estado = useLocation().state
  const email = estado?.email
  const [codigo, setCodigo] = useState('')
  const [nova, setNova] = useState('')
  const [repetir, setRepetir] = useState('')
  const [ver, setVer] = useState(false)
  const [aGuardar, setAGuardar] = useState(false)
  const [erro, setErro] = useState(null)
  const [info, setInfo] = useState(estado?.mensagem ?? '')
  const [validade, setValidade] = useState(estado?.validade ?? 15)
  const [espera, setEspera] = useState(ESPERA_REENVIO)
  const [aReenviar, setAReenviar] = useState(false)

  useEffect(() => {
    if (espera <= 0) return
    const t = setTimeout(() => setEspera((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [espera])

  // Sem email (abriu esta página diretamente): volta ao primeiro passo
  if (!email) return <Navigate to="/esqueci-senha" replace />

  async function submeter(evento) {
    evento.preventDefault()
    setErro(null)
    if (nova !== repetir) {
      setErro({ message: 'As senhas novas não são iguais.' })
      return
    }
    setAGuardar(true)
    try {
      const r = await redefinirSenha({ email, codigo, nova_senha: nova })
      navegar('/login', { replace: true, state: { email, aviso: r.mensagem } })
    } catch (e) {
      setErro(e)
      setAGuardar(false)
    }
  }

  async function reenviar() {
    setErro(null)
    setAReenviar(true)
    try {
      const r = await esqueciSenha(email)
      setInfo(r.mensagem)
      setValidade(r.validade_minutos)
      setCodigo('')
      setEspera(ESPERA_REENVIO)
    } catch (e) {
      setErro(e)
    }
    setAReenviar(false)
  }

  const tipo = ver ? 'text' : 'password'

  return (
    <LayoutAcesso>
      <form onSubmit={submeter}>
        <h1>Criar senha nova</h1>
        <p className="login-nota">
          {info || 'Se o email estiver registado, enviámos um código de 6 dígitos para ele.'} O código para <strong>{email}</strong> vale {validade} minutos.
        </p>

        <ErroAcesso erro={erro} />

        <label htmlFor="red-codigo">Código</label>
        <input
          id="red-codigo"
          className="login-codigo"
          required
          autoFocus
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength="6"
          pattern="[0-9]{6}"
          placeholder="000000"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
        />

        <label htmlFor="red-nova">Senha nova</label>
        <div className="login-campo login-senha">
          <svg className="login-icone" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
            <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
          </svg>
          <input id="red-nova" type={tipo} required minLength="8" maxLength="72" autoComplete="new-password" value={nova} onChange={(e) => setNova(e.target.value)} />
          <button type="button" aria-controls="red-nova red-repetir" onClick={() => setVer(!ver)}>
            {ver ? 'Ocultar' : 'Mostrar'}
          </button>
        </div>
        <span className="login-dica">Entre 8 e 72 caracteres.</span>

        <label htmlFor="red-repetir">Repetir a senha nova</label>
        <div className="login-campo">
          <svg className="login-icone" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
            <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
          </svg>
          <input id="red-repetir" type={tipo} required autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} />
        </div>

        <button className="login-entrar" type="submit" disabled={aGuardar || codigo.length !== 6 || !nova || !repetir}>
          {aGuardar ? 'A guardar…' : 'Redefinir senha'}
        </button>

        <p className="login-links">
          <button type="button" className="login-link-botao" disabled={espera > 0 || aReenviar} onClick={reenviar}>
            {aReenviar ? 'A enviar…' : espera > 0 ? `Reenviar código (${espera} s)` : 'Reenviar código'}
          </button>
          <Link to="/esqueci-senha" state={{ email }}>
            Usar outro email
          </Link>
        </p>
      </form>
    </LayoutAcesso>
  )
}
