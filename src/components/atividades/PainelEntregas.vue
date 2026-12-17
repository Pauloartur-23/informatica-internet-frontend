<script setup lang="ts">
/** Lado do professor: quem entregou, o que falta corrigir, a correção de cada aluno e a liberação do resultado. */
import { computed, onMounted, ref } from 'vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import UiButton from '@/components/kit/UiButton.vue'
import UiBadge from '@/components/kit/UiBadge.vue'
import UiDrawer from '@/components/kit/UiDrawer.vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import EmptyState from '@/components/kit/EmptyState.vue'
import ApiStatus from '@/components/app/ApiStatus.vue'
import BlocoView from '@/components/blocos/BlocoView.vue'
import { arquivosApi, atividadesApi, entregasApi, turmasApi, type Arquivo, type Atividade, type Entrega, type Matricula } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { MODOS, numerarQuestoes, urlSegura } from '@/composables/blocos'
import { bytes, dateAndTime, number } from '@/composables/format'
import { useToast } from '@/composables/useToast'

const props = defineProps<{ atividade: Atividade }>()
const emit = defineEmits<{ atualizada: [a: Partial<Atividade>] }>()
const toast = useToast()

const alunos = ref<Matricula[]>([])
const entregas = ref<Entrega[]>([])
const carregando = ref(true)
const erro = ref('')

async function carregar() {
  carregando.value = true
  erro.value = ''
  try {
    const [p, e] = await Promise.all([turmasApi.pessoas(props.atividade.turma), atividadesApi.entregas(props.atividade.id)])
    alunos.value = p.filter((m) => m.papel === 'aluno')
    entregas.value = e
  } catch (e) {
    erro.value = errorMessage(e)
  } finally {
    carregando.value = false
  }
}
onMounted(carregar)

type Situacao = 'pendente' | 'fazendo' | 'corrigir' | 'corrigida'
const linhas = computed(() =>
  alunos.value
    .map((m) => {
      const doAluno = entregas.value.filter((e) => e.aluno?.id === m.usuario.id).sort((a, b) => b.tentativa - a.tentativa)
      const ultima = doAluno[0] ?? null
      const situacao: Situacao = !ultima ? 'pendente' : ultima.status === 'em_andamento' ? 'fazendo' : ultima.status === 'enviada' ? 'corrigir' : 'corrigida'
      return { aluno: m.usuario, ultima, tentativas: doAluno.length, situacao }
    })
    .sort((a, b) => ordem[a.situacao] - ordem[b.situacao] || (a.aluno.name ?? '').localeCompare(b.aluno.name ?? '')),
)
const ordem: Record<Situacao, number> = { corrigir: 0, fazendo: 1, corrigida: 2, pendente: 3 }
const rotulo: Record<Situacao, { t: string; tone: 'neutral' | 'accent' | 'success' | 'warning' | 'info' }> = {
  pendente: { t: 'Não entregou', tone: 'neutral' },
  fazendo: { t: 'Fazendo', tone: 'info' },
  corrigir: { t: 'Para corrigir', tone: 'warning' },
  corrigida: { t: 'Corrigida', tone: 'success' },
}
const contagem = computed(() => {
  const c = { pendente: 0, fazendo: 0, corrigir: 0, corrigida: 0 }
  for (const l of linhas.value) c[l.situacao]++
  return c
})
const media = computed(() => {
  const notas = linhas.value.map((l) => (l.ultima?.nota != null ? Number(l.ultima.nota) : null)).filter((n): n is number => n !== null)
  return notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null
})

// Resultado
const liberando = ref(false)
async function liberar(v: boolean) {
  liberando.value = true
  try {
    const r = await atividadesApi.liberarResultado(props.atividade.id, v)
    emit('atualizada', { resultado_liberado: r.resultado_liberado })
    toast.show(v ? 'Os alunos já podem ver a nota.' : 'Resultado escondido de novo.')
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  } finally {
    liberando.value = false
  }
}

