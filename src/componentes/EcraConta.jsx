import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { obterUsuario, seguirUsuario } from '../api/auth.js'
import {
  atualizarConta,
  confirmarEmail,
  enviarFoto,
  listarSessoes,
  mudarSenha,
  removerFoto,
  terminarOutrasSessoes,
  terminarSessao,
} from '../api/conta.js'
import DialogoConfirmar from './DialogoConfirmar.jsx'
import { dataHora, descreverDispositivo, haQuanto } from './dispositivos.js'
import { data } from './estadosReceita.js'
import { nomePapel } from './papeis.js'
import '../styles/Tabela.css'
import '../styles/EcraFontes.css'
import '../styles/Ingredientes.css'
import '../styles/Moderacao.css'
import '../styles/EcraUtilizadores.css'
import '../styles/Conta.css'

const iniciais = (nome = '') =>
  nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('')

function forcaDaSenha(s) {
  if (!s) return { n: 0, texto: '' }
  if (s.length < 8) return { n: 1, texto: 'Curta demais' }
  const pontos = 1 + (s.length >= 12) + (/[a-z]/.test(s) && /[A-Z]/.test(s)) + (/\d/.test(s) && /[^A-Za-z0-9]/.test(s))
  return { n: pontos, texto: ['', 'Fraca', 'Razoável', 'Boa', 'Forte'][pontos] }
}

function IconeDispositivo({ ua }) {
  const telemovel = /iPhone|Android|CarboMetrica/i.test(ua) && !/Windows|Macintosh|Linux x86/i.test(ua)
  return (
    <span className="sessao-icone" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {telemovel ? (
          <>
            <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
            <path d="M11 18.5h2" />
          </>
        ) : (
          <>
            <rect x="3" y="4.5" width="18" height="12" rx="2" />
            <path d="M2 20h20M9 16.5v3.5M15 16.5v3.5" />
          </>
        )}
      </svg>
    </span>
  )
}

