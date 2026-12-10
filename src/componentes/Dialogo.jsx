import { useEffect, useId, useRef } from 'react'
import '../styles/Dialogo.css'

/** Janela modal nativa: o foco fica dentro dela e Esc fecha. */
export default function Dialogo({ titulo, aoFechar, children }) {
  const ref = useRef(null)
  const idTitulo = useId()

  useEffect(() => {
    if (!ref.current.open) ref.current.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      className="dialogo"
      aria-labelledby={idTitulo}
      onClose={aoFechar}
      onClick={(e) => e.target === ref.current && aoFechar()}
    >
      <h2 id={idTitulo}>{titulo}</h2>
      {children}
    </dialog>
  )
}
