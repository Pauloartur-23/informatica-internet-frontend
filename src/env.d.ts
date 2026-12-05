/// <reference types="vite/client" />
declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<object, object, unknown>
  export default component
}

interface ImportMetaEnv {
  /** Endereço do backend Django, ex.: https://api.meusite.com (sem /api no fim). */
  readonly VITE_API_URL?: string
  /** Client ID do Google Identity Services (deixe vazio para esconder o login com Google). */
  readonly VITE_GOOGLE_CLIENT_ID?: string
}
interface ImportMeta {
  readonly env: ImportMetaEnv
}
