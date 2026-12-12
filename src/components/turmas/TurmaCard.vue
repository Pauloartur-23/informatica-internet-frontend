<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { Turma } from '@/api/sala'
import TurmaCover from './TurmaCover.vue'
import AppIcon from '@/components/kit/AppIcon.vue'

defineProps<{ turma: Turma; index?: number }>()
</script>

<template>
  <article class="tcard">
    <TurmaCover :turma="turma" />
    <div class="body">
      <h3 class="title">
        <RouterLink :to="`/turmas/${turma.id}`" class="stretched">{{ turma.nome }}</RouterLink>
      </h3>
      <p class="prof">{{ turma.papel === 'professor' ? 'Você dá aula' : `Prof. ${turma.dono_nome || '—'}` }}<template v-if="turma.materia"> · {{ turma.materia }}</template></p>
      <p class="foot">
        <span class="alunos"><AppIcon name="users" />{{ turma.total_alunos }} {{ turma.total_alunos === 1 ? 'aluno' : 'alunos' }}</span>
        <span v-if="turma.papel === 'professor'" class="code" translate="no">{{ turma.codigo }}</span>
      </p>
    </div>
  </article>
</template>

<style scoped>
@layer components {
  .tcard {
    position: relative; display: grid; grid-template-rows: auto 1fr; overflow: hidden;
    border: var(--line); border-radius: var(--radius-lg); background: var(--color-surface);
    box-shadow: 0 10px 24px -18px oklch(0% 0 0 / 0.5);
    transition: border-color var(--dur-fast) var(--ease-ui), translate 0.35s cubic-bezier(0.34, 1.5, 0.5, 1), box-shadow 0.35s var(--ease-soft);
  }
  @media (hover: hover) {
    .tcard:hover { border-color: color-mix(in oklch, var(--color-accent) 60%, transparent); translate: 0 -3px; box-shadow: 0 22px 34px -20px color-mix(in srgb, var(--color-accent) 55%, transparent); }
  }
  .tcard:focus-within { border-color: var(--color-accent); }
  .body { display: grid; align-content: start; gap: var(--space-1); padding: var(--space-4) var(--space-5, 1.25rem); }
  /* Capa mais baixa, como uma faixa colorida */
  .tcard :deep(.cover) { aspect-ratio: 16 / 6; }
  .prof { color: var(--color-text-muted); font-size: var(--text-sm); }
  .alunos { display: inline-flex; align-items: center; gap: var(--space-2); }
  .alunos :deep(svg) { inline-size: 1.1rem; }
  .title { font-size: var(--text-lg); letter-spacing: -0.03em; line-height: 1.1; }
  .stretched { color: inherit; text-decoration: none; }
  .stretched::after { content: ""; position: absolute; inset: 0; }
  .stretched:focus-visible { outline: none; }
  .foot { display: flex; justify-content: space-between; gap: var(--space-3); margin-block-start: var(--space-2); padding-block-start: var(--space-3); border-block-start: var(--line); color: var(--color-text-muted); font-size: var(--text-sm); }
  .code { font-family: var(--font-mono); letter-spacing: 0.06em; color: var(--color-accent-text); }
}
</style>
