<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { Turma } from '@/api/sala'
import TurmaCover from './TurmaCover.vue'
import AppIcon from '@/components/kit/AppIcon.vue'

defineProps<{ turma: Turma; index?: number }>()
</script>

<template>
  <!-- Todos os cartões têm a mesma altura: capa fixa, título em até 2 linhas, uma linha de professor e o rodapé sempre colado embaixo -->
  <article class="tcard">
    <TurmaCover :turma="turma" />
    <div class="body">
      <h3 class="title">
        <RouterLink :to="`/turmas/${turma.id}`" class="stretched">{{ turma.nome }}</RouterLink>
      </h3>
      <p class="prof">{{ turma.papel === 'professor' ? 'Você dá aula' : `Prof. ${turma.dono_nome || '—'}` }}<template v-if="turma.materia"> · {{ turma.materia }}</template></p>
      <p class="foot">
        <span class="alunos"><AppIcon name="users" />{{ turma.total_alunos }} {{ turma.total_alunos === 1 ? 'aluno' : 'alunos' }}</span>
        <span v-if="turma.papel === 'professor'" class="code" translate="no" :title="`Código da turma: ${turma.codigo}`">{{ turma.codigo }}</span>
        <span v-else class="papel">Aluno</span>
      </p>
    </div>
  </article>
</template>

<style scoped>
@layer components {
  .tcard {
    position: relative; display: grid; grid-template-rows: auto 1fr; block-size: 100%; min-inline-size: 0; overflow: hidden;
    border-radius: var(--radius-md); background: var(--color-surface);
    transition: translate var(--dur-base) var(--ease-soft), background-color var(--dur-fast) var(--ease-ui);
  }
  [data-theme="light"] .tcard { box-shadow: 0 1px 2px oklch(30% 0.02 260 / 0.06), 0 0 0 1px oklch(30% 0.02 260 / 0.05); }
  @media (hover: hover) {
    .tcard:hover { translate: 0 -3px; background: color-mix(in oklch, var(--color-surface) 92%, var(--color-text)); }
  }
  .tcard:focus-within { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  .tcard :deep(.cover) { aspect-ratio: 16 / 7; }
  .body { min-inline-size: 0; display: flex; flex-direction: column; gap: var(--space-1); padding: var(--space-4) var(--space-5, 1.25rem) var(--space-4); }
  .title {
    display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden;
    font-size: var(--text-lg); letter-spacing: -0.03em; line-height: 1.1;
  }
  .prof { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--color-text-muted); font-size: var(--text-sm); }
  .foot {
    display: flex; align-items: center; justify-content: space-between; gap: var(--space-3);
    margin-block-start: auto; padding-block-start: var(--space-4); color: var(--color-text-muted); font-size: var(--text-sm);
  }
  .alunos { display: inline-flex; align-items: center; gap: var(--space-2); }
  .alunos :deep(svg) { inline-size: 1.05rem; }
  .code, .papel { padding: 0.2rem 0.5rem; border-radius: var(--radius-sm); background: var(--color-surface-2); font: 600 var(--text-xs) / 1.3 var(--font-mono); letter-spacing: 0.06em; }
  .code { color: var(--color-text); }
  .papel { text-transform: uppercase; }
  .stretched { color: inherit; text-decoration: none; }
  .stretched::after { content: ""; position: absolute; inset: 0; }
  .stretched:focus-visible { outline: none; }
}
</style>
