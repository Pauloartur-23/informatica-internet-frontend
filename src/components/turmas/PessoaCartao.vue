<script setup lang="ts">
/** Cartão de uma pessoa da turma: foto grande (abre ampliada), papel, sobre, contato e, para o professor, os números do aluno. */
import { ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import UiModal from '@/components/kit/UiModal.vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import { turmasApi, type ResumoPessoa } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { dateShort, number } from '@/composables/format'

const props = defineProps<{ turmaId: number; usuarioId: number | null; souEu?: boolean }>()
const aberto = defineModel<boolean>({ default: false })
const pessoa = ref<ResumoPessoa | null>(null)
const erro = ref('')
const fotoGrande = ref(false)

watch(() => [aberto.value, props.usuarioId] as const, async ([a, id]) => {
  if (!a || !id) return
  pessoa.value = null
  erro.value = ''
  try {
    pessoa.value = await turmasApi.resumoPessoa(props.turmaId, id)
  } catch (e) {
    erro.value = errorMessage(e)
  }
}, { immediate: true })
const papel = (p: ResumoPessoa) => (p.dono ? 'Criou a turma' : p.papel === 'professor' ? 'Professor' : 'Aluno')
</script>

<template>
  <UiModal v-model="aberto" :title="pessoa?.nome ?? 'Pessoa da turma'" size="sm" class="pc-modal">
    <p v-if="erro" class="muted">{{ erro }}</p>
    <div v-else-if="!pessoa" class="pc-carregando"><SkeletonBlock height="7rem" /><SkeletonBlock height="3rem" /></div>
    <article v-else class="pc">
      <div class="pc-capa" :style="pessoa.capa ? { backgroundImage: `url(${pessoa.capa})` } : undefined" aria-hidden="true" />
      <button type="button" class="pc-foto" :aria-label="`Ver a foto de ${pessoa.nome} maior`" :disabled="!pessoa.foto" @click="fotoGrande = true">
        <UserAvatar :name="pessoa.nome" :foto="pessoa.foto" size="xl" />
      </button>
      <div class="pc-quem">
        <span class="pc-papel" :data-prof="pessoa.papel === 'professor' || undefined">{{ papel(pessoa) }}</span>
        <p v-if="pessoa.bio" class="pc-bio">{{ pessoa.bio }}</p>
      </div>
      <ul role="list" class="pc-dados">
        <li v-if="pessoa.email"><AppIcon name="mail" /><a :href="`mailto:${pessoa.email}`">{{ pessoa.email }}</a></li>
        <li><AppIcon name="calendar" />Na turma desde {{ dateShort(pessoa.entrou_em) }}</li>
        <li><AppIcon name="chats" />{{ pessoa.mensagens }} {{ pessoa.mensagens === 1 ? 'mensagem' : 'mensagens' }} no grupo</li>
      </ul>
      <dl v-if="pessoa.numeros" class="pc-numeros">
        <div><dt>Entregues</dt><dd class="num">{{ pessoa.numeros.entregues }}<small>/{{ pessoa.numeros.atividades }}</small></dd></div>
        <div><dt>Média</dt><dd class="num">{{ pessoa.numeros.media === null ? '—' : number(pessoa.numeros.media) }}</dd></div>
        <div><dt>Atrasadas</dt><dd class="num">{{ pessoa.numeros.atrasadas }}</dd></div>
        <div v-if="pessoa.numeros.anuladas"><dt>Provas anuladas</dt><dd class="num pc-perigo">{{ pessoa.numeros.anuladas }}</dd></div>
      </dl>
      <RouterLink :to="`/turmas/${turmaId}/grupo`" class="pc-grupo" @click="aberto = false"><AppIcon name="chat" /> Abrir o grupo da turma</RouterLink>
    </article>

    <Teleport to="body">
      <div v-if="fotoGrande && pessoa?.foto" class="pc-tela" role="dialog" aria-modal="true" :aria-label="`Foto de ${pessoa.nome}`" @click="fotoGrande = false" @keydown.esc="fotoGrande = false">
        <img :src="pessoa.foto" :alt="`Foto de ${pessoa.nome}`" />
        <button type="button" class="pc-fechar" aria-label="Fechar" autofocus @click="fotoGrande = false"><AppIcon name="x" /></button>
      </div>
    </Teleport>
  </UiModal>
</template>

<style scoped>
@layer components {
  .pc-carregando { display: grid; gap: var(--space-3); }
  .pc { display: grid; justify-items: center; gap: var(--space-4); text-align: center; }
  .pc-capa {
    inline-size: calc(100% + 2 * var(--space-6)); block-size: 6.5rem; margin: 0 calc(var(--space-6) * -1) -4.2rem;
    background: linear-gradient(125deg, color-mix(in oklch, var(--color-accent) 55%, var(--color-surface)), var(--color-surface-2)) center / cover;
  }
  .pc-foto { position: relative; border-radius: 50%; box-shadow: 0 0 0 4px var(--color-surface); transition: scale 0.35s cubic-bezier(0.34, 1.5, 0.5, 1); }
  .pc-foto:not(:disabled) { cursor: zoom-in; }
  @media (hover: hover) { .pc-foto:not(:disabled):hover { scale: 1.05; } }
  .pc-foto :deep(.avatar) { inline-size: 7rem; font-size: 2.3rem; }
  .pc-quem { display: grid; justify-items: center; gap: var(--space-2); }
  .pc-papel { padding: 0.25rem 0.7rem; border-radius: var(--radius-full); background: var(--color-surface-2); color: var(--color-text-muted); font: 600 var(--text-xs) / 1.3 var(--font-mono); letter-spacing: 0.06em; text-transform: uppercase; }
  .pc-papel[data-prof] { background: color-mix(in oklch, var(--color-accent) 22%, transparent); color: var(--color-accent-text); }
  .pc-bio { max-inline-size: 26rem; color: var(--color-text-muted); }
  .pc-dados { display: grid; gap: var(--space-2); justify-self: stretch; padding: var(--space-3) var(--space-4); border-radius: var(--radius-md); background: var(--color-surface-2); text-align: start; font-size: var(--text-sm); }
  .pc-dados li { display: flex; align-items: center; gap: var(--space-3); min-inline-size: 0; overflow-wrap: anywhere; }
  .pc-dados :deep(svg) { flex: none; inline-size: 1.05rem; color: var(--color-text-muted); }
  .pc-dados a { color: var(--color-accent-text); }
  .pc-numeros { display: grid; grid-template-columns: repeat(auto-fit, minmax(5.5rem, 1fr)); gap: var(--space-2); justify-self: stretch; }
  .pc-numeros div { display: grid; gap: 2px; padding: var(--space-3) var(--space-2); border-radius: var(--radius-md); background: var(--color-surface-2); }
  .pc-numeros dt { color: var(--color-text-muted); font: 500 0.66rem / 1.2 var(--font-mono); letter-spacing: 0.06em; text-transform: uppercase; }
  .pc-numeros dd { font: 700 var(--text-xl) / 1 var(--font-display); }
  .pc-numeros small { color: var(--color-text-muted); font-size: var(--text-sm); }
  .pc-perigo { color: var(--color-danger); }
  .pc-grupo { display: inline-flex; align-items: center; gap: var(--space-2); color: var(--color-accent-text); font-weight: 600; font-size: var(--text-sm); text-decoration: none; }
  .pc-grupo :deep(svg) { inline-size: 1.05rem; }
  .pc-tela { position: fixed; inset: 0; z-index: 1300; display: grid; place-items: center; padding: var(--space-6); background: oklch(8% 0.01 265 / 0.92); cursor: zoom-out; }
  .pc-tela img { max-inline-size: min(36rem, 92vw); max-block-size: 86dvh; border-radius: var(--radius-md); object-fit: contain; }
  .pc-fechar { position: absolute; inset: var(--space-4) var(--space-4) auto auto; display: grid; place-items: center; inline-size: 2.75rem; aspect-ratio: 1; border-radius: 50%; color: white; background: oklch(100% 0 0 / 0.12); }
}
</style>
