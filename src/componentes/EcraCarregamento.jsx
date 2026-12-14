import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { restaurarSessao } from '../api/auth.js'
import Balanca from './Balanca.jsx'
import '../styles/EcraCarregamento.css'

const DURACAO_MINIMA = 1800 // ms, para o ecrã não piscar

export default function EcraCarregamento() {
  const navegar = useNavigate()
  const de = useLocation().state?.de ?? '/painel'
  const [tentativa, setTentativa] = useState(0)
  const [progresso, setProgresso] = useState(0)
  const [resultado, setResultado] = useState(null) // { usuario } quando a API responde
  const [erro, setErro] = useState(null)

  useEffect(() => {
    let ativo = true
    const minimo = new Promise((resolve) => setTimeout(resolve, DURACAO_MINIMA))
    Promise.all([restaurarSessao(), minimo]).then(
      ([usuario]) => ativo && setResultado({ usuario }),
      (e) => ativo && setErro(e.message),
    )
    return () => {
      ativo = false
    }
  }, [tentativa])

  // Avança até 90% enquanto espera; só chega a 100% com a resposta
  useEffect(() => {
    if (erro) return
    const inicio = performance.now()
    const base = progresso
    let quadro
    const passo = (agora) => {
      const fracao = Math.min((agora - inicio) / (resultado ? 400 : DURACAO_MINIMA), 1)
      const alvo = resultado ? 100 : 90
      setProgresso(base + (alvo - base) * fracao)
      if (fracao < 1) quadro = requestAnimationFrame(passo)
    }
    quadro = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro)
    // `progresso` fica de fora de propósito: é só o ponto de partida
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultado, erro, tentativa])

  useEffect(() => {
    if (progresso < 100 || !resultado) return
    const { usuario } = resultado
    const espera = setTimeout(
      () => navegar(usuario ? de : '/login', { replace: true }),
      350,
    )
    return () => clearTimeout(espera)
  }, [progresso, resultado, navegar, de])

  function tentarDeNovo() {
    setErro(null)
    setResultado(null)
    setProgresso(0)
    setTentativa((n) => n + 1)
  }

  let estado = 'A verificar a sessão…'
  if (resultado) estado = resultado.usuario ? 'A abrir o painel…' : 'A abrir o início de sessão…'

  const passos = [
    { texto: 'Verificar a sessão', feito: progresso >= 40 },
    { texto: 'Carregar os teus dados', feito: progresso >= 80 },
    { texto: resultado && !resultado.usuario ? 'Abrir o início de sessão' : 'Abrir o painel', feito: progresso >= 100 },
  ]
  const ativo = passos.findIndex((p) => !p.feito)

  return (
    <main className="carregamento">
      <Balanca
        progresso={progresso}
        role="progressbar"
        aria-label="A carregar o portal"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow={Math.round(progresso)}
      />

      <h1>CarboMétrica</h1>
      <p className="subtitulo">Portal de administração</p>

      <div className="estado">
        {erro ? (
          <div role="alert" className="estado-erro">
            <p>Não foi possível abrir o portal. {erro}.</p>
            <button type="button" onClick={tentarDeNovo}>
              Tentar novamente
            </button>
          </div>
        ) : (
          <>
            <p role="status" className="so-leitor">
              {estado}
            </p>
            <div className="carregamento-barra" aria-hidden="true">
              <span style={{ width: `${progresso}%` }} />
            </div>
            <p className="carregamento-percentagem" aria-hidden="true">
              {Math.round(progresso)} %
            </p>
            <ol className="passos" aria-hidden="true">
              {passos.map((p, k) => (
                <li key={p.texto} className={p.feito ? 'feito' : k === ativo ? 'ativo' : ''}>
                  <span className="passo-marca">{p.feito ? '✓' : ''}</span>
                  {p.texto}
                </li>
              ))}
            </ol>
          </>
        )}
      </div>

      <p className="carregamento-rodape">Clafaleo Tech · UNITEL GO Challenge</p>
    </main>
  )
}
