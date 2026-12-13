import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { obterUsuario as eu } from '../api/auth.js'
import { apagarUsuario, atualizarUsuario, mudarPapel, obterUsuario } from '../api/usuarios.js'
import Dialogo from './Dialogo.jsx'
import PerfilSaude from './PerfilSaude.jsx'
import ProgressoPerfil from './ProgressoPerfil.jsx'
import { PAPEIS, nomePapel } from './papeis.js'
import '../styles/Tabela.css'
import '../styles/EcraFontes.css'
import '../styles/Ingredientes.css'
import '../styles/EcraUtilizadores.css'
import '../styles/Conta.css'
import '../styles/Utilizador.css'

const dataHora = (iso) => new Date(iso).toLocaleString('pt-PT', { dateStyle: 'long', timeStyle: 'short' })

function Erros({ erro }) {
  if (!erro) return null
  return (
    <div className="dialogo-erro" role="alert">
      <p>{erro.message}</p>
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

export default function EcraUtilizador() {
  const { id } = useParams()
  const navegar = useNavigate()
  const localizacao = useLocation()
  const pagina = localizacao.state?.pagina
  const ehEu = id === eu()?.id

  const [dados, setDados] = useState(null) // { id, u }
  const [erro, setErro] = useState(null)
  const [versao, setVersao] = useState(0)
  const [versaoPerfil, setVersaoPerfil] = useState(0)
  const [aviso, setAviso] = useState('')

  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [papel, setPapel] = useState('usuario')
  const [erroDados, setErroDados] = useState(null)
  const [erroPapel, setErroPapel] = useState(null)
  const [aTrabalhar, setATrabalhar] = useState(null) // 'dados' | 'papel' | 'apagar'
  const [apagar, setApagar] = useState(false)
  const [erroApagar, setErroApagar] = useState(null)

  useEffect(() => {
    let ativo = true
    obterUsuario(id).then(
      (u) => {
        if (!ativo) return
        setDados({ id, u })
        setNome(u.nome)
        setEmail(u.email)
        setPapel(u.papel)
      },
      (e) => ativo && setErro(e),
    )
    return () => {
      ativo = false
    }
  }, [id, versao])

  const u = dados?.id === id ? dados.u : null
  const voltarPara = `/utilizadores${pagina > 1 ? `?page=${pagina}` : ''}`

  async function guardarDados(evento) {
    evento.preventDefault()
    setAviso('')
    setErroDados(null)
    setATrabalhar('dados')
    try {
      await atualizarUsuario(id, {
        nome: nome.trim() !== u.nome ? nome.trim() : undefined,
        email: email.trim().toLowerCase() !== u.email.toLowerCase() ? email.trim() : undefined,
      })
      setAviso('Dados guardados.')
      setVersao((v) => v + 1)
    } catch (e) {
      setErroDados(e)
    }
    setATrabalhar(null)
  }

  async function guardarPapel(evento) {
    evento.preventDefault()
    setAviso('')
    setErroPapel(null)
    setATrabalhar('papel')
    try {
      const r = await mudarPapel(id, papel)
      setAviso(`O papel de ${r.nome} passou a ${nomePapel(r.papel).toLowerCase()}.`)
      setVersao((v) => v + 1)
    } catch (e) {
      setErroPapel(e)
    }
    setATrabalhar(null)
  }

  async function confirmarApagar() {
    setATrabalhar('apagar')
    setErroApagar(null)
    try {
      await apagarUsuario(id)
      navegar(voltarPara, { replace: true, state: { aviso: `A conta de ${u.nome} foi apagada.` } })
    } catch (e) {
      setErroApagar(e.message)
      setATrabalhar(null)
    }
  }

  if (erro?.status === 404) {
    return (
      <main className="pagina">
        <h1>Utilizador não encontrado</h1>
        <p className="pagina-nota">A conta pode ter sido apagada.</p>
        <Link className="botao-principal ligacao-botao" to="/utilizadores">
          Voltar aos utilizadores
        </Link>
      </main>
    )
  }

  if (erro) {
    return (
      <main className="pagina">
        <div className="painel-erro" role="alert">
          <p>Não foi possível carregar o utilizador. {erro.message}.</p>
          <button type="button" onClick={() => { setErro(null); setVersao((v) => v + 1) }}>
            Tentar novamente
          </button>
        </div>
      </main>
    )
  }

  if (!u) {
    return (
      <main className="pagina">
        <p className="pagina-nota">A carregar…</p>
      </main>
    )
  }

  const ocupado = Boolean(aTrabalhar)
  const mudouDados = nome.trim() !== u.nome || email.trim().toLowerCase() !== u.email.toLowerCase()

  return (
    <main className="pagina">
      <Link className="voltar" to={voltarPara}>
        Voltar aos utilizadores
      </Link>

      <div className="pagina-topo">
        <div>
          <h1>
            {u.nome}
            {ehEu && <span className="eu"> (tu)</span>}
          </h1>
          <p className="pagina-nota">
            {u.email} <span className={`selo-papel papel-${u.papel}`}>{nomePapel(u.papel)}</span>{' '}
            {!u.email_confirmado_em && <span className="selo-pendente">Por confirmar</span>}
          </p>
        </div>
        {!ehEu && (
          <div className="acoes-ficha">
            <button type="button" className="perigo grande" disabled={ocupado} onClick={() => { setErroApagar(null); setApagar(true) }}>
              Apagar conta
            </button>
          </div>
        )}
      </div>

      <p className="aviso" role="status">
        {aviso}
      </p>

      <div className="ficha-utilizador">
        <section className="cartao">
          <h2>Dados da conta</h2>
          <dl className="detalhe">
            <dt>Estado do email</dt>
            <dd>
              {u.email_confirmado_em
                ? `Confirmado em ${dataHora(u.email_confirmado_em)}`
                : 'Por confirmar. Ainda não consegue entrar na app.'}
            </dd>
            <dt>Conta criada</dt>
            <dd>{dataHora(u.criado_em)}</dd>
          </dl>

          {ehEu ? (
            <p className="cartao-nota">
              Esta é a tua conta. Para mudar o nome, o email ou a senha, vai a <Link to="/conta">A minha conta</Link>.
            </p>
          ) : (
            <form className="form-conta" onSubmit={guardarDados}>
              <p className="cartao-nota">
                Se mudares o email, ele muda logo e fica confirmado. Confirma que o endereço é mesmo desta pessoa.
              </p>
              <Erros erro={erroDados} />
              <div className="campo">
                <label htmlFor="util-nome">Nome</label>
                <input id="util-nome" required minLength="2" maxLength="150" value={nome} onChange={(e) => setNome(e.target.value)} />
              </div>
              <div className="campo">
                <label htmlFor="util-email">Email</label>
                <input id="util-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="botoes">
                <button type="submit" className="botao-principal" disabled={ocupado || !mudouDados}>
                  {aTrabalhar === 'dados' ? 'A guardar…' : 'Guardar dados'}
                </button>
              </div>
            </form>
          )}
        </section>

        <section className="cartao">
          <h2>Papel</h2>
          <form className="form-conta" onSubmit={guardarPapel}>
            <Erros erro={erroPapel} />
            <div className="campo">
              <label htmlFor="util-papel">Papel</label>
              <select id="util-papel" value={papel} disabled={ehEu} onChange={(e) => setPapel(e.target.value)}>
                {PAPEIS.map((p) => (
                  <option key={p.valor} value={p.valor}>
                    {p.texto}
                  </option>
                ))}
              </select>
              {ehEu && <span className="campo-nota">Não podes alterar o teu próprio papel.</span>}
            </div>
            {!ehEu && (
              <div className="botoes">
                <button type="submit" className="botao-principal" disabled={ocupado || papel === u.papel}>
                  {aTrabalhar === 'papel' ? 'A guardar…' : 'Guardar papel'}
                </button>
              </div>
            )}
          </form>
        </section>

        <PerfilSaude id={id} nome={u.nome} aoGuardar={() => setVersaoPerfil((v) => v + 1)} />
        <ProgressoPerfil id={id} versao={versaoPerfil} />
      </div>

      {apagar && (
        <Dialogo titulo={`Apagar ${u.nome}?`} aoFechar={() => setApagar(false)}>
          <p className="dialogo-texto">
            Isto apaga a conta e todos os dados desta pessoa: receitas, consumos e sessões. Não se pode desfazer.
          </p>
          {erroApagar && (
            <p className="dialogo-erro" role="alert">
              {erroApagar}
            </p>
          )}
          <div className="dialogo-acoes">
            <button type="button" className="secundario" onClick={() => setApagar(false)}>
              Cancelar
            </button>
            <button type="button" className="perigo-cheio" disabled={aTrabalhar === 'apagar'} onClick={confirmarApagar}>
              {aTrabalhar === 'apagar' ? 'A apagar…' : 'Apagar utilizador'}
            </button>
          </div>
        </Dialogo>
      )}
    </main>
  )
}
