<script setup lang="ts">
/** Todas as turmas do usuário, com filtro por papel e as ações de criar e entrar. */
import { computed, onMounted, ref } from 'vue'
import PaginaTopo from '@/components/app/PaginaTopo.vue'
import ApiStatus from '@/components/app/ApiStatus.vue'
import UiButton from '@/components/kit/UiButton.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import EmptyState from '@/components/kit/EmptyState.vue'
import TurmaCard from '@/components/turmas/TurmaCard.vue'
import CriarTurmaModal from '@/components/turmas/CriarTurmaModal.vue'
import EntrarTurmaModal from '@/components/turmas/EntrarTurmaModal.vue'
import { useTurmasStore } from '@/stores/turmas'
import './painel.css'

const turmas = useTurmasStore()
onMounted(() => turmas.carregar(true))
const criar = ref(false)
const entrar = ref(false)
type Filtro = 'todas' | 'ensino' | 'estudo'
const filtro = ref<Filtro>('todas')
const filtros = computed(() => [
  { id: 'todas' as const, label: 'Todas', n: turmas.lista.length },
  { id: 'ensino' as const, label: 'Dou aula', n: turmas.ensino.length },
  { id: 'estudo' as const, label: 'Estudo', n: turmas.estudo.length },
])
const visiveis = computed(() => (filtro.value === 'todas' ? turmas.lista : filtro.value === 'ensino' ? turmas.ensino : turmas.estudo))
</script>

<template>
  <div class="painel">
    <PaginaTopo title="Turmas" text="Todas as turmas em que você dá aula ou estuda.">
      <UiButton label="Entrar com código" icon="key" @click="entrar = true" />
      <UiButton label="Criar turma" icon="plus" variant="primary" @click="criar = true" />
    </PaginaTopo>

    <div class="painel-filtros" role="group" aria-label="Filtrar turmas">
      <button v-for="f in filtros" :key="f.id" type="button" class="painel-filtro" :aria-pressed="filtro === f.id" @click="filtro = f.id">
        {{ f.label }} <span class="n">{{ f.n }}</span>
      </button>
    </div>

    <ApiStatus :error="turmas.erro" @retry="turmas.carregar(true)" />
    <div v-if="turmas.carregando && !turmas.carregado" class="painel-grade" aria-busy="true">
      <SkeletonBlock v-for="i in 3" :key="i" height="15rem" />
    </div>
    <div v-else-if="visiveis.length" class="painel-grade">
      <TurmaCard v-for="(t, i) in visiveis" :key="t.id" :turma="t" :index="i" />
    </div>
    <EmptyState v-else-if="!turmas.erro" icon="users" title="Nenhuma turma aqui" text="Crie uma turma ou entre com o código que o professor passou.">
      <UiButton label="Entrar com código" icon="key" @click="entrar = true" />
    </EmptyState>

    <CriarTurmaModal v-model="criar" />
    <EntrarTurmaModal v-model="entrar" />
  </div>
</template>
