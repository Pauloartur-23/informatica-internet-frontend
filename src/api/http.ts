/**
 * Cliente HTTP do backend (Django + DRF + SimpleJWT).
 * Guarda os tokens no localStorage, manda o Bearer em toda chamada e,
 * se o access expirar (401), renova uma vez com o refresh e tenta de novo.
 */
import { toApiError } from './errors'

const ORIGIN = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '').replace(/\/api$/, '')
const TOKENS_KEY = 'sala:tokens'

export interface Tokens { access: string; refresh: string }

export function readTokens(): Tokens | null {
  try {
    const raw = localStorage.getItem(TOKENS_KEY)
    return raw ? (JSON.parse(raw) as Tokens) : null
  } catch {
    return null
  }
}

export function saveTokens(tokens: Tokens | null) {
  try {
    if (tokens) localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens))
    else localStorage.removeItem(TOKENS_KEY)
  } catch {
    // sem storage: a sessão vale enquanto a aba estiver aberta
  }
}

let onSessionLost: (() => void) | null = null
/** O store de auth registra aqui o que fazer quando o refresh também falha. */
export function setSessionLostHandler(fn: () => void) {
  onSessionLost = fn
}

let refreshing: Promise<boolean> | null = null
async function refreshAccess(): Promise<boolean> {
  const tokens = readTokens()
  if (!tokens?.refresh) return false
  refreshing ??= fetch(`${ORIGIN}/api/token/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: tokens.refresh }),
  })
    .then(async (resp) => {
      if (!resp.ok) return false
      const data = (await resp.json()) as Partial<Tokens>
      saveTokens({ access: data.access!, refresh: data.refresh ?? tokens.refresh })
      return true
    })
    .catch(() => false)
    .finally(() => (refreshing = null))
  return refreshing
}

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'

async function request<T>(method: Method, path: string, body?: unknown, retry = true): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
  const access = readTokens()?.access
  if (access) headers.Authorization = `Bearer ${access}`

  let resp: Response
  try {
    resp = await fetch(`${ORIGIN}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    })
  } catch {
    throw toApiError(0, null)
  }

  if (resp.status === 401 && access && retry) {
    if (await refreshAccess()) return request<T>(method, path, body, false)
    saveTokens(null)
    onSessionLost?.()
  }
  if (resp.status === 204) return undefined as T

  const text = await resp.text()
  let data: unknown = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
  }
  if (!resp.ok) throw toApiError(resp.status, data)
  return data as T
}

export const http = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  del: <T = void>(path: string) => request<T>('DELETE', path),
}

/** Monta ?a=1&b=2 ignorando vazios. */
export function query(params: Record<string, string | number | boolean | undefined | null>) {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') q.set(k, String(v))
  const s = q.toString()
  return s ? `?${s}` : ''
}
