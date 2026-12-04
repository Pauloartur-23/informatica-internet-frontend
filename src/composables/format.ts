/** Formatação em pt-BR. Datas em UTC só para os textos fixos do blog; o resto usa o fuso do navegador. */
const dateFmt = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
export const formatDate = (iso: string) => dateFmt.format(new Date(iso))

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const brlShort = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 })
const num = new Intl.NumberFormat('pt-BR')
const shortDate = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' })
const fullDate = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
const dateTime = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })
const rtf = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' })

export const money = (v: number) => brl.format(v)
export const moneyShort = (v: number) => brlShort.format(v)
export const number = (v: number) => num.format(v)
export const percent = (v: number, digits = 0) => `${v.toFixed(digits).replace('.', ',')}%`
export const dayMonth = (iso: string) => shortDate.format(new Date(iso)).replace('.', '')
export const dateShort = (iso: string) => fullDate.format(new Date(iso))
export const dateAndTime = (iso: string) => dateTime.format(new Date(iso)).replace('.', '')
export const clock = (iso: string) => time.format(new Date(iso))

/** "há 5 min", "ontem", "em 3 dias". */
export function relative(iso: string) {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000
  const abs = Math.abs(diff)
  if (abs < 60) return 'agora'
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour')
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), 'day')
  return dateShort(iso)
}

export function bytes(n: number) {
  if (n < 1024) return `${n} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let v = n / 1024
  let u = 0
  while (v >= 1024 && u < units.length - 1) { v /= 1024; u++ }
  return `${v.toFixed(v < 10 ? 1 : 0).replace('.', ',')} ${units[u]}`
}

export const initialsOf = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('')

/** ISO → valor de <input type="datetime-local"> no fuso do navegador, e o caminho de volta. */
export function paraInputLocal(iso: string | null | undefined) {
  if (!iso) return ''
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}
export const deInputLocal = (v: string) => (v ? new Date(v).toISOString() : null)
