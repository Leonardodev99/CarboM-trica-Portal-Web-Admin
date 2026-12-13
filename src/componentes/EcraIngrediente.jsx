import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { listarCategorias } from '../api/categorias.js'
import { listarFontes } from '../api/fontes.js'
import {
  apagarIngrediente,
  aprovarIngrediente,
  enviarImagem,
  obterIngrediente,
  removerImagem,
} from '../api/ingredientes.js'
import { obterUsuario } from '../api/usuarios.js'
import Dialogo from './Dialogo.jsx'
import DialogoRejeitar from './DialogoRejeitar.jsx'
import { DialogoMedida, DialogoSinonimo } from './DialogosIngrediente.jsx'
import FormularioIngrediente from './FormularioIngrediente.jsx'
import { nomeEstado } from './estados.js'
import { nomeNivel } from './niveis.js'
import { nomeStatus } from './revisao.js'
import '../styles/Tabela.css'
import '../styles/EcraFontes.css'
import '../styles/Ingredientes.css'

const gramas = (n) => `${Number(n).toLocaleString('pt-PT')} g`
const nomeDe = (uid) =>
  uid ? obterUsuario(uid).then((u) => u.nome, () => 'Utilizador desconhecido') : Promise.resolve(null)

export default function EcraIngrediente() {
  const { id } = useParams()
  const navegar = useNavigate()
  const ficheiroRef = useRef(null)

  const [dados, setDados] = useState(null) // { id, ing, cats, fts, proposto, revisor }
  const [erro, setErro] = useState(null)
  const [versao, setVersao] = useState(0)
  const [aviso, setAviso] = useState('')
  const [erroAcao, setErroAcao] = useState(null)
  const [aTrabalhar, setATrabalhar] = useState(null)
  const [janela, setJanela] = useState(null) // 'editar' | 'rejeitar' | 'apagar' | 'sinonimo' | 'medida'
  const [erroApagar, setErroApagar] = useState(null)

  useEffect(() => {
    let ativo = true
    Promise.all([obterIngrediente(id), listarCategorias({ limit: 100 }), listarFontes({ limit: 100 })]).then(
      async ([ing, cats, fts]) => {
        const [proposto, revisor] = await Promise.all([nomeDe(ing.proposto_por), nomeDe(ing.revisado_por)])
        if (ativo) setDados({ id, ing, cats: cats.dados, fts: fts.dados, proposto, revisor })
      },
      (e) => ativo && setErro(e),
    )
    return () => {
      ativo = false
    }
  }, [id, versao])

  const recarregar = () => setVersao((v) => v + 1)
  const ing = dados?.id === id ? dados.ing : null

  async function executar(nome, tarefa, mensagem) {
    setAviso('')
    setErroAcao(null)
    setATrabalhar(nome)
    try {
      await tarefa()
      setAviso(mensagem)
      recarregar()
    } catch (e) {
      setErroAcao(e.message)
    }
    setATrabalhar(null)
  }

  function escolherImagem(evento) {
    const ficheiro = evento.target.files[0]
    evento.target.value = ''
    if (!ficheiro) return
    if (ficheiro.size > 5 * 1024 * 1024) {
      setAviso('')
      setErroAcao('Ficheiro demasiado grande. O limite é 5 MB.')
      return
    }
    executar('imagem', () => enviarImagem(id, ficheiro), 'Imagem guardada.')
  }

  function fecharComAviso(mensagem) {
    setJanela(null)
    setAviso(mensagem)
    recarregar()
  }

  async function confirmarApagar() {
    setATrabalhar('apagar')
    setErroApagar(null)
    try {
      await apagarIngrediente(id)
      navegar(`/ingredientes?status=${ing.status}`, {
        replace: true,
        state: { aviso: `${ing.nome_principal} apagado.` },
      })
    } catch (e) {
      setErroApagar(e.message)
      setATrabalhar(null)
    }
  }

  if (erro?.status === 404) {
    return (
      <main className="pagina">
        <h1>Ingrediente não encontrado</h1>
        <p className="pagina-nota">Pode ter sido apagado.</p>
        <Link className="botao-principal ligacao-botao" to="/ingredientes">
          Voltar aos ingredientes
        </Link>
      </main>
    )
  }

  if (erro) {
    return (
      <main className="pagina">
        <div className="painel-erro" role="alert">
          <p>Não foi possível carregar o ingrediente. {erro.message}.</p>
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

  if (!ing) {
    return (
      <main className="pagina">
        <p className="pagina-nota">A carregar…</p>
      </main>
    )
  }

  const categoria = dados.cats.find((c) => c.id === ing.categoria_id) ?? ing.categoria
  const ocupado = Boolean(aTrabalhar)

  return (
    <main className="pagina">
      <Link className="voltar" to={`/ingredientes?status=${ing.status === 'pendente' ? '' : ing.status}`}>
        Voltar aos ingredientes
      </Link>

      <div className="pagina-topo">
        <div>
          <h1>{ing.nome_principal}</h1>
          <p className="pagina-nota">
            {nomeEstado(ing.estado)} <span className={`selo-status status-${ing.status}`}>{nomeStatus(ing.status)}</span>
          </p>
        </div>
        <div className="acoes-ficha">
          <Link className="secundario-pequeno grande ligacao-botao-pequeno" to={`/ingredientes/calculadora?ingrediente=${id}`}>
            Calcular carboidratos
          </Link>
          {ing.status !== 'aprovado' && (
            <button
              type="button"
              className="botao-principal"
              disabled={ocupado}
              onClick={() => executar('aprovar', () => aprovarIngrediente(id), 'Ingrediente aprovado.')}
            >
              {aTrabalhar === 'aprovar' ? 'A aprovar…' : 'Aprovar'}
            </button>
          )}
          {ing.status !== 'rejeitado' && (
            <button type="button" className="perigo grande" disabled={ocupado} onClick={() => setJanela('rejeitar')}>
              Rejeitar
            </button>
          )}
          <button type="button" className="secundario-pequeno grande" disabled={ocupado} onClick={() => setJanela('editar')}>
            Editar
          </button>
          <button
            type="button"
            className="perigo grande"
            disabled={ocupado}
            onClick={() => {
              setErroApagar(null)
              setJanela('apagar')
            }}
          >
            Apagar
          </button>
        </div>
      </div>

      <p className="aviso" role="status">
        {aviso}
      </p>
      {erroAcao && (
        <p className="dialogo-erro erro-acao" role="alert">
          {erroAcao}
        </p>
      )}

      {ing.status === 'rejeitado' && ing.motivo_rejeicao && (
        <p className="caixa-motivo">
          <strong>Motivo da rejeição:</strong> {ing.motivo_rejeicao}
        </p>
      )}

      <div className="ficha">
        <div className="ficha-principal">
          <section className="cartao">
            <h2>Valores por 100 g</h2>
            <dl className="detalhe">
              <dt>Carboidratos</dt>
              <dd>{gramas(ing.carbo_100g)}</dd>
              <dt>Fibra</dt>
              <dd>{gramas(ing.fibra_100g)}</dd>
              <dt>Índice glicémico</dt>
              <dd>{ing.indice_glicemico ?? 'Sem dados'}</dd>
              <dt>Origem</dt>
              <dd>{ing.origem_angola ? 'Angolana' : 'Outra'}</dd>
              <dt>Categoria</dt>
              <dd>{categoria?.nome}</dd>
              <dt>Fonte</dt>
              <dd>{ing.fonte ? `${ing.fonte.nome} (nível de confiança ${nomeNivel(ing.fonte.nivel_confianca).toLowerCase()})` : 'Sem fonte'}</dd>
            </dl>
          </section>

          <section className="cartao">
            <h2>Revisão</h2>
            <dl className="detalhe">
              <dt>Proposto por</dt>
              <dd>{dados.proposto ?? 'Importado por CSV'}</dd>
              <dt>Revisto por</dt>
              <dd>{dados.revisor ?? 'Ainda não foi revisto'}</dd>
            </dl>
          </section>

          <section className="cartao">
            <div className="cartao-topo">
              <h2>Sinónimos</h2>
              <button type="button" className="secundario-pequeno" onClick={() => setJanela('sinonimo')}>
                Adicionar
              </button>
            </div>
            {ing.sinonimos.length === 0 ? (
              <p className="cartao-vazio">Sem sinónimos.</p>
            ) : (
              <ul className="lista-simples">
                {ing.sinonimos.map((s) => (
                  <li key={s.id}>
                    {s.nome} <small>{s.idioma}</small>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="cartao">
            <div className="cartao-topo">
              <h2>Medidas caseiras</h2>
              <button type="button" className="secundario-pequeno" onClick={() => setJanela('medida')}>
                Adicionar
              </button>
            </div>
            {ing.medidas.length === 0 ? (
              <p className="cartao-vazio">Sem medidas caseiras.</p>
            ) : (
              <ul className="lista-simples">
                {ing.medidas.map((m) => (
                  <li key={m.id}>
                    {m.descricao} <small>{gramas(m.gramas_equivalentes)}</small>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="cartao cartao-imagem">
          <h2>Imagem</h2>
          {ing.imagem_url ? (
            <img src={ing.imagem_url} alt={`Foto de ${ing.nome_principal}`} />
          ) : (
            <div className="sem-imagem">Sem imagem</div>
          )}
          <input ref={ficheiroRef} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={escolherImagem} />
          <div className="imagem-acoes">
            <button type="button" className="secundario-pequeno" disabled={ocupado} onClick={() => ficheiroRef.current.click()}>
              {aTrabalhar === 'imagem' ? 'A enviar…' : ing.imagem_url ? 'Substituir' : 'Enviar imagem'}
            </button>
            {ing.imagem_url && (
              <button
                type="button"
                className="perigo"
                disabled={ocupado}
                onClick={() => executar('imagem', () => removerImagem(id), 'Imagem removida.')}
              >
                Remover
              </button>
            )}
          </div>
          <p className="cartao-vazio">PNG, JPEG ou WEBP, até 5 MB.</p>
        </aside>
      </div>

      {janela === 'editar' && (
        <FormularioIngrediente
          ingrediente={ing}
          categorias={dados.cats}
          fontes={dados.fts}
          aoFechar={() => setJanela(null)}
          aoGuardar={() => fecharComAviso('Alterações guardadas.')}
        />
      )}
      {janela === 'rejeitar' && (
        <DialogoRejeitar ingrediente={ing} aoFechar={() => setJanela(null)} aoRejeitar={() => fecharComAviso('Ingrediente rejeitado.')} />
      )}
      {janela === 'sinonimo' && (
        <DialogoSinonimo ingredienteId={id} aoFechar={() => setJanela(null)} aoGuardar={(s) => fecharComAviso(`Sinónimo ${s.nome} adicionado.`)} />
      )}
      {janela === 'medida' && (
        <DialogoMedida ingredienteId={id} aoFechar={() => setJanela(null)} aoGuardar={(m) => fecharComAviso(`Medida ${m.descricao} adicionada.`)} />
      )}
      {janela === 'apagar' && (
        <Dialogo titulo={`Apagar ${ing.nome_principal}?`} aoFechar={() => setJanela(null)}>
          <p className="dialogo-texto">
            Apaga também os sinónimos e as medidas. Só é possível se o ingrediente não estiver em receitas. Não se pode desfazer.
          </p>
          {erroApagar && (
            <p className="dialogo-erro" role="alert">
              {erroApagar}
            </p>
          )}
          <div className="dialogo-acoes">
            <button type="button" className="secundario" onClick={() => setJanela(null)}>
              Cancelar
            </button>
            <button type="button" className="perigo-cheio" disabled={aTrabalhar === 'apagar'} onClick={confirmarApagar}>
              {aTrabalhar === 'apagar' ? 'A apagar…' : 'Apagar ingrediente'}
            </button>
          </div>
        </Dialogo>
      )}
    </main>
  )
}
