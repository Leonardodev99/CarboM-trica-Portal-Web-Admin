// Mesmo formato de erro do contrato: { erro, detalhes? } + código HTTP
export class ErroApi extends Error {
  constructor(status, corpo) {
    super(corpo.erro)
    this.name = 'ErroApi'
    this.status = status
    this.detalhes = corpo.detalhes
    this.codigo = corpo.codigo
    this.tentarEmSegundos = corpo.tentar_novamente_em_s
  }
}
