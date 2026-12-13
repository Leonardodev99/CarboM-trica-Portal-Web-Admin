import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listarFontes } from '../api/fontes.js'
import { importarCsv } from '../api/importacao.js'
import RelatorioImportacao from './RelatorioImportacao.jsx'
import '../styles/Tabela.css'
import '../styles/EcraImportar.css'

const LIMITE_BYTES = 2 * 1024 * 1024

const MODELO =
  '﻿nome_principal,estado,carbo_100g,fibra_100g,indice_glicemico,origem_angola,categoria,sinonimos\n' +
  'Mandioca,cozido,30,1.8,,sim,Raízes,macaxeira:pt|aipim:pt\n'

function descarregarModelo() {
  const url = URL.createObjectURL(new Blob([MODELO], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'modelo-importacao.csv'
  a.click()
  URL.revokeObjectURL(url)
}

export default function EcraImportar() {
  const [fontes, setFontes] = useState(null)
  const [erroFontes, setErroFontes] = useState(null)
  const [versao, setVersao] = useState(0)

  const [fonteId, setFonteId] = useState(() => new URLSearchParams(window.location.search).get('fonte') ?? '')
  const [ficheiro, setFicheiro] = useState(null)
  const [chaveInput, setChaveInput] = useState(0) // muda para limpar o seletor de ficheiro
  const [relatorio, setRelatorio] = useState(null) // { dados, nada }
  const [erro, setErro] = useState(null)
  const [aTrabalhar, setATrabalhar] = useState(null) // 'simular' | 'importar'

  useEffect(() => {
    let ativo = true
    listarFontes({ limit: 100 }).then(
      (r) => ativo && setFontes(r.dados),
      (e) => ativo && setErroFontes(e.message),
    )
    return () => {
      ativo = false
    }
  }, [versao])

  const fonte = fontes?.find((f) => f.id === fonteId)
  const concluida = relatorio && !relatorio.dados.simulacao

  // Mudar a fonte ou o ficheiro invalida a simulação anterior
  function mudarFonte(id) {
    setFonteId(id)
    setRelatorio(null)
    setErro(null)
  }

  function mudarFicheiro(f) {
    setFicheiro(f ?? null)
    setRelatorio(null)
    setErro(null)
  }

  async function executar(simular) {
    setErro(null)
    if (ficheiro.size > LIMITE_BYTES) {
      setErro({ message: 'Ficheiro demasiado grande. O limite é 2 MB.' })
      return
    }
    setATrabalhar(simular ? 'simular' : 'importar')
    try {
      const dados = await importarCsv(fonteId, ficheiro, { simular })
      setRelatorio({ dados, nada: false })
    } catch (e) {
      // 422: nada seria criado e só há erros; o corpo é o relatório
      if (e.status === 422) setRelatorio({ dados: e.corpo, nada: true })
      else {
        setRelatorio(null)
        setErro(e)
      }
    }
    setATrabalhar(null)
  }

  function submeter(evento) {
    evento.preventDefault()
    executar(true)
  }

  function recomecar() {
    setFicheiro(null)
    setRelatorio(null)
    setErro(null)
    setChaveInput((n) => n + 1)
  }

  return (
    <main className="pagina">
      <h1>Importar CSV</h1>
      <p className="pagina-nota">
        Carrega uma tabela de alimentos para uma fonte de dados. Os ingredientes importados ficam aprovados.
      </p>

      {erroFontes ? (
        <div className="painel-erro" role="alert">
          <p>Não foi possível carregar as fontes de dados. {erroFontes}.</p>
          <button
            type="button"
            onClick={() => {
              setErroFontes(null)
              setVersao((v) => v + 1)
            }}
          >
            Tentar novamente
          </button>
        </div>
      ) : fontes && fontes.length === 0 ? (
        <div className="vazio">
          <p>Ainda não há fontes de dados. Cria uma fonte antes de importar ingredientes.</p>
          <Link className="botao-principal ligacao-botao" to="/fontes-dados">
            Ir para as fontes de dados
          </Link>
        </div>
      ) : (
        <>
          <form className="importar-form" onSubmit={submeter}>
            {erro && (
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
            )}

            <div className="campo-importar">
              <label htmlFor="imp-fonte">Fonte de dados</label>
              <select
                id="imp-fonte"
                required
                disabled={!fontes || Boolean(aTrabalhar) || concluida}
                value={fonteId}
                onChange={(e) => mudarFonte(e.target.value)}
              >
                <option value="">{fontes ? 'Escolhe a fonte…' : 'A carregar…'}</option>
                {fontes?.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="campo-importar">
              <label htmlFor="imp-ficheiro">Ficheiro CSV</label>
              <input
                key={chaveInput}
                id="imp-ficheiro"
                type="file"
                accept=".csv,text/csv"
                required
                disabled={Boolean(aTrabalhar) || concluida}
                onChange={(e) => mudarFicheiro(e.target.files[0])}
              />
            </div>

            <button
              type="submit"
              className="botao-principal"
              disabled={!fonteId || !ficheiro || Boolean(aTrabalhar) || concluida}
            >
              {aTrabalhar === 'simular' ? 'A simular…' : 'Simular importação'}
            </button>
            <p className="importar-ajuda">A simulação valida o ficheiro sem gravar nada.</p>
          </form>

          <details className="formato">
            <summary>Como preparar o ficheiro</summary>
            <ul>
              <li>
                Colunas obrigatórias: <code>nome_principal</code>, <code>estado</code> (cru, cozido, seco ou
                frito), <code>carbo_100g</code> e <code>categoria</code> (tem de existir).
              </li>
              <li>
                Colunas opcionais: <code>fibra_100g</code>, <code>indice_glicemico</code>,{' '}
                <code>origem_angola</code> e <code>sinonimos</code> (no formato <code>nome:idioma|nome:idioma</code>).
              </li>
              <li>UTF-8, separador vírgula ou ponto e vírgula, até 5000 linhas e 2 MB.</li>
            </ul>
            <button type="button" className="secundario-pequeno" onClick={descarregarModelo}>
              Descarregar modelo
            </button>
          </details>

          {relatorio && (
            <section className="relatorio" aria-live="polite">
              <h2>
                {concluida
                  ? 'Importação concluída'
                  : relatorio.nada
                    ? 'Nada seria importado'
                    : 'Resultado da simulação'}
              </h2>
              <p className="relatorio-nota">
                {concluida
                  ? `Os ingredientes foram criados na fonte ${fonte?.nome ?? ''} e já estão aprovados.`
                  : relatorio.nada
                    ? 'Todas as linhas têm erros. Corrige o ficheiro e simula outra vez.'
                    : 'Ainda não foi gravado nada.'}
              </p>

              <RelatorioImportacao relatorio={relatorio.dados} />

              <div className="relatorio-acoes">
                {!concluida && !relatorio.nada && relatorio.dados.criados > 0 && (
                  <button
                    type="button"
                    className="botao-principal"
                    disabled={Boolean(aTrabalhar)}
                    onClick={() => executar(false)}
                  >
                    {aTrabalhar === 'importar'
                      ? 'A importar…'
                      : `Importar ${relatorio.dados.criados} ${relatorio.dados.criados === 1 ? 'ingrediente' : 'ingredientes'}`}
                  </button>
                )}
                {concluida && (
                  <Link className="botao-principal ligacao-botao" to="/ingredientes">
                    Ver ingredientes
                  </Link>
                )}
                <button type="button" className="secundario-pequeno" disabled={Boolean(aTrabalhar)} onClick={recomecar}>
                  {concluida ? 'Importar outro ficheiro' : 'Escolher outro ficheiro'}
                </button>
              </div>
            </section>
          )}
        </>
      )}
    </main>
  )
}