// Correção
const aberta = ref<Entrega | null>(null)
const gaveta = ref(false)
const anexos = ref<Arquivo[]>([])
const nota = ref<string>('')
const comentario = ref('')
const pontosQ = ref<Record<string, string>>({})
const comentQ = ref<Record<string, string>>({})
const escolhas = ref<Record<string, number>>({})
type ItemCorrecao = { acertou: boolean | null; pontos: string | null; comentario?: string }
const itensCorrecao = (c: Entrega['correcao']) => Object.entries(c ?? {}).filter(([k]) => !k.startsWith('_')) as [string, ItemCorrecao][]
const rubrica = computed(() => props.atividade.rubrica ?? [])
const notaRubrica = computed(() => {
  if (!rubrica.value.length || rubrica.value.some((_c, i) => escolhas.value[i] === undefined)) return null
  return Math.round(rubrica.value.reduce((s, c, i) => s + Number(c.niveis[escolhas.value[i]!]?.pontos ?? 0), 0) * 100) / 100
})
const salvando = ref(false)
const questoes = computed(() => props.atividade.blocos.filter((b) => b.tipo === 'question'))
const numeros = computed(() => numerarQuestoes(props.atividade.blocos))
const manual = (modo: unknown) => !MODOS.find((m) => m.id === modo)?.automatica

async function abrir(e: Entrega) {
  aberta.value = e
  gaveta.value = true
  const soAbertas = questoes.value.every((q) => manual((q.dados as Record<string, unknown>).modo))
  nota.value = e.nota ?? (soAbertas ? '' : e.nota_automatica ?? '')
  comentario.value = e.comentario ?? ''
  pontosQ.value = Object.fromEntries(itensCorrecao(e.correcao).map(([k, v]) => [k, v.pontos ?? '']))
  comentQ.value = Object.fromEntries(itensCorrecao(e.correcao).map(([k, v]) => [k, v.comentario ?? '']))
  escolhas.value = { ...(e.correcao?._rubrica ?? {}) }
  anexos.value = []
  try {
    anexos.value = await arquivosApi.listar({ entrega: e.id })
  } catch {
    /* sem anexos */
  }
}
/** Soma das questões (automáticas + o que o professor deu nas abertas), já na escala da atividade. */
const notaSugerida = computed(() => {
  if (!aberta.value || !questoes.value.length) return null
  let total = 0
  let ganhos = 0
  for (const q of questoes.value) {
    const valor = Number((q.dados as Record<string, unknown>).pontos ?? 1)
    total += valor
    const bruto = pontosQ.value[String(q.id)]
    if (manual((q.dados as Record<string, unknown>).modo) && (bruto === undefined || bruto === '')) return null
    const p = Number(bruto ?? 0)
    ganhos += Number.isFinite(p) ? Math.min(p, valor) : 0
  }
  if (!total) return null
  const escala = props.atividade.pontos != null ? Number(props.atividade.pontos) : total
  return Math.round((ganhos / total) * escala * 100) / 100
})

async function devolver() {
  if (!aberta.value) return
  salvando.value = true
  try {
    const correcao: NonNullable<Entrega['correcao']> = { ...(aberta.value.correcao ?? {}) }
    for (const q of questoes.value) {
      const id = String(q.id)
      const extra = comentQ.value[id]?.trim() ? { comentario: comentQ.value[id]!.trim() } : {}
      if (!manual((q.dados as Record<string, unknown>).modo)) {
        const atual = (correcao[id] ?? { acertou: null, pontos: null }) as ItemCorrecao
        const { comentario: _c, ...semComentario } = atual
        correcao[id] = { ...semComentario, ...extra }
        continue
      }
      const p = pontosQ.value[id]
      const valor = Number((q.dados as Record<string, unknown>).pontos ?? 1)
      correcao[id] = p === '' || p === undefined ? { acertou: null, pontos: null, ...extra } : { acertou: Number(p) >= valor, pontos: String(p), ...extra }
    }
    if (rubrica.value.length) (correcao as Record<string, unknown>)._rubrica = { ...escolhas.value }
    const atualizada = await entregasApi.corrigir(aberta.value.id, { nota: nota.value === '' ? null : nota.value, comentario: comentario.value, correcao })
    entregas.value = entregas.value.map((e) => (e.id === atualizada.id ? atualizada : e))
    gaveta.value = false
    toast.show('Correção devolvida ao aluno.')
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  } finally {
    salvando.value = false
  }
}
import ComentariosLista from '@/components/comentarios/ComentariosLista.vue'
</script>

