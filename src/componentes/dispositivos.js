// Descreve um user agent em palavras (o que a pessoa reconhece: "Chrome em Linux")
export function descreverDispositivo(ua = '') {
  if (/CarboMetrica/i.test(ua)) {
    const sistema = /iPhone|iOS/i.test(ua) ? 'iPhone' : /Android/i.test(ua) ? 'Android' : 'telemóvel'
    return `Aplicação CarboMétrica no ${sistema}`
  }
  const navegador = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox'
    : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : null
  const sistema = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS'
    : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : null
  if (navegador && sistema) return `${navegador} em ${sistema}`
  return navegador ?? sistema ?? 'Dispositivo desconhecido'
}

const dataHora = (d) =>
  new Date(d).toLocaleString('pt-PT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

// "agora", "há 5 minutos", "há 2 dias"
export function haQuanto(d) {
  const min = Math.floor((Date.now() - new Date(d).getTime()) / 60000)
  if (min < 2) return 'agora mesmo'
  if (min < 60) return `há ${min} minutos`
  const h = Math.floor(min / 60)
  if (h < 24) return `há ${h} ${h === 1 ? 'hora' : 'horas'}`
  const dias = Math.floor(h / 24)
  if (dias < 7) return `há ${dias} ${dias === 1 ? 'dia' : 'dias'}`
  return dataHora(d)
}

export { dataHora }
