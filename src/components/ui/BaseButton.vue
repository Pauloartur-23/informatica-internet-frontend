<script setup lang="ts">
/**
 * Botão/link único do site.
 *  - solid:   preenchido com o acento ("Ver cardápio →", "Começar treino")
 *  - outline: borda de acento ("Como funciona", "Editar rotina")
 *  - pill:    pílula com seta em círculo, preenchimento no hover e magnetismo (portfólio)
 * Com `to` vira RouterLink, com `href` vira <a>, sem nada vira <button>.
 * Todas as variantes usam o RollText (letras rolam na diagonal no hover).
 */
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import RollText from '@/components/ui/RollText.vue'
import { canHover, gsap, prefersReducedMotion } from '@/motion/useMotion'

interface Props {
  label: string
  to?: string
  href?: string
  external?: boolean
  variant?: 'solid' | 'outline' | 'pill'
  magnetic?: boolean
}
const props = withDefaults(defineProps<Props>(), {
  to: undefined,
  href: undefined,
  external: false,
  variant: 'solid',
  magnetic: undefined,
})
const emit = defineEmits<{ click: [event: MouseEvent] }>()

const el = ref<{ $el?: HTMLElement } | HTMLElement>()
const tag = computed(() => (props.to ? RouterLink : props.href ? 'a' : 'button'))
// Só passa o atributo de cada tag. Um href undefined vazando para o RouterLink apagaria o href dele
// (o link ficaria sem href: fora do Tab e sem abrir em nova aba).
const linkAttrs = computed(() => (props.to ? { to: props.to } : props.href ? { href: props.href } : { type: 'button' }))
const isMagnetic = computed(() => props.magnetic ?? props.variant === 'pill')
let cleanup = () => {}

onMounted(() => {
  const node = el.value && ('$el' in el.value ? el.value.$el : el.value)
  if (!isMagnetic.value || !canHover() || prefersReducedMotion() || !(node instanceof HTMLElement)) return
  const mx = gsap.quickTo(node, 'x', { duration: 0.8, ease: 'elastic.out(1, .5)' })
  const my = gsap.quickTo(node, 'y', { duration: 0.8, ease: 'elastic.out(1, .5)' })
  const move = (e: PointerEvent) => {
    const r = node.getBoundingClientRect()
    mx((e.clientX - r.left - r.width / 2) * 0.18)
    my((e.clientY - r.top - r.height / 2) * 0.3)
  }
  const leave = () => { mx(0); my(0) }
  node.addEventListener('pointermove', move)
  node.addEventListener('pointerleave', leave)
  cleanup = () => {
    node.removeEventListener('pointermove', move)
    node.removeEventListener('pointerleave', leave)
  }
})
onUnmounted(() => cleanup())
</script>

<template>
  <component
    :is="tag"
    ref="el"
    class="btn"
    :data-variant="variant"
    v-bind="linkAttrs"
    :target="external ? '_blank' : undefined"
    :rel="external ? 'noopener noreferrer' : undefined"
    @click="emit('click', $event)"
  >
    <span class="btn-fill" aria-hidden="true" />
    <span class="btn-label"><RollText :text="label" /></span>
    <span v-if="variant !== 'outline'" class="btn-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24"><path d="M5 12h14m0 0-6-6m6 6-6 6" /></svg>
      <svg viewBox="0 0 24 24"><path d="M5 12h14m0 0-6-6m6 6-6 6" /></svg>
    </span>
  </component>
</template>

<style scoped>
@layer components {
  .btn {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: var(--space-3);
    min-block-size: 3rem;
    padding: var(--space-3) var(--space-6);
    overflow: clip;
    border: 1.5px solid var(--color-accent);
    border-radius: var(--radius-md);
    font: 700 var(--text-sm) / 1 var(--font-text);
    isolation: isolate;
    transition: color var(--dur-base) var(--ease-curtain), border-color var(--dur-base) var(--ease-curtain), scale 150ms var(--ease-ui);
  }
  .btn:active { scale: 0.97; }

  /* Preenchimento elíptico que sobe de baixo (R4, landonorris.com) */
  .btn-fill {
    position: absolute;
    inset: 0;
    z-index: -1;
    background: var(--color-text);
    clip-path: ellipse(120% 0% at 50% 100%);
    transition: clip-path var(--dur-slow) var(--ease-curtain);
  }

  .btn-icon { position: relative; display: grid; overflow: clip; inline-size: 1.1rem; aspect-ratio: 1; }
  .btn-icon svg {
    grid-area: 1 / 1;
    inline-size: 100%;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    transition: translate var(--dur-slow) var(--ease-soft);
  }
  .btn-icon svg + svg { translate: -160% 0; }

  /* solid */
  .btn[data-variant="solid"] { background: var(--color-accent); color: var(--color-on-accent); }
  /* outline */
  .btn[data-variant="outline"] { color: var(--color-accent-text); }
  .btn[data-variant="outline"] .btn-fill { background: var(--color-accent); }

  /* pill (portfólio) */
  .btn[data-variant="pill"] {
    gap: var(--space-6);
    padding: 0.4rem 0.4rem 0.4rem var(--space-8);
    border: var(--line);
    border-radius: var(--radius-full);
    font-weight: 500;
    font-size: var(--text-md);
  }
  .btn[data-variant="pill"] .btn-fill {
    background: var(--color-accent);
    clip-path: none;
    transform: scaleX(0);
    transform-origin: left;
    transition: transform var(--dur-slow) var(--ease-curtain);
  }
  .btn[data-variant="pill"] .btn-icon {
    place-items: center;
    inline-size: 3rem;
    border-radius: var(--radius-full);
    background: var(--color-accent);
    color: var(--color-on-accent);
    transition: background-color var(--dur-slow) var(--ease-curtain), color var(--dur-slow) var(--ease-curtain);
  }
  .btn[data-variant="pill"] .btn-icon svg { inline-size: 1.2rem; place-self: center; }
  .btn[data-variant="pill"] .btn-icon svg + svg { translate: -260% 0; }

  @media (hover: hover) {
    .btn[data-variant="solid"]:hover { color: var(--color-bg); }
    .btn[data-variant="outline"]:hover { color: var(--color-on-accent); }
    .btn:is([data-variant="solid"], [data-variant="outline"]):hover .btn-fill { clip-path: ellipse(120% 120% at 50% 100%); }
    .btn:hover .btn-icon svg:first-child { translate: 160% 0; }
    .btn:hover .btn-icon svg + svg { translate: 0 0; }

    .btn[data-variant="pill"]:hover { color: var(--color-on-accent); border-color: var(--color-accent); }
    .btn[data-variant="pill"]:hover .btn-fill { transform: scaleX(1); }
    .btn[data-variant="pill"]:hover .btn-icon { background: var(--color-on-accent); color: var(--color-accent); }
    .btn[data-variant="pill"]:hover .btn-icon svg:first-child { translate: 260% 0; }
  }
  .btn:focus-visible .btn-fill { clip-path: ellipse(120% 120% at 50% 100%); transform: scaleX(1); }
  .btn[data-variant="solid"]:focus-visible { color: var(--color-bg); }
  .btn:is([data-variant="outline"], [data-variant="pill"]):focus-visible { color: var(--color-on-accent); }
}
</style>
