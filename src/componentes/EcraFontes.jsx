import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { apagarFonte, listarFontes } from '../api/fontes.js'
import Dialogo from './Dialogo.jsx'
import FormularioFonte from './FormularioFonte.jsx'
import { NIVEIS, nomeNivel } from './niveis.js'
import '../styles/Tabela.css'
import '../styles/EcraFontes.css'

export default function EcraFontes() {
  const [params, setParams] = useSearchParams()
  const page = Math.max(parseInt(params.get('page')) || 1, 1)
  const nivel = NIVEIS.some((n) => n.valor === params.get('nivel')) ? params.get('nivel') : ''

  const [lista, setLista] = useState(null)
  const [erro, setErro] = useState(null)
  const [versao, setVersao] = useState(0)
  const [aviso, setAviso] = useState('')
  const [formulario, setFormulario] = useState(null) // { fonte } (fonte nula = criar)
  const [apagar, setApagar] = useState(null)
  const [erroApagar, setErroApagar] = useState(null)
  const [aApagar, setAApagar] = useState(false)

  useEffect(() => {
    let ativo = true
    listarFontes({ page, nivel_confianca: nivel || undefined }).then(
      (r) => {
        if (!ativo) return
        if (r.dados.length === 0 && page > 1 && r.paginas > 0) {
          setParams(nivel ? { nivel, page: r.paginas } : { page: r.paginas }, { replace: true })
          return
        }
        setLista({ ...r, nivel })
      },
      (e) => ativo && setErro(e.message),
    )
    return () => {
      ativo = false
    }
  }, [page, nivel, versao, setParams])

  const recarregar = () => setVersao((v) => v + 1)
  const aCarregar = !erro && (!lista || lista.pagina !== page || lista.nivel !== nivel)

  function tentarDeNovo() {
    setErro(null)
    recarregar()
  }

  function mudarFiltro(valor) {
    setAviso('')
    setParams(valor ? { nivel: valor } : {})
  }

  function irParaPagina(n) {
    setAviso('')
    const p = {}
    if (nivel) p.nivel = nivel
    if (n > 1) p.page = n
    setParams(p)
  }

  function guardada(fonte, nova) {
    setFormulario(null)
    setAviso(`Fonte ${fonte.nome} ${nova ? 'criada' : 'atualizada'}.`)
    recarregar()
  }

  function pedirApagar(fonte) {
    setErroApagar(null)
    setApagar(fonte)
  }

  async function confirmarApagar() {
    setAApagar(true)
    setErroApagar(null)
    try {
      await apagarFonte(apagar.id)
      setAviso(`Fonte ${apagar.nome} apagada.`)
      setApagar(null)
      recarregar()
    } catch (e) {
      setErroApagar(e.message)
    }
    setAApagar(false)
  }

  const vazia = lista && lista.dados.length === 0

  return (
    <main className="pagina">
      <div className="pagina-topo">
        <div>
          <h1>Fontes de dados</h1>
          <p className="pagina-nota">
            {lista
              ? `${lista.total} ${lista.total === 1 ? 'fonte' : 'fontes'}${nivel ? ` com nível de confiança ${nomeNivel(nivel).toLowerCase()}` : ''}.`
              : erro
                ? ''
                : 'A carregar…'}
          </p>
        </div>
        <button type="button" className="botao-principal" onClick={() => setFormulario({ fonte: null })}>
          Nova fonte
        </button>
      </div>

      <div className="barra-filtro">
        <label htmlFor="filtro-nivel">Nível de confiança</label>
        <select id="filtro-nivel" value={nivel} onChange={(e) => mudarFiltro(e.target.value)}>
          <option value="">Todos</option>
          {NIVEIS.map((n) => (
            <option key={n.valor} value={n.valor}>
              {n.texto}
            </option>
          ))}
        </select>
      </div>

      <p className="aviso" role="status">
        {aviso}
      </p>

      {erro ? (
        <div className="painel-erro" role="alert">
          <p>Não foi possível carregar as fontes de dados. {erro}.</p>
          <button type="button" onClick={tentarDeNovo}>
            Tentar novamente
          </button>
        </div>
      ) : vazia ? (
        <div className="vazio">
          <p>
            {nivel
              ? `Nenhuma fonte tem nível de confiança ${nomeNivel(nivel).toLowerCase()}.`
              : 'Ainda não há fontes de dados. Cria a primeira para poderes importar ingredientes.'}
          </p>
          {!nivel && (
            <button type="button" className="botao-principal" onClick={() => setFormulario({ fonte: null })}>
              Nova fonte
            </button>
          )}
        </div>
      ) : (
        lista && (
          <>
            <div className="tabela-caixa" aria-busy={aCarregar}>
              <table className={aCarregar ? 'tabela a-carregar' : 'tabela'}>
                <caption className="so-leitor">Fontes de dados, por ordem alfabética</caption>
                <thead>
                  <tr>
                    <th scope="col">Fonte</th>
                    <th scope="col">Confiança</th>
                    <th scope="col" className="col-criado">
                      Ano
                    </th>
                    <th scope="col">
                      <span className="so-leitor">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lista.dados.map((f) => (
                    <tr key={f.id}>
                      <td>
                        <strong>{f.nome}</strong>
                        {f.referencia && <small>{f.referencia}</small>}
                      </td>
                      <td>
                        <span className={`selo-nivel nivel-${f.nivel_confianca}`}>{nomeNivel(f.nivel_confianca)}</span>
                      </td>
                      <td className="col-criado">{f.ano ?? '–'}</td>
                      <td className="acoes">
                        <button type="button" className="secundario-pequeno" onClick={() => setFormulario({ fonte: f })}>
                          Editar
                        </button>
                        <button type="button" className="perigo" onClick={() => pedirApagar(f)}>
                          Apagar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {lista.paginas > 1 && (
              <nav className="paginacao" aria-label="Páginas">
                <button type="button" disabled={page <= 1} onClick={() => irParaPagina(page - 1)}>
                  Anterior
                </button>
                <span>
                  Página {lista.pagina} de {lista.paginas}
                </span>
                <button type="button" disabled={page >= lista.paginas} onClick={() => irParaPagina(page + 1)}>
                  Seguinte
                </button>
              </nav>
            )}
          </>
        )
      )}

      {formulario && (
        <FormularioFonte fonte={formulario.fonte} aoFechar={() => setFormulario(null)} aoGuardar={guardada} />
      )}

      {apagar && (
        <Dialogo titulo={`Apagar ${apagar.nome}?`} aoFechar={() => setApagar(null)}>
          <p className="dialogo-texto">
            Só é possível apagar uma fonte que não tenha ingredientes associados. Não se pode desfazer.
          </p>
          {erroApagar && (
            <p className="dialogo-erro" role="alert">
              {erroApagar}
            </p>
          )}
          <div className="dialogo-acoes">
            <button type="button" className="secundario" onClick={() => setApagar(null)}>
              Cancelar
            </button>
            <button type="button" className="perigo-cheio" disabled={aApagar} onClick={confirmarApagar}>
              {aApagar ? 'A apagar…' : 'Apagar fonte'}
            </button>
          </div>
        </Dialogo>
      )}
    </main>
  )
}