function MensagemErro({ erro }) {
  if (!erro) return null
  return (
    <div className="dialogo-erro" role="alert">
      <p>{erro.message ?? erro}</p>
      {erro.detalhes && (
        <ul>
          {erro.detalhes.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function EcraConta() {
  const usuario = useSyncExternalStore(seguirUsuario, obterUsuario)
  const ficheiroRef = useRef(null)

  const [aviso, setAviso] = useState('')
  const [erroFoto, setErroFoto] = useState(null)
  const [aTrabalhar, setATrabalhar] = useState(null) // 'foto' | 'dados' | 'codigo' | 'senha'

  // Dados
  const [nome, setNome] = useState(usuario.nome)
  const [email, setEmail] = useState(usuario.email)
  const [erroDados, setErroDados] = useState(null)
  const [pendente, setPendente] = useState(null) // email novo à espera de código
  const [codigoAberto, setCodigoAberto] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [erroCodigo, setErroCodigo] = useState(null)

  // Senha
  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [repetir, setRepetir] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [erroSenha, setErroSenha] = useState(null)

  // Dispositivos
  const [sessoes, setSessoes] = useState(null)
  const [erroSessoes, setErroSessoes] = useState(null)
  const [versao, setVersao] = useState(0)
  const [janela, setJanela] = useState(null) // { tipo: 'uma', sessao } | { tipo: 'todas' }

  useEffect(() => {
    let ativo = true
    listarSessoes().then(
      (r) => ativo && setSessoes(r),
      (e) => ativo && setErroSessoes(e.message),
    )
    return () => {
      ativo = false
    }
  }, [versao])

  const mudouNome = nome.trim() !== usuario.nome
  const mudouEmail = email.trim().toLowerCase() !== usuario.email.toLowerCase()

  async function guardarDados(evento) {
    evento.preventDefault()
    setAviso('')
    setErroDados(null)
    setATrabalhar('dados')
    try {
      const res = await atualizarConta({
        nome: mudouNome ? nome.trim() : undefined,
        email: mudouEmail ? email.trim() : undefined,
      })
      setNome(res.nome)
      if (res.email_pendente) {
        setPendente(res.email_pendente)
        setCodigoAberto(true)
        setEmail(res.email)
        setAviso(mudouNome ? 'Nome guardado. Falta confirmar o email novo.' : '')
      } else {
        setAviso('Alterações guardadas.')
      }
    } catch (e) {
      setErroDados(e)
    }
    setATrabalhar(null)
  }

  async function confirmar(evento) {
    evento.preventDefault()
    setAviso('')
    setErroCodigo(null)
    setATrabalhar('codigo')
    try {
      const u = await confirmarEmail(codigo)
      setEmail(u.email)
      setPendente(null)
      setCodigoAberto(false)
      setCodigo('')
      setAviso(`Email alterado para ${u.email}.`)
    } catch (e) {
      setErroCodigo(e)
    }
    setATrabalhar(null)
  }

  async function guardarSenha(evento) {
    evento.preventDefault()
    setAviso('')
    setErroSenha(null)
    if (novaSenha !== repetir) {
      setErroSenha({ message: 'As senhas novas não são iguais.' })
      return
    }
    setATrabalhar('senha')
    try {
      await mudarSenha(senhaAtual, novaSenha)
      setSenhaAtual('')
      setNovaSenha('')
      setRepetir('')
      setAviso('Senha alterada. Os outros dispositivos foram desconectados.')
      setVersao((v) => v + 1)
    } catch (e) {
      setErroSenha(e)
    }
    setATrabalhar(null)
  }

  function escolherFoto(evento) {
    const ficheiro = evento.target.files[0]
    evento.target.value = ''
    if (!ficheiro) return
    if (ficheiro.size > 5 * 1024 * 1024) {
      setAviso('')
      setErroFoto({ message: 'Ficheiro demasiado grande. O limite é 5 MB.' })
      return
    }
    mudarFoto(() => enviarFoto(ficheiro), 'Foto guardada.')
  }

  async function mudarFoto(tarefa, mensagem) {
    setAviso('')
    setErroFoto(null)
    setATrabalhar('foto')
    try {
      await tarefa()
      setAviso(mensagem)
    } catch (e) {
      setErroFoto(e)
    }
    setATrabalhar(null)
  }

  const ocupado = Boolean(aTrabalhar)
  const outras = sessoes?.filter((s) => !s.atual) ?? []

  const forca = forcaDaSenha(novaSenha)

  return (
    <main className="pagina pagina-painel">
      <h1>A minha conta</h1>
      <p className="pagina-nota">Os teus dados, a senha e os dispositivos onde tens a conta aberta.</p>
      <p className="aviso" role="status">
        {aviso}
      </p>

      <section className="conta-hero" aria-label="Resumo da conta">
        <div className="hero-foto">
          {usuario.foto_url ? (
            <img src={usuario.foto_url} alt={`Foto de ${usuario.nome}`} />
          ) : (
            <div className="avatar" aria-hidden="true">
              {iniciais(usuario.nome)}
            </div>
          )}
          <input ref={ficheiroRef} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={escolherFoto} />
        </div>
        <div className="hero-info">
          <h2>{usuario.nome}</h2>
          <p className="hero-email">{usuario.email}</p>
          <div className="hero-selos">
            <span className={`selo-papel papel-${usuario.papel}`}>{nomePapel(usuario.papel)}</span>
            {usuario.email_confirmado_em ? <span className="estado-conta ok">Email confirmado</span> : <span className="estado-conta pendente">Email por confirmar</span>}
          </div>
          <div className="imagem-acoes">
            <button type="button" className="secundario-pequeno" disabled={ocupado} onClick={() => ficheiroRef.current.click()}>
              {aTrabalhar === 'foto' ? 'A enviar…' : usuario.foto_url ? 'Substituir foto' : 'Enviar foto'}
            </button>
            {usuario.foto_url && (
              <button type="button" className="perigo" disabled={ocupado} onClick={() => mudarFoto(removerFoto, 'Foto removida.')}>
                Remover
              </button>
            )}
            <span className="hero-dica">PNG, JPEG ou WEBP, até 5 MB.</span>
          </div>
          <MensagemErro erro={erroFoto} />
        </div>
        <dl className="hero-numeros">
          <div>
            <dt>Dispositivos</dt>
            <dd>{sessoes ? sessoes.length : '–'}</dd>
          </div>
          <div>
            <dt>Conta criada</dt>
            <dd>{usuario.criado_em ? data(usuario.criado_em) : '–'}</dd>
          </div>
        </dl>
      </section>

      <div className="conta-grelha">
        <div className="conta-col">
          <section className="cartao">
            <h2>Dados pessoais</h2>
            <p className="cartao-nota">O nome aparece no menu e nas decisões de moderação.</p>
          <form className="form-conta" onSubmit={guardarDados}>
            <MensagemErro erro={erroDados} />
            <div className="campo">
              <label htmlFor="conta-nome">Nome</label>
              <input id="conta-nome" required minLength="2" maxLength="150" value={nome} onChange={(e) => setNome(e.target.value)} />
            </div>
            <div className="campo">
              <label htmlFor="conta-email">Email</label>
              <input id="conta-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <span className="campo-nota">Se o mudares, enviamos um código para o endereço novo. O email só muda depois de o confirmares.</span>
            </div>
            <div className="botoes">
              <button type="submit" className="botao-principal" disabled={ocupado || (!mudouNome && !mudouEmail)}>
                {aTrabalhar === 'dados' ? 'A guardar…' : 'Guardar alterações'}
              </button>
              {!codigoAberto && (
                <button type="button" className="secundario-pequeno" onClick={() => setCodigoAberto(true)}>
                  Já tenho um código
                </button>
              )}
            </div>
          </form>

          {codigoAberto && (
            <form className="caixa-codigo form-conta" onSubmit={confirmar}>
              <p>
                {pendente ? (
                  <>
                    Enviámos um código de 6 dígitos para <strong>{pendente}</strong>. Até o confirmares, continuas a entrar com{' '}
                    <strong>{usuario.email}</strong>.
                  </>
                ) : (
                  'Escreve o código de 6 dígitos que recebeste no email novo.'
                )}
              </p>
              <MensagemErro erro={erroCodigo} />
              <div className="linha">
                <div className="campo">
                  <label htmlFor="conta-codigo">Código</label>
                  <input id="conta-codigo" required inputMode="numeric" autoComplete="one-time-code" maxLength="6" pattern="[0-9]{6}" value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} />
                </div>
                <button type="submit" className="botao-principal" disabled={ocupado || codigo.length !== 6}>
                  {aTrabalhar === 'codigo' ? 'A confirmar…' : 'Confirmar email'}
                </button>
                <button type="button" className="secundario-pequeno" onClick={() => { setCodigoAberto(false); setErroCodigo(null); setCodigo('') }}>
                  Fechar
                </button>
              </div>
            </form>
          )}
          </section>

          <section className="cartao">
            <h2>Senha</h2>
            <p className="cartao-nota">Ao mudar a senha, todos os outros dispositivos terminam a sessão. Este continua aberto.</p>
          <form className="form-conta" onSubmit={guardarSenha}>
            <MensagemErro erro={erroSenha} />
            <div className="campo">
              <label htmlFor="senha-atual">Senha atual</label>
              <input id="senha-atual" type={verSenha ? 'text' : 'password'} required autoComplete="current-password" value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)} />
            </div>
            <div className="campo">
              <label htmlFor="senha-nova">Senha nova</label>
              <input id="senha-nova" type={verSenha ? 'text' : 'password'} required minLength="8" maxLength="72" autoComplete="new-password" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} />
              {novaSenha ? (
                <div className="forca" aria-live="polite">
                  <span className="forca-barras" aria-hidden="true">
                    {[1, 2, 3, 4].map((k) => (
                      <span key={k} className={k <= forca.n ? `ligada f${forca.n}` : ''} />
                    ))}
                  </span>
                  <span>{forca.texto}</span>
                </div>
              ) : (
                <span className="campo-nota">Entre 8 e 72 caracteres.</span>
              )}
            </div>
            <div className="campo">
              <label htmlFor="senha-repetir">Repetir a senha nova</label>
              <input id="senha-repetir" type={verSenha ? 'text' : 'password'} required autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} />
            </div>
            <label className="ver-senha">
              <input type="checkbox" checked={verSenha} onChange={(e) => setVerSenha(e.target.checked)} /> Mostrar as senhas
            </label>
            <div className="botoes">
              <button type="submit" className="botao-principal" disabled={ocupado || !senhaAtual || !novaSenha || !repetir}>
                {aTrabalhar === 'senha' ? 'A mudar…' : 'Mudar senha'}
              </button>
            </div>
          </form>
          </section>
        </div>

        <div className="conta-col">
          <section className="cartao">
          <div className="cartao-topo">
            <h2>Dispositivos</h2>
            <button type="button" className="secundario-pequeno" disabled={outras.length === 0} onClick={() => setJanela({ tipo: 'todas' })}>
              Terminar as outras
            </button>
          </div>
          <p className="cartao-nota">Sítios onde a tua conta está aberta. Termina os que não reconheces.</p>

          {erroSessoes ? (
            <div className="painel-erro" role="alert">
              <p>Não foi possível carregar os dispositivos. {erroSessoes}.</p>
              <button type="button" onClick={() => { setErroSessoes(null); setVersao((v) => v + 1) }}>
                Tentar novamente
              </button>
            </div>
          ) : !sessoes ? (
            <p className="cartao-vazio">A carregar…</p>
          ) : (
            <ul className="sessoes">
              {sessoes.map((s) => (
                <li key={s.id} className={s.atual ? 'sessao-atual' : undefined}>
                  <IconeDispositivo ua={s.user_agent} />
                  <div className="sessao-info">
                    <p className="sessao-nome">
                      {descreverDispositivo(s.user_agent)}
                      {s.atual && <span className="selo-mod selo-publica">Este dispositivo</span>}
                    </p>
                    <small>Última atividade {haQuanto(s.ultima_renovacao_em)}</small>
                    <small>Entrou em {dataHora(s.entrou_em)}</small>
                  </div>
                  {!s.atual && (
                    <button type="button" className="secundario-pequeno" onClick={() => setJanela({ tipo: 'uma', sessao: s })}>
                      Terminar
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          </section>
        </div>
      </div>

      {janela?.tipo === 'uma' && (
        <DialogoConfirmar
          titulo="Terminar este dispositivo?"
          texto={`${descreverDispositivo(janela.sessao.user_agent)} deixa de poder renovar a sessão. Pode continuar a funcionar por alguns minutos.`}
          rotulo="Terminar sessão"
          rotuloAtivo="A terminar…"
          aoFechar={() => setJanela(null)}
          aoConfirmar={async () => {
            await terminarSessao(janela.sessao.id)
            setJanela(null)
            setAviso('Sessão terminada.')
            setVersao((v) => v + 1)
          }}
        />
      )}
      {janela?.tipo === 'todas' && (
        <DialogoConfirmar
          titulo="Terminar as outras sessões?"
          texto="Todos os dispositivos, menos este, deixam de poder renovar a sessão."
          rotulo="Terminar as outras"
          rotuloAtivo="A terminar…"
          aoFechar={() => setJanela(null)}
          aoConfirmar={async () => {
            const { terminadas } = await terminarOutrasSessoes()
            setJanela(null)
            setAviso(`${terminadas} ${terminadas === 1 ? 'sessão terminada' : 'sessões terminadas'}.`)
            setVersao((v) => v + 1)
          }}
        />
      )}
    </main>
  )
}
