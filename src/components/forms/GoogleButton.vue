<script setup lang="ts">
/**
 * "Continuar com o Google" no visual do site.
 * O botão oficial do Google Identity Services fica por cima, transparente, e recebe o clique;
 * assim o fluxo é o oficial (popup do Google) e o visual é o nosso (sem o logo colorido).
 * Sem VITE_GOOGLE_CLIENT_ID, o botão aparece desativado com uma explicação.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'

const emit = defineEmits<{ credencial: [token: string]; erro: [mensagem: string] }>()
defineProps<{ label?: string; carregando?: boolean }>()

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''
const alvo = ref<HTMLDivElement>()
const pronto = ref(false)
let observador: ResizeObserver | undefined

interface Gis {
  accounts: {
    id: {
      initialize(o: Record<string, unknown>): void
      renderButton(el: HTMLElement, o: Record<string, unknown>): void
    }
  }
}
declare global { interface Window { google?: Gis } }

let scriptGis: Promise<void> | null = null
function carregarGis() {
  if (window.google?.accounts?.id) return Promise.resolve()
  scriptGis ??= new Promise<void>((ok, falha) => {
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.async = true
    s.onload = () => ok()
    s.onerror = () => { scriptGis = null; falha(new Error('gsi')) }
    document.head.append(s)
  })
  return scriptGis
}

function desenhar() {
  if (!alvo.value || !window.google) return
  alvo.value.innerHTML = ''
  window.google.accounts.id.renderButton(alvo.value, {
    type: 'standard', theme: 'filled_black', size: 'large', shape: 'rectangular', text: 'continue_with',
    width: Math.min(400, Math.max(200, Math.round(alvo.value.parentElement?.clientWidth ?? 320))), locale: 'pt-BR',
  })
}

onMounted(async () => {
  if (!CLIENT_ID) return
  try {
    await carregarGis()
    window.google!.accounts.id.initialize({
      client_id: CLIENT_ID,
      callback: (r: { credential?: string }) => (r.credential ? emit('credencial', r.credential) : emit('erro', 'O Google não devolveu sua conta.')),
      ux_mode: 'popup',
      itp_support: true,
    })
    desenhar()
    pronto.value = true
    observador = new ResizeObserver(() => desenhar())
    if (alvo.value?.parentElement) observador.observe(alvo.value.parentElement)
  } catch {
    emit('erro', 'Não deu para carregar o login do Google. Verifique a internet.')
  }
})
onBeforeUnmount(() => observador?.disconnect())
</script>

<template>
  <div class="google" :data-off="!CLIENT_ID || undefined" :aria-busy="carregando || undefined">
    <span class="google-face" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1a6.17 6.17 0 1 1 0-12.35c1.9 0 3.18.81 3.9 1.5l2.66-2.56C16.85 3.2 14.65 2.2 12 2.2a9.8 9.8 0 1 0 0 19.6c5.65 0 9.4-3.97 9.4-9.57 0-.64-.07-1.13-.15-1.13Z"/></svg>
      {{ label ?? 'Continuar com o Google' }}
    </span>
    <div v-if="CLIENT_ID" ref="alvo" class="google-real" :data-pronto="pronto || undefined" />
    <button v-else type="button" class="google-real" @click="emit('erro', 'O login com Google ainda não foi configurado neste site.')">
      <span class="visually-hidden">{{ label ?? 'Continuar com o Google' }}</span>
    </button>
  </div>
</template>

<style scoped>
@layer components {
  /* Altura travada: o iframe do Google não pode esticar o botão */
  .google { position: relative; display: grid; grid-template-rows: 3.25rem; inline-size: 100%; }
  .google-face {
    position: relative; isolation: isolate; overflow: hidden;
    grid-area: 1 / 1; display: inline-flex; align-items: center; justify-content: center; gap: var(--space-3);
    min-block-size: 3.25rem; border: var(--line); border-radius: var(--radius-md); background: var(--color-bg);
    font: 600 var(--text-md) / 1 var(--font-text);
    background: linear-gradient(180deg, var(--color-surface-2), var(--color-bg));
    box-shadow: inset 0 1px 0 oklch(100% 0 0 / 0.06), 0 8px 20px -12px oklch(0% 0 0 / 0.8);
    transition: border-color var(--dur-fast) var(--ease-ui), translate 0.35s cubic-bezier(0.34, 1.5, 0.5, 1), box-shadow 0.35s var(--ease-soft);
  }
  /* Mesmo brilho da esquerda para a direita dos outros botões */
  .google-face::after {
    content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none;
    background: linear-gradient(105deg, transparent 35%, oklch(100% 0 0 / 0.14) 50%, transparent 65%);
    translate: -110% 0;
  }
  .google-face svg { transition: rotate 0.5s cubic-bezier(0.34, 1.5, 0.5, 1); }
  @media (hover: hover) {
    .google:hover .google-face { border-color: var(--color-text-muted); translate: 0 -2px; box-shadow: inset 0 1px 0 oklch(100% 0 0 / 0.08), 0 16px 28px -14px oklch(0% 0 0 / 0.9); }
    .google:hover .google-face svg { rotate: -12deg; }
    .google:hover .google-face::after { translate: 110% 0; transition: translate 0.75s var(--ease-soft); }
  }
  .google:active .google-face { translate: 0 1px; }
  .google:focus-within .google-face { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  .google[data-off] .google-face { opacity: 0.6; }
  /* O botão real, invisível, ocupa a mesma área e recebe o clique */
  .google-real { grid-area: 1 / 1; display: grid; place-items: stretch; min-block-size: 0; block-size: 100%; opacity: 0.001; overflow: hidden; cursor: pointer; }
  .google-real :deep(iframe) { inline-size: 100% !important; block-size: 100% !important; margin: 0 !important; transform: scale(1.4); }
  .google-real :deep(> div) { block-size: 100%; }
}
</style>
