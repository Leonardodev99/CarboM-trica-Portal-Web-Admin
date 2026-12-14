import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { entrar } from '../api/auth.js'
import Balanca from '../componentes/Balanca.jsx'
import '../styles/EcraLogin.css'

const relogio = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export default function EcraLogin() {
  const navegar = useNavigate()
  const estado = useLocation().state
  const [email, setEmail] = useState(estado?.email ?? '')
  const [senha, setSenha] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [aEntrar, setAEntrar] = useState(false)
  const [erro, setErro] = useState(null)
  const [maiusculas, setMaiusculas] = useState(false)
  const [bloqueio, setBloqueio] = useState(null) // { email, segundos } depois de um 429

  // O limite da API é por email: outro email pode tentar
  const bloqueado = bloqueio?.segundos > 0 && bloqueio.email === email.trim().toLowerCase()

  useEffect(() => {
    if (!bloqueio?.segundos) return
    const espera = setTimeout(() => {
      setBloqueio({ ...bloqueio, segundos: bloqueio.segundos - 1 })
      if (bloqueio.segundos === 1) setErro(null)
    }, 1000)
    return () => clearTimeout(espera)
  }, [bloqueio])

  async function submeter(evento) {
    evento.preventDefault()
    setErro(null)
    setAEntrar(true)
    try {
      await entrar(email.trim(), senha)
      navegar('/painel', { replace: true })
    } catch (e) {
      setErro(e)
      if (e.status === 429) {
        setBloqueio({ email: email.trim().toLowerCase(), segundos: e.tentarEmSegundos })
      }
      setAEntrar(false)
    }
  }

  return (
    <main className="login">
      <div className="login-marca">
        <Balanca />
        <p className="login-nome">CarboMétrica</p>
        <p className="login-subtitulo">Portal de administração</p>
        <ul className="login-pontos">
          <li>Aprovar ingredientes e gerir as fontes de dados</li>
          <li>Moderar as receitas denunciadas</li>
          <li>Acompanhar utilizadores, categorias e números</li>
        </ul>
        <svg className="login-grafico" viewBox="0 0 160 48" aria-hidden="true">
          {[14, 22, 18, 30, 26, 38, 46].map((h, k) => (
            <rect key={k} x={4 + k * 22} y={48 - h} width="12" height={h} rx="3" />
          ))}
        </svg>
        <p className="login-rodape">Clafaleo Tech · UNITEL GO Challenge</p>
      </div>

      <div className="login-painel">
        <form onSubmit={submeter}>
          <h1>Iniciar sessão</h1>
          <p className="login-nota">Acesso reservado a administradores.</p>

          {estado?.aviso && !erro && (
            <p className="login-sucesso" role="status">
              {estado.aviso}
            </p>
          )}

          {erro && (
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
          )}

          <label htmlFor="email">Email</label>
          <div className="login-campo">
            <svg className="login-icone" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2.5" />
              <path d="m4 7 8 6 8-6" />
            </svg>
            <input
              id="email"
              type="email"
              autoComplete="username"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <label htmlFor="senha">Senha</label>
          <div className="login-senha login-campo">
            <svg className="login-icone" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
              <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
            </svg>
            <input
              id="senha"
              type={verSenha ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              onKeyUp={(e) => setMaiusculas(e.getModifierState('CapsLock'))}
              onBlur={() => setMaiusculas(false)}
            />
            <button type="button" aria-controls="senha" onClick={() => setVerSenha(!verSenha)}>
              {verSenha ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>

          <p className="login-links login-links-fim">
            <Link to="/esqueci-senha" state={{ email }}>
              Esqueci minha senha
            </Link>
          </p>

          {maiusculas && (
            <p className="login-aviso" role="status">
              A tecla Caps Lock está ligada.
            </p>
          )}

          <button className="login-entrar" type="submit" disabled={aEntrar || bloqueado}>
            {bloqueado
              ? `Tenta de novo em ${relogio(bloqueio.segundos)}`
              : aEntrar
                ? 'A entrar…'
                : 'Entrar'}
          </button>
        </form>
      </div>
    </main>
  )
}
