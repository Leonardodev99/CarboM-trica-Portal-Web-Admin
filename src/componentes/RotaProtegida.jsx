import { Navigate, Outlet } from 'react-router-dom'
import { obterUsuario } from '../api/auth.js'

// Sem sessão em memória (ex.: página recarregada) volta ao carregamento,
// que restaura a sessão e regressa aqui.
export default function RotaProtegida() {
  return obterUsuario() ? <Outlet /> : <Navigate to="/" replace />
}
