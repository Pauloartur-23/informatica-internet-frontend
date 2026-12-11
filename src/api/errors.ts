// Converte qualquer resposta de erro do backend (DRF) numa mensagem legível em português.

export class ApiError extends Error {
  status: number
  /** Erros por campo, quando o backend devolve { campo: ["mensagem"] } */
  fields: Record<string, string>
  data: unknown

  constructor(status: number, message: string, fields: Record<string, string> = {}, data?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
    this.data = data
  }

  /** Primeiro campo com erro, útil para focar o input certo */
  get field(): string | undefined {
    return Object.keys(this.fields)[0]
  }
}

const byStatus: Record<number, string> = {
  0: 'Sem conexão com o servidor. Confira sua internet e tente de novo.',
  400: 'Confira os dados enviados.',
  401: 'Sua sessão expirou. Entre de novo.',
  403: 'Você não tem permissão para isso.',
  404: 'Não encontramos o que você procurou.',
  409: 'Isso conflita com uma alteração recente. Recarregue e tente de novo.',
  413: 'O arquivo é grande demais.',
  415: 'Tipo de arquivo não aceito.',
  429: 'Muitas tentativas seguidas. Espere um pouco e tente de novo.',
  500: 'Algo deu errado no servidor. Tente de novo em instantes.',
  502: 'O servidor está indisponível no momento.',
  503: 'O servidor está em manutenção. Tente de novo em instantes.',
}

function firstText(v: unknown): string | undefined {
  if (typeof v === 'string') return v
  if (Array.isArray(v)) return firstText(v[0])
  if (v && typeof v === 'object') return firstText(Object.values(v)[0])
  return undefined
}

export function toApiError(status: number, data: unknown): ApiError {
  const fallback = byStatus[status] ?? (status >= 500 ? byStatus[500] : 'Não foi possível concluir a ação.')
  if (!data || typeof data !== 'object') return new ApiError(status, fallback, {}, data)

  const obj = data as Record<string, unknown>
  const fields: Record<string, string> = {}
  for (const [key, val] of Object.entries(obj)) {
    if (key === 'detail' || key === 'non_field_errors' || key === 'code') continue
    const text = firstText(val)
    if (text) fields[key] = text
  }
  const message =
    firstText(obj.detail) ?? firstText(obj.non_field_errors) ?? Object.values(fields)[0] ?? fallback
  return new ApiError(status, message, fields, data)
}

export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message
  if (e instanceof Error) return e.message
  return 'Não foi possível concluir a ação.'
}
