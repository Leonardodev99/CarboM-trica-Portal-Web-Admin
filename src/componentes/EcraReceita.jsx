import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { dispensarDenuncias, obterReceita, restaurarReceita } from '../api/moderacao.js'
import { obterUsuario as eu } from '../api/auth.js'
import { obterUsuario } from '../api/usuarios.js'
import DialogoConfirmar from './DialogoConfirmar.jsx'
import DialogoDenunciar from './DialogoDenunciar.jsx'
import DialogoOcultar from './DialogoOcultar.jsx'
import { nomeEstado } from './estados.js'
import { data, separadorDe, textoDenuncias } from './estadosReceita.js'
import '../styles/Tabela.css'
import '../styles/EcraFontes.css'
import '../styles/Ingredientes.css'
import '../styles/Moderacao.css'

const gramas = (n) => `${Number(n).toLocaleString('pt-PT')} g`

export default function EcraReceita() {
  const { id } = useParams()
  const [dados, setDados] = useState(null) // { id, r, quem }
  const [erro, setErro] = useState(null)
  const [versao, setVersao] = useState(0)
  const [aviso, setAviso] = useState('')
  const [janela, setJanela] = useState(null) // 'ocultar' | 'restaurar' | 'dispensar' | 'denunciar'

  useEffect(() => {
    let ativo = true
    obterReceita(id).then(
      async (r) => {
        const quem = r.moderacao
          ? await obterUsuario(r.moderacao.ocultada_por).then((u) => u.nome, () => 'Utilizador desconhecido')
          : null
        if (ativo) setDados({ id, r, quem })
      },
      (e) => ativo && setErro(e),
    )
    return () => {
      ativo = false
    }
  }, [id, versao])

  const recarregar = () => setVersao((v) => v + 1)
  const r = dados?.id === id ? dados.r : null

  function concluir(mensagem) {
    setJanela(null)
    setAviso(mensagem)
    recarregar()
  }

  if (erro?.status === 404) {
    return (
      <main className="pagina">
        <h1>Receita não encontrada</h1>
        <p className="pagina-nota">Pode ter sido apagada pelo autor.</p>
        <Link className="botao-principal ligacao-botao" to="/moderacao">
          Voltar à moderação
        </Link>
      </main>
    )
  }

  if (erro) {
    return (
      <main className="pagina">
        <div className="painel-erro" role="alert">
          <p>Não foi possível carregar a receita. {erro.message}.</p>
          <button
            type="button"
            onClick={() => {
              setErro(null)
              recarregar()
            }}
          >
            Tentar novamente
          </button>
        </div>
      </main>
    )
  }

  if (!r) {
    return (
      <main className="pagina">
        <p className="pagina-nota">A carregar…</p>
      </main>
    )
  }

  const abertas = r.denuncias.filter((d) => d.status === 'aberta').length
  const revisao = r.moderacao?.revisao_pedida_em
  const jaDenunciei = r.denuncias.some((d) => d.status === 'aberta' && d.denunciante?.id === eu()?.id)
  const separador = separadorDe({ ...r, denuncias_abertas: abertas })

  return (
    <main className="pagina">
      <Link className="voltar" to={separador === 'denunciadas' ? '/moderacao' : `/moderacao?estado=${separador}`}>
        Voltar à moderação
      </Link>

      <div className="pagina-topo">
        <div>
          <h1>{r.nome}</h1>
          <p className="pagina-nota">
            de {r.autor.nome} ({r.autor.email}){' '}
            {r.publica ? (
              abertas > 0 ? (
                <span className="selo-mod selo-denuncia">{textoDenuncias(abertas)}</span>
              ) : (
                <span className="selo-mod selo-publica">Pública</span>
              )
            ) : (
              <>
                <span className="selo-mod selo-oculta">Ocultada</span>
                {revisao && <span className="selo-mod selo-revisao">Revisão pedida</span>}
              </>
            )}
          </p>
        </div>
        <div className="acoes-ficha">
          {(r.publica || revisao) && (
            <button type="button" className="perigo grande" onClick={() => setJanela('ocultar')}>
              {r.publica ? 'Ocultar' : 'Ocultar outra vez'}
            </button>
          )}
          {!r.publica && (
            <button type="button" className="botao-principal" onClick={() => setJanela('restaurar')}>
              Restaurar
            </button>
          )}
          {abertas > 0 && (
            <button type="button" className="secundario-pequeno grande" onClick={() => setJanela('dispensar')}>
              Dispensar denúncias
            </button>
          )}
          {r.publica && !jaDenunciei && (
            <button type="button" className="secundario-pequeno grande" onClick={() => setJanela('denunciar')}>
              Denunciar
            </button>
          )}
        </div>
      </div>

      <p className="aviso" role="status">
        {aviso}
      </p>

      {r.moderacao && (
        <div className="caixa-mod">
          <p>
            <strong>Ocultada em {data(r.moderacao.ocultada_em)}</strong> por {dados.quem}.
          </p>
          <p>Motivo: {r.moderacao.motivo}</p>
          <p>{revisao ? `O autor pediu revisão em ${data(revisao)}.` : 'O autor ainda não pediu revisão.'}</p>
        </div>
      )}

      <div className="ficha">
        <div className="ficha-principal">
          <section className="cartao">
            <h2>Receita</h2>
            {r.imagem_url && <img className="imagem-receita" src={r.imagem_url} alt={`Foto de ${r.nome}`} />}
            <dl className="detalhe">
              <dt>Descrição</dt>
              <dd>{r.descricao || 'Sem descrição'}</dd>
              <dt>Porções</dt>
              <dd>{r.num_porcoes}</dd>
              <dt>Peso final</dt>
              <dd>{gramas(r.peso_final_g)}</dd>
              <dt>Carboidratos</dt>
              <dd>
                {gramas(r.carbo_total_g)} no total, {gramas(r.carbo_por_porcao_g)} por porção
              </dd>
              <dt>Criada em</dt>
              <dd>{data(r.criada_em)}</dd>
            </dl>
          </section>

          <section className="cartao">
            <h2>Modo de preparo</h2>
            <p className="texto-longo">{r.modo_preparo || 'Sem modo de preparo.'}</p>
          </section>

          <section className="cartao">
            <h2>Ingredientes</h2>
            <table className="tabela-itens">
              <thead>
                <tr>
                  <th scope="col">Ingrediente</th>
                  <th scope="col" className="num">Peso</th>
                  <th scope="col" className="num">Carboidratos</th>
                </tr>
              </thead>
              <tbody>
                {r.itens.map((i) => (
                  <tr key={i.id}>
                    <td>
                      <Link className="ligacao" to={`/ingredientes/${i.ingrediente.id}`}>
                        {i.ingrediente.nome_principal}
                      </Link>
                      <small>{nomeEstado(i.ingrediente.estado)}</small>
                    </td>
                    <td className="num">{gramas(i.quantidade_g)}</td>
                    <td className="num">{gramas(i.carbo_g)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="cartao">
            <h2>Denúncias ({r.denuncias.length})</h2>
            {r.denuncias.length === 0 ? (
              <p className="cartao-vazio">Esta receita nunca foi denunciada.</p>
            ) : (
              <ul className="lista-denuncias">
                {r.denuncias.map((d) => (
                  <li key={d.id}>
                    <p>{d.motivo}</p>
                    <small>
                      {d.denunciante ? d.denunciante.nome : 'Conta apagada'} · {data(d.criada_em)} ·{' '}
                      {d.status === 'aberta' ? 'Aberta' : `Resolvida (${d.resolucao === 'ocultada' ? 'receita ocultada' : 'dispensada'})`}
                    </small>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {janela === 'ocultar' && (
        <DialogoOcultar
          receita={r}
          novamente={!r.publica}
          aoFechar={() => setJanela(null)}
          aoOcultar={() => concluir('Receita ocultada.')}
        />
      )}
      {janela === 'denunciar' && (
        <DialogoDenunciar
          receita={r}
          aoFechar={() => setJanela(null)}
          aoDenunciar={() => concluir('Denúncia registada.')}
        />
      )}
      {janela === 'restaurar' && (
        <DialogoConfirmar
          titulo={`Restaurar ${r.nome}?`}
          texto="A receita volta a ser pública e o registo de moderação é apagado."
          rotulo="Restaurar receita"
          rotuloAtivo="A restaurar…"
          aoFechar={() => setJanela(null)}
          aoConfirmar={async () => {
            await restaurarReceita(id)
            concluir('Receita restaurada.')
          }}
        />
      )}
      {janela === 'dispensar' && (
        <DialogoConfirmar
          titulo="Dispensar as denúncias?"
          texto={`Fecha ${textoDenuncias(abertas)}. A receita continua pública.`}
          rotulo="Dispensar denúncias"
          rotuloAtivo="A dispensar…"
          aoFechar={() => setJanela(null)}
          aoConfirmar={async () => {
            const res = await dispensarDenuncias(id)
            concluir(`${res.denuncias_dispensadas} ${res.denuncias_dispensadas === 1 ? 'denúncia dispensada' : 'denúncias dispensadas'}.`)
          }}
        />
      )}
    </main>
  )
}
