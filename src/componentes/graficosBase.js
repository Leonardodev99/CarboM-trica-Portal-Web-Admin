import { createElement, useState } from 'react'

// Cores das séries (validadas: ver README). A cor segue a entidade, nunca a posição.
export const COR = { azul: '#257de0', laranja: '#f47230', aqua: '#00b894', amarelo: '#f2a600' }

export const numero = (n) => Number(n).toLocaleString('pt-PT')

/** Dica ao passar o rato ou ao focar (o valor lidera). Os mesmos valores estão na tabela de cada gráfico. */
export function useDica() {
  const [d, setD] = useState(null)
  const alvo = (rotulo, valor) => ({
    tabIndex: 0,
    onPointerMove: (e) => setD({ x: e.clientX, y: e.clientY, rotulo, valor }),
    onFocus: (e) => {
      const r = e.currentTarget.getBoundingClientRect()
      setD({ x: r.left + r.width / 2, y: r.top, rotulo, valor })
    },
    onPointerLeave: () => setD(null),
    onBlur: () => setD(null),
  })
  const elemento =
    d &&
    createElement(
      'div',
      { className: 'dica', role: 'tooltip', style: { left: d.x, top: d.y } },
      createElement('strong', null, d.valor),
      createElement('span', null, d.rotulo),
    )
  return { alvo, elemento }
}
