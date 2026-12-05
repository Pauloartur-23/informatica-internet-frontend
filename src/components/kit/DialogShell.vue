<script setup lang="ts">
/**
 * Base do UiModal e do UiDrawer: <dialog> nativo com showModal().
 * O navegador já dá foco preso, Esc, fundo inerte e devolve o foco ao gatilho. Aqui só somamos
 * clique fora para fechar, trava do scroll (Lenis) e a animação de entrada/saída em CSS.
 */
import { onUnmounted, ref, useId, watch } from 'vue'
import { lockScroll } from '@/motion/useMotion'
import AppIcon from './AppIcon.vue'

const props = defineProps<{ title: string; description?: string; kind: 'modal' | 'drawer'; size?: 'sm' | 'md' | 'lg'; side?: 'left' | 'right' }>()
const open = defineModel<boolean>({ default: false })
const dialog = ref<HTMLDialogElement>()
const uid = useId()

watch([open, dialog], ([v, d]) => {
  if (!d) return
  if (v && !d.open) { d.showModal(); lockScroll(true) }
  if (!v && d.open) { d.close(); lockScroll(false) }
}, { immediate: true })
onUnmounted(() => open.value && lockScroll(false))

function onClick(e: MouseEvent) {
  if (e.target === dialog.value) open.value = false
}
</script>

<template>
  <dialog
    ref="dialog"
    class="dialog"
    :data-kind="kind"
    :data-size="size ?? 'md'"
    :data-side="side ?? 'right'"
    :aria-labelledby="`${uid}-t`"
    :aria-describedby="description ? `${uid}-d` : undefined"
    data-lenis-prevent
    @cancel.prevent="open = false"
    @close="open = false"
    @click="onClick"
  >
    <div class="box">
      <header class="head">
        <div class="titles">
          <h2 :id="`${uid}-t`" class="title">{{ title }}</h2>
          <p v-if="description" :id="`${uid}-d`" class="desc">{{ description }}</p>
        </div>
        <button type="button" class="close" aria-label="Fechar" @click="open = false"><AppIcon name="x" /></button>
      </header>
      <div class="body"><slot /></div>
      <footer v-if="$slots.footer" class="foot"><slot name="footer" /></footer>
    </div>
  </dialog>
</template>

<style scoped>
@layer components {
  .dialog {
    max-inline-size: none;
    max-block-size: none;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--color-text);
    overflow: visible;
    opacity: 0;
    transition: opacity var(--dur-base) var(--ease-soft), translate var(--dur-base) var(--ease-soft), scale var(--dur-base) var(--ease-soft), display var(--dur-base) allow-discrete, overlay var(--dur-base) allow-discrete;
  }
  .dialog[open] { opacity: 1; }
  .dialog::backdrop { background: oklch(8% 0.005 80 / 0.6); backdrop-filter: blur(3px); opacity: 0; transition: opacity var(--dur-base) var(--ease-ui), display var(--dur-base) allow-discrete, overlay var(--dur-base) allow-discrete; }
  .dialog[open]::backdrop { opacity: 1; }
  @starting-style {
    .dialog[open] { opacity: 0; }
    .dialog[open]::backdrop { opacity: 0; }
  }

  .box {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
    border: var(--line);
    background: var(--color-surface);
    box-shadow: var(--shadow-pop);
  }
  /* Modal: centro, sobe um pouco ao entrar */
  .dialog[data-kind="modal"] { inline-size: min(100% - 2rem, 32rem); margin: auto; translate: 0 0; scale: 1; }
  .dialog[data-kind="modal"][data-size="sm"] { inline-size: min(100% - 2rem, 25rem); }
  .dialog[data-kind="modal"][data-size="lg"] { inline-size: min(100% - 2rem, 48rem); }
  .dialog[data-kind="modal"]:not([open]) { translate: 0 12px; scale: 0.98; }
  @starting-style { .dialog[data-kind="modal"][open] { translate: 0 12px; scale: 0.98; } }
  .dialog[data-kind="modal"] .box { max-block-size: calc(100dvh - 4rem); border-radius: var(--radius-md); }

  /* Drawer: colado na lateral, entra deslizando */
  .dialog[data-kind="drawer"] { inline-size: min(100%, 28rem); block-size: 100dvh; margin: 0 0 0 auto; }
  .dialog[data-kind="drawer"][data-size="lg"] { inline-size: min(100%, 40rem); }
  .dialog[data-kind="drawer"][data-side="left"] { margin: 0 auto 0 0; }
  .dialog[data-kind="drawer"]:not([open]) { translate: 100% 0; }
  .dialog[data-kind="drawer"][data-side="left"]:not([open]) { translate: -100% 0; }
  @starting-style {
    .dialog[data-kind="drawer"][open] { translate: 100% 0; }
    .dialog[data-kind="drawer"][data-side="left"][open] { translate: -100% 0; }
  }
  .dialog[data-kind="drawer"] .box { block-size: 100%; border-block: 0; border-inline-end: 0; }
  .dialog[data-kind="drawer"][data-side="left"] .box { border-inline-start: 0; border-inline-end: var(--line); }

  .head { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-4); padding: var(--space-6) var(--space-6) var(--space-4); }
  .titles { display: grid; gap: var(--space-1); }
  .title { font-size: var(--text-lg); letter-spacing: -0.02em; line-height: 1.15; }
  .desc { color: var(--color-text-muted); font-size: var(--text-sm); }
  .close { display: grid; place-items: center; flex: none; inline-size: 2.25rem; aspect-ratio: 1; border-radius: var(--radius-sm); color: var(--color-text-muted); }
  @media (hover: hover) { .close:hover { background: var(--color-surface-2); color: var(--color-text); } }
  .body { padding: 0 var(--space-6) var(--space-6); overflow-y: auto; }
  .foot { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--space-2); padding: var(--space-4) var(--space-6); border-block-start: var(--line); }
}
</style>
