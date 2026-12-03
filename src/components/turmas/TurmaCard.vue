<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { Turma } from '@/api/sala'
import TurmaCover from './TurmaCover.vue'

defineProps<{ turma: Turma; index?: number }>()
</script>

<template>
  <article class="tcard">
    <TurmaCover :turma="turma" />
    <div class="body">
      <p class="label muted meta">
        <span>{{ turma.papel === 'professor' ? 'Você dá aula' : `Prof. ${turma.dono_nome || '—'}` }}</span>
        <span v-if="turma.materia">{{ turma.materia }}</span>
      </p>
      <h3 class="title">
        <RouterLink :to="`/turmas/${turma.id}`" class="stretched">{{ turma.nome }}</RouterLink>
      </h3>
      <p class="foot">
        <span>{{ turma.total_alunos }} {{ turma.total_alunos === 1 ? 'aluno' : 'alunos' }}</span>
        <span v-if="turma.papel === 'professor'" class="code" translate="no">{{ turma.codigo }}</span>
      </p>
    </div>
  </article>
</template>

<style scoped>
@layer components {
  .tcard {
    position: relative; display: grid; grid-template-rows: auto 1fr; overflow: hidden;
    border: var(--line); border-radius: var(--radius-md); background: var(--color-surface);
    transition: border-color var(--dur-fast) var(--ease-ui), translate var(--dur-base) var(--ease-soft);
  }
  @media (hover: hover) {
    .tcard:hover { border-color: color-mix(in oklch, var(--color-accent) 60%, transparent); translate: 0 -3px; }
  }
  .tcard:focus-within { border-color: var(--color-accent); }
  .body { display: grid; align-content: start; gap: var(--space-2); padding: var(--space-4); }
  .meta { display: flex; flex-wrap: wrap; gap: var(--space-1) var(--space-3); }
  .meta span + span::before { content: "·"; margin-inline-end: var(--space-3); }
  .title { font-size: var(--text-lg); letter-spacing: -0.03em; line-height: 1.1; }
  .stretched { color: inherit; text-decoration: none; }
  .stretched::after { content: ""; position: absolute; inset: 0; }
  .stretched:focus-visible { outline: none; }
  .foot { display: flex; justify-content: space-between; gap: var(--space-3); margin-block-start: var(--space-2); padding-block-start: var(--space-3); border-block-start: var(--line); color: var(--color-text-muted); font-size: var(--text-sm); }
  .code { font-family: var(--font-mono); letter-spacing: 0.06em; color: var(--color-accent-text); }
}
</style>
