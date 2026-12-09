import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { entrar } from '../api/auth.js'
import Balanca from '../componentes/Balanca.jsx'
import '../styles/EcraLogin.css'

const relogio = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export default function EcraLogin() {
  const navegar = useNavigate()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [aEntrar, setAEntrar] = useState(false)
  const [erro, setErro] = useState(null)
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
      </div>

      <div className="login-painel">
        <form onSubmit={submeter}>
          <h1>Iniciar sessão</h1>
          <p className="login-nota">Acesso reservado a administradores.</p>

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
          <input
            id="email"
            type="email"
            autoComplete="username"
            required
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <label htmlFor="senha">Senha</label>
          <div className="login-senha">
            <input
              id="senha"
              type={verSenha ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
            <button type="button" aria-controls="senha" onClick={() => setVerSenha(!verSenha)}>
              {verSenha ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>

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
