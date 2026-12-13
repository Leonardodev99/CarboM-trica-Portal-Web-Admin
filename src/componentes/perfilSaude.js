// Valores do perfil de saúde (os do tipo de diabetes são uma suposição: o contrato não os lista)
export const TIPOS_DIABETES = [
  { valor: 'tipo_1', texto: 'Tipo 1' },
  { valor: 'tipo_2', texto: 'Tipo 2' },
  { valor: 'gestacional', texto: 'Gestacional' },
  { valor: 'pre_diabetes', texto: 'Pré-diabetes' },
]
export const nomeTipoDiabetes = (v) => TIPOS_DIABETES.find((t) => t.valor === v)?.texto ?? v

export const nomeDefinidoPor = (v) => ({ proprio: 'Pela própria pessoa', medico: 'Por um profissional de saúde' })[v] ?? v

export const gramas = (n) => `${Number(n).toLocaleString('pt-PT')} g`
