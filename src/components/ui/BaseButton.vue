<script setup lang="ts">
/**
 * Botão/link único do site.
 *  - solid:   preenchido com o acento ("Ver cardápio →", "Começar treino")
 *  - outline: borda de acento ("Como funciona", "Editar rotina")
 *  - pill:    pílula com seta em círculo, preenchimento no hover e magnetismo (portfólio)
 * Com `to` vira RouterLink, com `href` vira <a>, sem nada vira <button>.
 * Todas têm volume e o mesmo hover dos botões de Entrar e Criar conta (classe .volume, em styles/botoes.css).
 */
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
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
    class="btn volume"
    :class="{ 'volume--cheio': variant === 'solid' }"
    :data-variant="variant"
    v-bind="linkAttrs"
    :target="external ? '_blank' : undefined"
    :rel="external ? 'noopener noreferrer' : undefined"
    @click="emit('click', $event)"
  >
    <span class="btn-label">{{ label }}</span>
    <span v-if="variant !== 'outline'" class="btn-icon" aria-hidden="true" data-seta>
      <svg viewBox="0 0 24 24"><path d="M5 12h14m0 0-6-6m6 6-6 6" /></svg>
    </span>
  </component>
</template>

<style scoped>
@layer components {
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-3);
    min-block-size: 3rem;
    padding: var(--space-3) var(--space-6);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-md);
    font: 700 var(--text-sm) / 1 var(--font-text);
  }
  .btn-icon { display: grid; place-items: center; inline-size: 1.1rem; aspect-ratio: 1; }
  .btn-icon svg { inline-size: 100%; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }

  /* outline: superfície escura com borda, texto no acento */
  .btn[data-variant="outline"] { color: var(--color-accent-text); }

  /* pill: pílula com a seta num círculo do acento */
  .btn[data-variant="pill"] {
    gap: var(--space-6);
    padding: 0.4rem 0.4rem 0.4rem var(--space-8);
    border-radius: var(--radius-full);
    font-weight: 600;
    font-size: var(--text-md);
  }
  .btn[data-variant="pill"] .btn-icon {
    inline-size: 3rem; border-radius: var(--radius-full);
    background: linear-gradient(180deg, color-mix(in srgb, var(--color-accent) 82%, white), var(--color-accent));
    color: var(--color-on-accent);
    box-shadow: inset 0 1px 0 oklch(100% 0 0 / 0.35);
  }
  .btn[data-variant="pill"] .btn-icon svg { inline-size: 1.2rem; }
}
</style>
