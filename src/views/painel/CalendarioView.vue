<script setup lang="ts">
/** Calendário do mês com os prazos de tarefas e provas e as aulas ao vivo de todas as turmas. */
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import PaginaTopo from '@/components/app/PaginaTopo.vue'
import ApiStatus from '@/components/app/ApiStatus.vue'
import UiButton from '@/components/kit/UiButton.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import { atividadesApi, type Atividade } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { useTurmasStore } from '@/stores/turmas'
import { tipoLabel, turmaHue, nomeAtividade } from '@/composables/turma'
import { clock } from '@/composables/format'
import { useToast } from '@/composables/useToast'
import './painel.css'

const turmas = useTurmasStore()
const atividades = ref<Atividade[]>([])
const carregando = ref(true)
const erro = ref('')
async function carregar() {
  carregando.value = true
  erro.value = ''
  try {
    turmas.carregar()
    // Aula ao vivo entra no dia e hora em que começa; o resto, pelo prazo.
    atividades.value = (await atividadesApi.listar({ status: 'publicada' })).flatMap((a) => {
      if (a.formato === 'aula_ao_vivo' && a.inicio_em) return [{ ...a, prazo: a.inicio_em }]
      return a.prazo && a.tipo !== 'material' ? [a] : []
    })
  } catch (e) {
    erro.value = errorMessage(e)
  } finally {
    carregando.value = false
  }
}
onMounted(carregar)

const hoje = new Date()
const mes = ref(new Date(hoje.getFullYear(), hoje.getMonth(), 1))
const nomeMes = computed(() => {
  const t = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(mes.value)
  return t.charAt(0).toUpperCase() + t.slice(1)
})
const semana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
function mudar(n: number) {
  mes.value = new Date(mes.value.getFullYear(), mes.value.getMonth() + n, 1)
}
function irHoje() {
  mes.value = new Date(hoje.getFullYear(), hoje.getMonth(), 1)
}
const chave = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
const porDia = computed(() => {
  const m = new Map<string, Atividade[]>()
  for (const a of atividades.value) {
    const k = chave(new Date(a.prazo!))
    m.set(k, [...(m.get(k) ?? []), a])
  }
  return m
})
const dias = computed(() => {
  const ini = new Date(mes.value)
  ini.setDate(1 - ini.getDay())
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + i)
    return { d, fora: d.getMonth() !== mes.value.getMonth(), hoje: chave(d) === chave(hoje), itens: porDia.value.get(chave(d)) ?? [] }
  })
})
/** Lista do mês, usada no celular no lugar da grade. */
const doMes = computed(() =>
  atividades.value
    .filter((a) => { const d = new Date(a.prazo!); return d.getMonth() === mes.value.getMonth() && d.getFullYear() === mes.value.getFullYear() })
    .sort((a, b) => a.prazo!.localeCompare(b.prazo!)),
)
const cor = (id: number) => { const t = turmas.lista.find((x) => x.id === id); return t ? turmaHue(t) : 255 }
/* Arrastar prazo: só nas turmas em que você é professor. Mantém o horário, muda o dia. */
const { show } = useToast()
const podeMover = (a: Atividade) => a.formato !== 'aula_ao_vivo' && turmas.lista.find((t) => t.id === a.turma)?.papel === 'professor'
const arrastando = ref<number | null>(null)
const alvo = ref('')
function pegar(e: DragEvent, a: Atividade) {
  if (!podeMover(a)) return e.preventDefault()
  arrastando.value = a.id
  e.dataTransfer?.setData('text/plain', String(a.id))
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
}
function soltarSobre(e: DragEvent, d: Date) {
  if (arrastando.value === null) return
  e.preventDefault()
  alvo.value = chave(d)
}
async function mover(id: number, prazo: string) {
  const a = atividades.value.find((x) => x.id === id)
  if (!a) return
  const antes = a.prazo
  a.prazo = prazo
  try {
    await atividadesApi.atualizar(id, { prazo })
    return antes
  } catch (e) {
    a.prazo = antes
    show(errorMessage(e), 'error')
  }
}
async function soltar(d: Date) {
  const id = arrastando.value
  arrastando.value = null
  alvo.value = ''
  const a = atividades.value.find((x) => x.id === id)
  if (!a || id === null) return
  const velho = new Date(a.prazo!)
  if (chave(velho) === chave(d)) return
  const novo = new Date(d.getFullYear(), d.getMonth(), d.getDate(), velho.getHours(), velho.getMinutes())
  const antes = await mover(id, novo.toISOString())
  if (antes) {
    const dia = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(novo)
    show(`Prazo de “${a.titulo}” movido para ${dia}.`, 'success', 6000, { label: 'Desfazer', run: () => mover(id, antes) })
  }
}
function largar() { arrastando.value = null; alvo.value = '' }
const diaCurto = (iso: string) => new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit' }).format(new Date(iso)).replace('.', '')
</script>