<template>
  <div class="painel-entregas">
    <ApiStatus :error="erro" @retry="carregar" />

    <div class="resumo">
      <div class="numeros">
        <p><span class="n num">{{ contagem.corrigir }}</span><span class="label muted">para corrigir</span></p>
        <p><span class="n num">{{ contagem.corrigida }}</span><span class="label muted">corrigidas</span></p>
        <p><span class="n num">{{ contagem.pendente + contagem.fazendo }}</span><span class="label muted">faltam</span></p>
        <p v-if="media !== null"><span class="n num">{{ number(Math.round(media * 10) / 10) }}</span><span class="label muted">média</span></p>
      </div>
      <div v-if="atividade.mostrar_resultado !== 'imediato'" class="liberar">
        <span class="muted">
          {{ atividade.resultado_liberado ? 'Os alunos já veem a nota.' : atividade.mostrar_resultado === 'apos_prazo' ? 'A nota aparece quando o prazo acabar.' : 'A nota só aparece quando você liberar.' }}
        </span>
        <UiButton
          :label="atividade.resultado_liberado ? 'Esconder resultado' : 'Liberar resultado agora'" :icon="atividade.resultado_liberado ? 'lock' : 'eye'"
          :variant="atividade.resultado_liberado ? 'ghost' : 'primary'" size="sm" :loading="liberando" @click="liberar(!atividade.resultado_liberado)"
        />
      </div>
    </div>

    <div v-if="carregando" class="lista"><SkeletonBlock v-for="i in 4" :key="i" height="3.75rem" /></div>
    <EmptyState v-else-if="!linhas.length" icon="users" title="Nenhum aluno na turma ainda" text="Passe o código da turma para eles entrarem." compact />
    <ul v-else class="lista" role="list">
      <li v-for="l in linhas" :key="l.aluno.id">
        <component :is="l.ultima ? 'button' : 'div'" :type="l.ultima ? 'button' : undefined" class="linha" :data-situacao="l.situacao" @click="l.ultima && abrir(l.ultima)">
          <UserAvatar :name="l.aluno.name || l.aluno.email" :foto="l.aluno.foto" size="sm" />
          <span class="quem">
            <strong>{{ l.aluno.name || l.aluno.email }}</strong>
            <span class="muted">
              <template v-if="l.ultima?.enviada_em">Enviou {{ dateAndTime(l.ultima.enviada_em) }}</template>
              <template v-else-if="l.ultima">Começou {{ dateAndTime(l.ultima.iniciada_em) }}</template>
              <template v-else>Ainda não abriu</template>
              <template v-if="l.tentativas > 1"> · {{ l.tentativas }}ª tentativa</template>
              <template v-if="l.ultima?.atrasada"> · atrasada</template>
              <template v-if="Number(l.ultima?.respostas?._saidas)"> · saiu da tela {{ l.ultima!.respostas._saidas }}x</template>
            </span>
          </span>
          <UiBadge :label="rotulo[l.situacao].t" :tone="rotulo[l.situacao].tone" />
          <span class="nota num">{{ l.ultima?.nota ?? (l.ultima?.nota_automatica ? `${l.ultima.nota_automatica}*` : '—') }}</span>
        </component>
      </li>
    </ul>
    <p v-if="linhas.some((l) => !l.ultima?.nota && l.ultima?.nota_automatica)" class="muted nota-rodape">* nota parcial das questões objetivas, falta corrigir as abertas.</p>

    <UiDrawer v-model="gaveta" :title="aberta?.aluno?.name || 'Entrega'" :description="aberta ? `Tentativa ${aberta.tentativa}${aberta.enviada_em ? ` · enviada ${dateAndTime(aberta.enviada_em)}` : ''}` : ''" size="lg">
      <div v-if="aberta" class="correcao">
        <section v-if="aberta.texto || aberta.links.length || anexos.length" class="extra">
          <p class="label muted">Resposta do aluno</p>
          <p v-if="aberta.texto" class="texto">{{ aberta.texto }}</p>
          <ul v-if="aberta.links.length" class="links" role="list">
            <li v-for="l in aberta.links" :key="l"><a :href="urlSegura(l) || undefined" target="_blank" rel="noopener"><AppIcon name="link" /> {{ l }}</a></li>
          </ul>
          <ul v-if="anexos.length" class="links" role="list">
            <li v-for="a in anexos" :key="a.id"><a :href="a.url || undefined" target="_blank" rel="noopener"><AppIcon name="paperclip" /> {{ a.nome }}.{{ a.tipo_arquivo }} <span class="muted">{{ bytes(a.tamanho) }}</span></a></li>
          </ul>
        </section>

        <template v-for="b in atividade.blocos" :key="b.id">
          <div v-if="b.tipo === 'question'" class="q">
            <BlocoView :bloco="b" :numero="numeros.get(b.id!)" :resposta="aberta.respostas[String(b.id)]" :correcao="aberta.correcao?.[String(b.id)]" />
            <label v-if="manual((b.dados as Record<string, unknown>).modo)" class="dar-pontos">
              <span class="label">Pontos nesta questão</span>
              <input v-model="pontosQ[String(b.id)]" class="ui-input" type="number" min="0" :max="Number((b.dados as Record<string, unknown>).pontos ?? 1)" step="0.25" />
              <span class="muted">de {{ (b.dados as Record<string, unknown>).pontos ?? 1 }}</span>
            </label>
            <label class="coment-q">
              <span class="visually-hidden">Comentário nesta questão</span>
              <textarea v-model="comentQ[String(b.id)]" class="ui-textarea" rows="1" placeholder="Comentário nesta questão (opcional)" />
            </label>
          </div>
        </template>

        <section v-if="rubrica.length" class="rubrica">
          <p class="label muted">Rubrica</p>
          <div v-for="(c, i) in rubrica" :key="i" class="rub-linha">
            <p class="rub-crit">{{ c.criterio || `Critério ${i + 1}` }}</p>
            <div class="rub-niveis" role="radiogroup" :aria-label="c.criterio">
              <button v-for="(n, j) in c.niveis" :key="j" type="button" role="radio" class="rub-nivel" :aria-checked="escolhas[i] === j" @click="escolhas = { ...escolhas, [i]: j }">
                <strong>{{ n.nome || `Nível ${j + 1}` }}</strong><span class="num">{{ number(n.pontos) }} pts</span>
              </button>
            </div>
          </div>
          <p v-if="notaRubrica !== null" class="rub-total">Pela rubrica: <strong class="num">{{ number(notaRubrica) }}</strong>
            <UiButton v-if="String(notaRubrica) !== String(nota)" label="Usar como nota" variant="ghost" size="sm" @click="nota = String(notaRubrica)" /></p>
        </section>

        <section v-if="aberta.aluno" class="conversa">
          <p class="label muted">Conversa particular com {{ aberta.aluno?.name || 'o aluno' }}</p>
          <ComentariosLista :key="aberta.id" :alvo="{ atividade: atividade.id, aluno: aberta.aluno!.id }" sou-professor placeholder="Escreva só para este aluno…" />
        </section>

        <section class="fechar">
          <label class="ui-field">
            <span class="ui-label">Nota final <span v-if="atividade.pontos" class="muted">(de {{ number(Number(atividade.pontos)) }})</span></span>
            <span class="linha-nota">
              <input v-model="nota" class="ui-input" type="number" min="0" step="0.1" />
              <UiButton v-if="notaSugerida !== null && String(notaSugerida) !== String(nota)" :label="`Usar ${number(notaSugerida)}`" variant="ghost" size="sm" @click="nota = String(notaSugerida)" />
            </span>
          </label>
          <label class="ui-field">
            <span class="ui-label">Comentário para o aluno</span>
            <textarea v-model="comentario" class="ui-textarea" rows="3" placeholder="O que ficou bom, o que melhorar" />
          </label>
          <div class="form-actions">
            <UiButton label="Cancelar" variant="ghost" @click="gaveta = false" />
            <UiButton label="Devolver correção" icon="send" variant="primary" :loading="salvando" @click="devolver" />
          </div>
        </section>
      </div>
    </UiDrawer>
  </div>
