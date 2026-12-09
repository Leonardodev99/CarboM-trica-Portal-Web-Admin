import logo from '../assets/logo.png'
import '../styles/Balanca.css'

const TRACOS = 60

/** Mostrador inspirado numa balança de cozinha: os traços enchem com o progresso. */
export default function Balanca({ progresso = 100, ...resto }) {
  const cheios = Math.round((progresso / 100) * TRACOS)

  return (
    <div className="balanca" {...resto}>
      <svg className="mostrador" viewBox="0 0 300 300" aria-hidden="true">
        <circle className="mostrador-face" cx="150" cy="150" r="148" />
        {Array.from({ length: TRACOS }, (_, i) => (
          <line
            key={i}
            className={i < cheios ? 'traco cheio' : 'traco'}
            x1="150"
            y1="12"
            x2="150"
            y2={i % 5 === 0 ? 32 : 24}
            transform={`rotate(${(360 / TRACOS) * i} 150 150)`}
          />
        ))}
      </svg>
      <img className="balanca-logo" src={logo} alt="" />
    </div>
  )
}