<template>
  <div class="painel">
    <PaginaTopo title="Calendário" text="Os prazos de tarefas e provas de todas as suas turmas. Nas turmas em que você é professor, arraste um prazo para outro dia." />

    <div class="barra">
      <div class="nav-mes">
        <button type="button" class="seta" aria-label="Mês anterior" @click="mudar(-1)"><AppIcon name="chevronLeft" /></button>
        <button type="button" class="seta" aria-label="Próximo mês" @click="mudar(1)"><AppIcon name="chevronRight" /></button>
        <h2 class="mes" aria-live="polite">{{ nomeMes }}</h2>
      </div>
      <UiButton label="Hoje" icon="calendar" size="sm" @click="irHoje" />
    </div>

    <ApiStatus :error="erro" @retry="carregar" />
    <SkeletonBlock v-if="carregando" height="32rem" />
    <template v-else>
      <div class="grade painel-caixa" role="grid" :aria-label="nomeMes">
        <div v-for="s in semana" :key="s" class="cab" role="columnheader">{{ s }}</div>
        <div
          v-for="(c, i) in dias" :key="i" class="dia" role="gridcell"
          :data-fora="c.fora || undefined" :data-hoje="c.hoje || undefined" :data-alvo="alvo === chave(c.d) || undefined"
          @dragover="soltarSobre($event, c.d)" @drop.prevent="soltar(c.d)"
        >
          <span class="num-dia">{{ c.d.getDate() }}</span>
          <RouterLink v-for="a in c.itens.slice(0, 3)" :key="a.id" :to="`/turmas/${a.turma}/atividades/${a.id}`" class="evento" :style="{ '--h': cor(a.turma) }"
            :title="podeMover(a) ? `${a.titulo} · ${a.turma_nome} (arraste para mudar o prazo)` : `${a.titulo} · ${a.turma_nome}`"
            :draggable="podeMover(a)" :data-movel="podeMover(a) || undefined" :data-arrastando="arrastando === a.id || undefined"
            @dragstart="pegar($event, a)" @dragend="largar">
            <span class="hora">{{ clock(a.prazo!) }}</span> {{ a.titulo }}
          </RouterLink>
          <span v-if="c.itens.length > 3" class="mais">+{{ c.itens.length - 3 }}</span>
        </div>
      </div>

      <ul v-if="doMes.length" role="list" class="agenda">
        <li v-for="a in doMes" :key="a.id">
          <RouterLink :to="`/turmas/${a.turma}/atividades/${a.id}`" class="agenda-item painel-caixa" :style="{ '--h': cor(a.turma) }">
            <span class="agenda-dia">{{ diaCurto(a.prazo!) }}</span>
            <span class="agenda-texto"><strong>{{ a.titulo }}</strong><span>{{ nomeAtividade(a) }} · {{ a.turma_nome }} · {{ clock(a.prazo!) }}</span></span>
          </RouterLink>
        </li>
      </ul>
      <p v-else class="sem">Nenhum prazo em {{ nomeMes }}.</p>
    </template>
  </div>
</template>

<style scoped>
@layer components {
  .barra { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); margin-block-end: calc(var(--space-4) * -1); }
  .nav-mes { display: flex; align-items: center; gap: var(--space-2); }
  .seta { display: grid; place-items: center; inline-size: 2.5rem; aspect-ratio: 1; border: var(--line); border-radius: var(--radius-sm); color: var(--color-text-muted); }
  @media (hover: hover) { .seta:hover { border-color: var(--color-accent); color: var(--color-accent-text); } }
  .mes { margin-inline-start: var(--space-2); font-size: var(--text-lg); letter-spacing: -0.02em; }
  .grade { display: none; overflow: hidden; }
  .cab { padding: var(--space-2) var(--space-3); border-block-end: var(--line); color: var(--color-text-muted); font: 500 var(--text-xs) / 1.3 var(--font-mono); letter-spacing: var(--tracking-label); text-transform: uppercase; }
  .dia { display: grid; align-content: start; gap: 3px; min-block-size: 6.5rem; padding: var(--space-2); border-inline-end: var(--line); border-block-end: var(--line); }
  .dia:nth-child(7n) { border-inline-end: 0; }
  .dia:nth-last-child(-n + 7) { border-block-end: 0; }
  .dia[data-fora] { background: color-mix(in srgb, var(--color-text) 3%, transparent); }
  .dia[data-fora] .num-dia { opacity: 0.4; }
  .num-dia { justify-self: start; display: grid; place-items: center; min-inline-size: 1.7rem; block-size: 1.7rem; padding-inline: 0.3rem; border-radius: var(--radius-sm); font: 600 var(--text-sm) / 1 var(--font-mono); }
  .dia[data-hoje] .num-dia { background: var(--color-accent); color: var(--color-on-accent); }
  .evento {
    display: block; overflow: hidden; padding: 2px var(--space-2); border-radius: 3px; white-space: nowrap; text-overflow: ellipsis;
    background: oklch(62% 0.14 var(--h) / 0.18); box-shadow: inset 3px 0 0 oklch(62% 0.14 var(--h)); color: var(--color-text); font-size: var(--text-xs); text-decoration: none;
  }
  @media (hover: hover) { .evento:hover { background: oklch(62% 0.14 var(--h) / 0.3); } }
  .evento[data-movel] { cursor: grab; }
  .evento[data-arrastando] { opacity: 0.45; }
  .dia[data-alvo] { background: color-mix(in srgb, var(--color-accent) 12%, transparent); box-shadow: inset 0 0 0 2px var(--color-accent); }
  .hora { font-family: var(--font-mono); opacity: 0.75; }
  .mais { color: var(--color-text-muted); font-size: var(--text-xs); padding-inline: var(--space-2); }
  .agenda { display: grid; gap: var(--space-2); }
  .agenda-item { display: flex; align-items: center; gap: var(--space-4); padding: var(--space-3) var(--space-4); color: inherit; text-decoration: none; box-shadow: inset 4px 0 0 oklch(62% 0.14 var(--h)); }
  .agenda-dia { flex: none; inline-size: 4.5rem; font: 600 var(--text-sm) / 1.2 var(--font-mono); text-transform: capitalize; color: var(--color-accent-text); }
  .agenda-texto { display: grid; min-inline-size: 0; }
  .agenda-texto span { color: var(--color-text-muted); font-size: var(--text-sm); }
  .sem { color: var(--color-text-muted); }
  @media (width >= 48rem) {
    .grade { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
    .agenda, .sem { display: none; }
  }
}
</style>