</template>

<style scoped>
@layer components {
  .painel-entregas { display: grid; gap: var(--space-6); }
  .resumo { display: grid; gap: var(--space-4); padding-block-end: var(--space-6); border-block-end: var(--line); }
  .numeros { display: flex; flex-wrap: wrap; gap: var(--space-8); }
  .numeros p { display: grid; gap: var(--space-1); }
  .n { font: 700 var(--text-xl) / 1 var(--font-display); letter-spacing: -0.04em; }
  .liberar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-3); padding: var(--space-3) var(--space-4); border: var(--line); border-radius: var(--radius-md); font-size: var(--text-sm); }
  .lista { display: grid; gap: var(--space-2); }
  .linha {
    display: grid; grid-template-columns: auto minmax(0, 1fr) auto 3.5rem; align-items: center; gap: var(--space-3);
    inline-size: 100%; padding: var(--space-3) var(--space-4); background: var(--color-surface); border-radius: var(--radius-md); text-align: start;
  }
  button.linha { transition: border-color var(--dur-fast) var(--ease-ui); }
  @media (hover: hover) { button.linha:hover { border-color: var(--color-accent); } }
  .linha[data-situacao="pendente"] { opacity: 0.65; }
  .quem { display: grid; gap: 2px; min-inline-size: 0; }
  .quem strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .quem .muted { font-size: var(--text-xs); }
  .nota { text-align: end; font-weight: 700; }
  .nota-rodape { font-size: var(--text-xs); }
  @media (max-width: 30rem) { .linha { grid-template-columns: auto minmax(0, 1fr) 3rem; } .linha :deep(.badge) { display: none; } }

  .correcao { display: grid; gap: var(--space-6); }
  .coment-q { display: block; margin-block-start: var(--space-2); }
  .coment-q .ui-textarea { min-block-size: 2.4rem; field-sizing: content; font-size: var(--text-sm); }
  .rubrica, .conversa { display: grid; gap: var(--space-3); padding-block-start: var(--space-4); border-block-start: var(--line); }
  .rub-linha { display: grid; gap: var(--space-2); }
  .rub-crit { font-weight: 600; }
  .rub-niveis { display: grid; gap: var(--space-2); grid-template-columns: repeat(auto-fit, minmax(7.5rem, 1fr)); }
  .rub-nivel { display: grid; gap: 2px; padding: var(--space-2) var(--space-3); border: var(--line); border-radius: var(--radius-sm); background: transparent; color: var(--color-text); text-align: start; font-size: var(--text-sm); }
  .rub-nivel span { color: var(--color-text-muted); font-size: var(--text-xs); }
  .rub-nivel[aria-checked="true"] { border-color: var(--color-accent); background: color-mix(in srgb, var(--color-accent) 12%, transparent); }
  .rub-total { display: flex; align-items: center; gap: var(--space-3); flex-wrap: wrap; }
  .extra { display: grid; gap: var(--space-2); padding: var(--space-4); background: var(--color-surface); border-radius: var(--radius-md); }
  .texto { white-space: pre-line; }
  .links { display: grid; gap: var(--space-1); font-size: var(--text-sm); }
  .links a { display: inline-flex; align-items: center; gap: var(--space-2); word-break: break-all; }
  .q { display: grid; gap: var(--space-2); }
  .dar-pontos { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-3) var(--space-4); border: 1px dashed var(--color-accent); border-radius: var(--radius-md); }
  .dar-pontos .ui-input { inline-size: 6rem; }
  .fechar { display: grid; gap: var(--space-4); padding-block-start: var(--space-6); border-block-start: var(--line); }
  .linha-nota { display: flex; align-items: center; gap: var(--space-2); }
  .linha-nota .ui-input { inline-size: 8rem; }
}
</style>
