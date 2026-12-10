import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { obterUsuario } from '../api/auth.js'

// Sem sessão em memória (ex.: página recarregada) vai ao carregamento, que restaura
// a sessão e devolve a pessoa ao endereço onde estava.
export default function RotaProtegida() {
  const local = useLocation()
  if (obterUsuario()) return <Outlet />
  return <Navigate to="/" replace state={{ de: local.pathname + local.search }} />
}
