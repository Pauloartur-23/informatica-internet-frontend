<script setup lang="ts">
/** Prévia compacta de uma questão (banco, importação): enunciado, tipo, pontos e a resposta certa marcada. */
import { computed } from 'vue'
import { nomeModo } from '@/composables/blocos'

const props = defineProps<{ dados: Record<string, unknown>; numero?: number }>()
const d = computed(() => props.dados as Record<string, any>)
const LETRAS = 'abcdefghij'
const lacunas = computed(() => String(d.value.texto ?? '').replace(/\[\[([^\]]*)\]\]/g, (_m, r) => `[${String(r).split('|')[0]}]`))
</script>

<template>
  <article class="qr">
    <header class="qr-topo">
      <span v-if="numero" class="qr-n num">{{ String(numero).padStart(2, '0') }}</span>
      <span class="qr-modo">{{ nomeModo(d.modo) }}</span>
      <span class="qr-pts num">{{ d.pontos ?? 1 }} pt</span>
    </header>
    <p class="qr-enunciado">{{ d.modo === 'lacunas' ? lacunas : d.enunciado || 'Sem enunciado' }}</p>
    <ol v-if="d.modo === 'multipla_escolha'" class="qr-alts">
      <li v-for="(a, i) in (d.alternativas ?? [])" :key="i" :data-certa="!d.semGabarito && Number(d.correta) === i || undefined">
        <span class="qr-letra">{{ LETRAS[Number(i)] }}</span>{{ a.texto }}
      </li>
    </ol>
    <p v-else-if="d.modo === 'verdadeiro_falso'" class="qr-resp">Resposta: <strong>{{ d.respostaVf ? 'Verdadeiro' : 'Falso' }}</strong></p>
    <p v-else-if="d.modo === 'discursiva' && d.respostaEsperada" class="qr-resp">Esperado: {{ d.respostaEsperada }}</p>
    <p v-if="d.semGabarito" class="qr-aviso">Sem resposta marcada. Ajuste depois de adicionar.</p>
  </article>
</template>

<style scoped>
@layer components {
  .qr { display: grid; gap: var(--space-2); min-inline-size: 0; }
  .qr-topo { display: flex; align-items: center; gap: var(--space-3); font-size: var(--text-xs); color: var(--color-text-muted); }
  .qr-n { font-family: var(--font-mono); color: var(--color-accent-text); font-weight: 700; }
  .qr-modo { font-family: var(--font-mono); text-transform: uppercase; letter-spacing: var(--tracking-label); }
  .qr-pts { margin-inline-start: auto; }
  .qr-enunciado { font-weight: 600; white-space: pre-line; overflow-wrap: anywhere; }
  .qr-alts { display: grid; gap: 2px; list-style: none; padding: 0; font-size: var(--text-sm); color: var(--color-text-muted); }
  .qr-alts li { display: flex; gap: var(--space-2); padding: 2px var(--space-2); border-radius: var(--radius-sm); }
  .qr-alts li[data-certa] { background: color-mix(in srgb, var(--color-accent) 14%, transparent); color: var(--color-text); font-weight: 600; }
  .qr-letra { font-family: var(--font-mono); text-transform: uppercase; }
  .qr-resp { font-size: var(--text-sm); color: var(--color-text-muted); }
  .qr-aviso { font-size: var(--text-xs); color: var(--color-warning, var(--color-accent-text)); }
}
</style>
