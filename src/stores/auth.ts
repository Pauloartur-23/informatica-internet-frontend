/** Sessão do usuário: login com JWT, cadastro, perfil e logout. */
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { http, readTokens, saveTokens, setSessionLostHandler, type Tokens } from '@/api/http'
import { ApiError } from '@/api/errors'
import type { Usuario } from '@/api/sala'

const USER_KEY = 'sala:usuario'

export class AuthError extends Error {
  constructor(message: string, public field?: string) {
    super(message)
  }
}

async function call<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (e) {
    if (e instanceof ApiError) throw new AuthError(e.message, e.field)
    throw e
  }
}

function loadUser(): Usuario | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? (JSON.parse(raw) as Usuario) : null
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<Usuario | null>(readTokens() ? loadUser() : null)
  const expired = ref(false)

  const isLoggedIn = computed(() => !!user.value)
  const displayName = computed(() => user.value?.name || user.value?.email.split('@')[0] || '')
  const initials = computed(() =>
    displayName.value
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]!.toUpperCase())
      .join(''),
  )

  function setUser(u: Usuario | null) {
    user.value = u
    try {
      if (u) localStorage.setItem(USER_KEY, JSON.stringify(u))
      else localStorage.removeItem(USER_KEY)
    } catch {
      // sem storage
    }
  }

  setSessionLostHandler(() => {
    expired.value = true
    setUser(null)
  })

  /** Confirma a sessão salva com o backend na abertura do app. */
  async function init() {
    if (!readTokens()) return setUser(null)
    try {
      setUser(await http.get<Usuario>('/api/usuarios/me/'))
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setUser(null)
      // sem rede: mantém o usuário salvo para abrir o app
    }
  }

  async function login(email: string, password: string) {
    return call(async () => {
      const tokens = await http.post<Tokens>('/api/token/', { email: email.trim().toLowerCase(), password })
      saveTokens(tokens)
      expired.value = false
      setUser(await http.get<Usuario>('/api/usuarios/me/'))
      return user.value!
    })
  }

  /** Entra com os tokens que o backend devolveu (Google ou troca de senha). */
  async function entrarComTokens(tokens: Tokens) {
    return call(async () => {
      saveTokens(tokens)
      expired.value = false
      setUser(await http.get<Usuario>('/api/usuarios/me/'))
      return user.value!
    })
  }

  async function loginGoogle(credencial: string) {
    const r = await call(() => http.post<Tokens & { novo: boolean }>('/api/acesso/google/', { credencial }))
    const u = await entrarComTokens(r)
    return { usuario: u, novo: r.novo }
  }

  const pedirTrocaDeSenha = (email: string) =>
    call(() => http.post<{ detail: string }>('/api/acesso/esqueci-senha/', { email: email.trim().toLowerCase() }))

  async function redefinirSenha(uid: string, token: string, senha: string) {
    const r = await call(() => http.post<Tokens>('/api/acesso/redefinir-senha/', { uid, token, senha }))
    return entrarComTokens(r)
  }

  async function register(input: { name: string; email: string; password: string; aceitoTermos: boolean }) {
    const { aceitoTermos, ...dados } = input
    await call(() => http.post('/api/registro/', { ...dados, email: dados.email.trim().toLowerCase(), name: dados.name.trim(), aceito_termos: aceitoTermos }))
    return login(input.email, input.password)
  }

  async function updateProfile(input: { name?: string; foto?: string; capa?: string; bio?: string; lembretes_email?: boolean; notificacoes_off?: Record<string, boolean> }) {
    return call(async () => {
      setUser(await http.patch<Usuario>('/api/usuarios/me/', input))
      return user.value!
    })
  }

  function logout() {
    saveTokens(null)
    setUser(null)
  }

  function expire() {
    expired.value = true
    logout()
  }

  return { user, expired, isLoggedIn, displayName, initials, init, login, loginGoogle, pedirTrocaDeSenha, redefinirSenha, register, updateProfile, logout, expire }
})
