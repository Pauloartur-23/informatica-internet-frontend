/** Regras de validação dos formulários. Devolvem a mensagem de erro ou ''. */
export const required = (v: string, label = 'Este campo') => (v.trim() ? '' : `${label} é obrigatório.`)

export const email = (v: string) =>
  !v.trim() ? 'Informe seu e-mail.' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Digite um e-mail válido.'

export const password = (v: string) =>
  !v ? 'Crie uma senha.' : v.length < 8 ? 'Use pelo menos 8 caracteres.' : /\d/.test(v) && /[a-zA-Z]/.test(v) ? '' : 'Misture letras e números.'

export const confirm = (v: string, original: string) => (!v ? 'Repita a senha.' : v === original ? '' : 'As senhas não são iguais.')

/** 0 a 4, para o medidor de força da senha. */
export function strength(v: string) {
  let s = 0
  if (v.length >= 8) s++
  if (v.length >= 12) s++
  if (/[a-z]/.test(v) && /[A-Z]/.test(v)) s++
  if (/\d/.test(v) && /[^a-zA-Z0-9]/.test(v)) s++
  return s
}

/** Valida um objeto de regras; devolve os erros e se está tudo certo. */
export function validate<T extends Record<string, string>>(rules: T) {
  const errors = Object.fromEntries(Object.entries(rules).filter(([, msg]) => msg)) as Partial<T>
  return { errors, ok: Object.keys(errors).length === 0 }
}
