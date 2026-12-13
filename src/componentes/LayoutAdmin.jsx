import { useState, useSyncExternalStore } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { obterUsuario, sair, seguirUsuario } from '../api/auth.js'
import { MENU } from './menu.js'
import logo from '../assets/logo.png'
import '../styles/LayoutAdmin.css'

export default function LayoutAdmin() {
  const navegar = useNavigate()
  const usuario = useSyncExternalStore(seguirUsuario, obterUsuario)
  const [aberto, setAberto] = useState(false)

  async function terminarSessao() {
    await sair()
    navegar('/login', { replace: true })
  }

  return (
    <div className="admin">
      <header className="admin-topo">
        <img src={logo} alt="" />
        <strong>CarboMétrica</strong>
        <button type="button" aria-expanded={aberto} aria-controls="menu" onClick={() => setAberto(!aberto)}>
          {aberto ? 'Fechar' : 'Menu'}
        </button>
      </header>

      <aside id="menu" className={aberto ? 'admin-lateral aberto' : 'admin-lateral'}>
        <div className="admin-marca">
          <img src={logo} alt="" />
          <div>
            <strong>CarboMétrica</strong>
            <span>Administração</span>
          </div>
        </div>

        <nav aria-label="Principal">
          {MENU.map((item) => (
            <NavLink key={item.para} to={item.para} onClick={() => setAberto(false)}>
              {item.texto}
            </NavLink>
          ))}
        </nav>

        <div className="admin-pessoa">
          <span>{usuario?.nome}</span>
          <small>{usuario?.email}</small>
          <button type="button" onClick={terminarSessao}>
            Sair
          </button>
        </div>
      </aside>

      <div className="admin-conteudo">
        <Outlet />
      </div>
    </div>
  )
}
