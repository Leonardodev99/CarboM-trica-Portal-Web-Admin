import { useLocation } from 'react-router-dom'
import { MENU } from './menu.js'

export default function EcraEmConstrucao() {
  const { pathname } = useLocation()
  const titulo = MENU.find((m) => m.para === pathname)?.texto ?? 'Página'

  return (
    <main className="pagina">
      <h1>{titulo}</h1>
      <p className="pagina-nota">Este ecrã ainda não foi construído.</p>
    </main>
  )
}
