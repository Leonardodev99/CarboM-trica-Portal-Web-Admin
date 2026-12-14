import Balanca from './Balanca.jsx'
import '../styles/EcraLogin.css'

/** Painel da marca + cartão à direita: partilhado pelas telas de acesso (recuperar a senha). */
export default function LayoutAcesso({ children }) {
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
      <div className="login-painel">{children}</div>
    </main>
  )
}
