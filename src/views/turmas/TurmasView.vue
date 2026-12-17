<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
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
import { ilustracaoBoasVindas } from '@/data/desenhos'

const route = useRoute()
const turmas = useTurmasStore()
const auth = useAuthStore()
const criar = ref(route.query.nova === '1')
const entrar = ref(route.query.entrar === '1')
watch(() => route.query.nova, (v) => { if (v === '1') criar.value = true })
const prazos = ref<Atividade[]>([])
onMounted(async () => {
  turmas.carregar(true)
  try {
    const agora = new Date()
    prazos.value = (await atividadesApi.listar({ status: 'publicada' }))
      .filter((a) => a.prazo && a.tipo !== 'material' && new Date(a.prazo) > agora)
      .sort((a, b) => a.prazo!.localeCompare(b.prazo!))
      .slice(0, 4)
  } catch {
    // Sem prazos não é erro da página: a lista de turmas continua
  }
})
const corDa = (id: number) => {
  const t = turmas.lista.find((x) => x.id === id)
  return t ? turmaHue(t) : 255
}

const desenho = ilustracaoBoasVindas
const primeiroNome = computed(() => auth.displayName.split(' ')[0])
const secoes = computed(() => [
  { id: 'ensino', titulo: 'Turmas em que você dá aula', lista: turmas.ensino },
  { id: 'estudo', titulo: 'Turmas em que você estuda', lista: turmas.estudo },
].filter((s) => s.lista.length))
</script>

<template>
  <div class="page-turmas">
    <header class="ola">
      <h1 class="ola-titulo">Olá, {{ primeiroNome }}!</h1>
      <p class="ola-texto">Acompanhe suas turmas, atividades e avisos em um só lugar.</p>
    </header>

    <!-- Boas-vindas: o mesmo azul com linhas do convite do site -->
    <section class="boas-vindas" aria-labelledby="bv-titulo">
      <div class="bv-texto">
        <h2 id="bv-titulo" class="bv-titulo">Bem-vindo(a) à Sala</h2>
        <p>Acesse suas turmas, entregue atividades, acompanhe prazos e fique por dentro dos avisos.</p>
      </div>
      <img class="bv-desenho" :src="desenho.src" :width="desenho.width" :height="desenho.height" alt="" decoding="async" />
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

    <div class="suas">
      <h2 class="suas-titulo">Suas turmas</h2>
      <div class="suas-acoes">
        <UiButton label="Entrar com código" icon="key" @click="entrar = true" />
        <UiButton label="Criar turma" icon="plus" variant="primary" @click="criar = true" />
      </div>
    </div>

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


    <section v-for="s in secoes" :key="s.id" class="secao" :aria-labelledby="`sec-${s.id}`">
      <h3 :id="`sec-${s.id}`" class="label muted secao-titulo">{{ s.titulo }} <span class="num">({{ s.lista.length }})</span></h3>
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
  .page-turmas { display: grid; gap: var(--space-8); max-inline-size: 90rem; }
  .ola { display: grid; gap: var(--space-2); }
  .ola-titulo { font-size: clamp(2rem, 1.4rem + 1.6vw, 2.8rem); letter-spacing: -0.04em; line-height: 1; }
  .ola-texto { color: var(--color-text-muted); font-size: var(--text-md); }

  .boas-vindas {
    position: relative; isolation: isolate; overflow: hidden;
    display: grid; align-items: center; gap: var(--space-4);
    padding: clamp(var(--space-6), 3vw, var(--space-12));
    border-radius: var(--radius-sm);
    background: linear-gradient(135deg, oklch(72% 0.18 250), oklch(56% 0.23 264));
    color: oklch(15% 0.04 264);
  }
  .boas-vindas::before {
    content: ""; position: absolute; inset: 0; z-index: -1; opacity: 0.35; pointer-events: none;
    background: repeating-linear-gradient(180deg, transparent 0 2.1rem, oklch(100% 0 0 / 0.35) 2.1rem calc(2.1rem + 1px));
    mask-image: linear-gradient(90deg, transparent 30%, #000);
  }
  .bv-texto { display: grid; gap: var(--space-3); max-inline-size: 34rem; }
  .bv-titulo { font-size: clamp(1.8rem, 1.2rem + 1.6vw, 2.6rem); letter-spacing: -0.04em; line-height: 1; }
  .bv-texto p { font-size: var(--text-md); color: oklch(20% 0.05 264 / 0.9); }
  .bv-desenho { inline-size: min(100%, 17rem); block-size: auto; justify-self: center; align-self: end; }
  @media (width >= 56rem) {
    .boas-vindas { grid-template-columns: minmax(0, 1fr) minmax(0, 17rem); min-block-size: 13rem; padding-block: var(--space-6) 0; }
    .bv-desenho { margin-block-start: calc(var(--space-6) * -0.5); }
    .bv-texto { padding-block-end: var(--space-6); }
  }

  .suas { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); flex-wrap: wrap; margin-block-end: calc(var(--space-4) * -1); }
  .suas-titulo { font-size: var(--text-xl); letter-spacing: -0.03em; }
  .suas-acoes { display: flex; gap: var(--space-2); flex-wrap: wrap; }
  .secao { display: grid; gap: var(--space-4); }
  .prazos { display: grid; gap: var(--space-3); grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr)); }
  .prazo {
    display: grid; gap: var(--space-1); block-size: 100%; padding: var(--space-4) var(--space-4) var(--space-4) calc(var(--space-4) + 4px);
    border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); color: inherit; text-decoration: none;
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
    border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); text-align: start;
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
