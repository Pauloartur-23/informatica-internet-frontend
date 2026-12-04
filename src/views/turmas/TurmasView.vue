<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '@/components/app/PageHeader.vue'
import ApiStatus from '@/components/app/ApiStatus.vue'
import UiButton from '@/components/kit/UiButton.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import TurmaCard from '@/components/turmas/TurmaCard.vue'
import CriarTurmaModal from '@/components/turmas/CriarTurmaModal.vue'
import EntrarTurmaModal from '@/components/turmas/EntrarTurmaModal.vue'
import { RouterLink } from 'vue-router'
import { useTurmasStore } from '@/stores/turmas'
import { atividadesApi, type Atividade } from '@/api/sala'
import { tipoLabel, turmaHue } from '@/composables/turma'
import { dateAndTime, relative } from '@/composables/format'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const turmas = useTurmasStore()
const auth = useAuthStore()
const criar = ref(route.query.nova === '1')
const entrar = ref(route.query.entrar === '1')
const prazos = ref<Atividade[]>([])
onMounted(async () => {
  turmas.carregar(true)
  try {
    const agora = new Date()
    prazos.value = (await atividadesApi.listar({ status: 'publicada' }))
      .filter((a) => a.prazo && a.tipo !== 'material' && new Date(a.prazo) > agora)
      .sort((a, b) => a.prazo!.localeCompare(b.prazo!))
      .slice(0, 6)
  } catch {
    // Sem prazos não é erro da página: a lista de turmas continua
  }
})
const corDa = (id: number) => {
  const t = turmas.lista.find((x) => x.id === id)
  return t ? turmaHue(t) : 255
}

const hoje = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())
const primeiroNome = computed(() => auth.displayName.split(' ')[0])
const secoes = computed(() => [
  { id: 'ensino', titulo: 'Turmas em que você dá aula', lista: turmas.ensino },
  { id: 'estudo', titulo: 'Turmas em que você estuda', lista: turmas.estudo },
].filter((s) => s.lista.length))
</script>

<template>
  <div class="page-turmas">
    <PageHeader :eyebrow="hoje" :title="`Olá, ${primeiroNome}`" description="Suas turmas, como professor e como aluno.">
      <UiButton label="Entrar com código" icon="key" @click="entrar = true" />
      <UiButton label="Criar turma" icon="plus" variant="primary" @click="criar = true" />
    </PageHeader>

    <ApiStatus :error="turmas.erro" @retry="turmas.carregar(true)" />

    <div v-if="turmas.carregando && !turmas.carregado" class="grid-turmas" aria-busy="true">
      <SkeletonBlock v-for="i in 3" :key="i" height="15rem" />
    </div>

    <section v-else-if="!turmas.lista.length && !turmas.erro" class="vazio" aria-labelledby="vazio-titulo">
      <h2 id="vazio-titulo" class="vazio-titulo">Nenhuma turma <em class="serif">ainda</em>.</h2>
      <div class="escolhas">
        <button type="button" class="escolha" @click="criar = true">
          <span class="label accent">Vou dar aula</span>
          <strong>Criar uma turma</strong>
          <span class="muted">Você recebe um código para passar aos alunos.</span>
          <AppIcon name="arrowRight" class="seta" />
        </button>
        <button type="button" class="escolha" @click="entrar = true">
          <span class="label accent">Vou estudar</span>
          <strong>Entrar com o código</strong>
          <span class="muted">Seis letras ou números que o professor passou.</span>
          <AppIcon name="arrowRight" class="seta" />
        </button>
      </div>
    </section>

    <section v-if="prazos.length" class="secao" aria-labelledby="sec-prazos">
      <h2 id="sec-prazos" class="label muted secao-titulo">Próximos prazos</h2>
      <ul role="list" class="prazos">
        <li v-for="a in prazos" :key="a.id">
          <RouterLink :to="`/turmas/${a.turma}/atividades/${a.id}`" class="prazo" :style="{ '--h': corDa(a.turma) }">
            <span class="label prazo-quando">{{ tipoLabel[a.tipo] }} · {{ relative(a.prazo!) }}</span>
            <strong class="prazo-titulo">{{ a.titulo }}</strong>
            <span class="muted small">{{ a.turma_nome }} · {{ dateAndTime(a.prazo!) }}</span>
          </RouterLink>
        </li>
      </ul>
    </section>

    <section v-for="s in secoes" :key="s.id" class="secao" :aria-labelledby="`sec-${s.id}`">
      <h2 :id="`sec-${s.id}`" class="label muted secao-titulo">{{ s.titulo }} <span class="num">({{ s.lista.length }})</span></h2>
      <div class="grid-turmas">
        <TurmaCard v-for="(t, i) in s.lista" :key="t.id" :turma="t" :index="i" />
      </div>
    </section>

    <CriarTurmaModal v-model="criar" />
    <EntrarTurmaModal v-model="entrar" />
  </div>
</template>

<style scoped>
@layer components {
  .page-turmas { display: grid; gap: var(--space-8); }
  .secao { display: grid; gap: var(--space-4); }
  .prazos { display: grid; gap: var(--space-3); grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr)); }
  .prazo {
    display: grid; gap: var(--space-1); block-size: 100%; padding: var(--space-4) var(--space-4) var(--space-4) calc(var(--space-4) + 4px);
    border: var(--line); border-radius: var(--radius-md); background: var(--color-surface); color: inherit; text-decoration: none;
    box-shadow: inset 4px 0 0 oklch(62% 0.14 var(--h)); transition: border-color var(--dur-fast) var(--ease-ui), translate var(--dur-base) var(--ease-soft);
  }
  .prazo-quando { color: oklch(76% 0.12 var(--h)); }
  .prazo-titulo { font-size: var(--text-md); }
  .small { font-size: var(--text-sm); }
  @media (hover: hover) { .prazo:hover { border-color: oklch(62% 0.14 var(--h)); translate: 0 -2px; } }
  .secao-titulo { padding-block-end: var(--space-2); border-block-end: var(--line); }
  .grid-turmas { display: grid; gap: var(--space-4); grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); }
  .vazio { display: grid; gap: var(--space-8); padding-block: var(--space-8); }
  .vazio-titulo { font-size: var(--text-2xl); letter-spacing: -0.04em; line-height: 0.95; }
  .vazio-titulo em { color: var(--color-accent-text); }
  .escolhas { display: grid; gap: var(--space-4); grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr)); }
  .escolha {
    position: relative; display: grid; gap: var(--space-2); justify-items: start; padding: var(--space-6);
    border: var(--line); border-radius: var(--radius-md); background: var(--color-surface); text-align: start;
    transition: border-color var(--dur-fast) var(--ease-ui);
  }
  .escolha strong { font: 700 var(--text-lg) / 1.1 var(--font-display); letter-spacing: -0.03em; }
  .seta { position: absolute; inset: var(--space-6) var(--space-6) auto auto; color: var(--color-text-muted); transition: translate var(--dur-base) var(--ease-soft), color var(--dur-fast) var(--ease-ui); }
  @media (hover: hover) {
    .escolha:hover { border-color: var(--color-accent); }
    .escolha:hover .seta { translate: 4px 0; color: var(--color-accent); }
  }
}
</style>
