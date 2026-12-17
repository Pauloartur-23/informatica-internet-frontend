<script setup lang="ts">
/**
 * Quiz ao vivo. O professor projeta esta tela e controla as perguntas; o aluno abre a mesma
 * página no celular e responde tocando nas cores. A página consulta o servidor a cada segundo.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import UiButton from '@/components/kit/UiButton.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import { aoVivoApi, type SessaoAoVivo } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { useToast } from '@/composables/useToast'

const props = defineProps<{ id: number }>()
const router = useRouter()
const { show } = useToast()
const s = ref<SessaoAoVivo | null>(null)
const erro = ref('')
const enviando = ref(false)
const agindo = ref(false)

let timer: number | undefined
let relogio: number | undefined
const agora = ref(Date.now())
const recebidoEm = ref(Date.now())

async function atualizar() {
  try {
    s.value = await aoVivoApi.estado(props.id)
    recebidoEm.value = Date.now()
    erro.value = ''
  } catch (e) {
    erro.value = errorMessage(e)
  }
}
onMounted(() => {
  atualizar()
  timer = window.setInterval(atualizar, 1000)
  relogio = window.setInterval(() => (agora.value = Date.now()), 200)
})
onBeforeUnmount(() => { clearInterval(timer); clearInterval(relogio) })
watch(() => s.value?.estado, (e) => { if (e === 'fim') clearInterval(timer) })

const prof = computed(() => s.value?.papel === 'professor')
const restante = computed(() => {
  if (!s.value || s.value.restante == null) return null
  return Math.max(0, s.value.restante - (agora.value - recebidoEm.value) / 1000)
})
const fracao = computed(() => (restante.value != null && s.value ? restante.value / s.value.segundos : 0))

/* Alternativas: múltipla escolha usa as alternativas; V/F vira duas. Cores fixas por posição (nunca verde). */
const CORES = [255, 40, 300, 15]
const FORMAS = ['▲', '◆', '●', '■']
const opcoes = computed(() => {
  const p = s.value?.pergunta
  if (!p) return []
  if (p.modo === 'verdadeiro_falso') return [{ texto: 'Verdadeiro', imagem: '', valor: true as unknown, chave: 'true' }, { texto: 'Falso', imagem: '', valor: false as unknown, chave: 'false' }]
  return (p.alternativas ?? []).map((a, i) => ({ texto: typeof a === 'string' ? a : a.texto, imagem: typeof a === 'string' ? '' : a.imagem, valor: i as unknown, chave: String(i) }))
})
const eCerta = (chave: string) => {
  const p = s.value?.pergunta
  if (!p || s.value?.estado !== 'resultado') return false
  return p.modo === 'verdadeiro_falso' ? chave === String(p.respostaVf) : chave === String(p.correta)
}
const votos = (chave: string) => s.value?.distribuicao?.[chave] ?? 0
const maxVotos = computed(() => Math.max(1, ...Object.values(s.value?.distribuicao ?? {})))
const jaRespondi = computed(() => !!s.value?.minha_resposta)
const minhaChave = computed(() => (s.value?.minha_resposta ? String(s.value.minha_resposta.resposta).toLowerCase() : ''))

async function responder(valor: unknown) {
  if (!s.value || enviando.value || jaRespondi.value) return
  enviando.value = true
  try {
    s.value = await aoVivoApi.responder(props.id, valor)
    recebidoEm.value = Date.now()
  } catch (e) {
    show(errorMessage(e), 'error')
  } finally {
    enviando.value = false
  }
}
async function avancar(acao: 'proximo' | 'encerrar' = 'proximo') {
  agindo.value = true
  try {
    s.value = await aoVivoApi.avancar(props.id, acao)
    recebidoEm.value = Date.now()
  } catch (e) {
    show(errorMessage(e), 'error')
  } finally {
    agindo.value = false
  }
}
const rotuloAvancar = computed(() => {
  if (!s.value) return ''
  if (s.value.estado === 'espera') return 'Começar'
  if (s.value.estado === 'pergunta') return 'Mostrar resposta'
  return s.value.indice + 1 >= s.value.total ? 'Ver ranking final' : 'Próxima pergunta'
})
function teclas(e: KeyboardEvent) {
  if (!prof.value || agindo.value || s.value?.estado === 'fim') return
  if ((e.key === ' ' || e.key === 'ArrowRight') && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); avancar() }
}
onMounted(() => window.addEventListener('keydown', teclas))
onBeforeUnmount(() => window.removeEventListener('keydown', teclas))
const sair = () => router.push(s.value ? `/turmas/${s.value.turma}` : '/turmas')
const podio = computed(() => (s.value?.ranking ?? []).slice(0, 3))
</script>

<template>
  <main class="av" :data-papel="s?.papel" :data-estado="s?.estado">
    <header class="av-topo">
      <button type="button" class="av-sair" @click="sair"><AppIcon name="arrowLeft" /> {{ s?.turma_nome ?? 'Turma' }}</button>
      <p class="label av-titulo"><span class="av-pulso" aria-hidden="true" /> Ao vivo · {{ s?.titulo }}</p>
      <p v-if="s && s.indice >= 0 && s.estado !== 'fim'" class="label num">{{ s.indice + 1 }} / {{ s.total }}</p>
    </header>

    <p v-if="erro && !s" class="av-erro" role="alert">{{ erro }}</p>

    <!-- Esperando começar -->
    <section v-if="s?.estado === 'espera'" class="av-centro">
      <p class="label av-kicker">Quiz ao vivo</p>
      <h1 class="av-grande">{{ s.titulo }}</h1>
      <p v-if="prof" class="av-sub">Peça para a turma abrir a <strong>{{ s.turma_nome }}</strong> no celular e tocar em <strong>Entrar no quiz</strong>. São {{ s.total }} perguntas de {{ s.segundos }} segundos.</p>
      <p v-else class="av-sub">Você está dentro. Assim que o professor começar, a primeira pergunta aparece aqui.</p>
      <div v-if="!prof" class="av-espera" aria-hidden="true"><i /><i /><i /></div>
    </section>

    <!-- Pergunta aberta ou resultado -->
    <section v-else-if="s?.pergunta && (s.estado === 'pergunta' || s.estado === 'resultado')" class="av-pergunta">
      <div class="av-enunciado">
        <div v-if="s.estado === 'pergunta'" class="av-tempo" :style="{ '--f': fracao }" role="timer" :aria-label="`${Math.ceil(restante ?? 0)} segundos`">
          <span class="num">{{ Math.ceil(restante ?? 0) }}</span>
        </div>
        <h1 class="av-q">{{ s.pergunta.enunciado }}</h1>
        <p v-if="prof && s.estado === 'pergunta'" class="label muted num">{{ s.responderam ?? 0 }} {{ s.responderam === 1 ? 'resposta' : 'respostas' }}</p>
      </div>

      <!-- Aluno: já respondeu e espera -->
      <div v-if="!prof && s.estado === 'pergunta' && jaRespondi" class="av-centro av-enviado">
        <AppIcon name="checkCircle" class="av-icone" />
        <h2 class="av-medio">Resposta enviada</h2>
        <p class="av-sub">Espere o tempo acabar para ver se acertou.</p>
      </div>
      <!-- Aluno: resultado -->
      <div v-else-if="!prof && s.estado === 'resultado'" class="av-centro av-feedback" :data-certo="s.minha_resposta?.correta || undefined">
        <h2 class="av-grande">{{ !s.minha_resposta ? 'Sem resposta' : s.minha_resposta.correta ? 'Acertou!' : 'Não foi dessa vez' }}</h2>
        <p v-if="s.minha_resposta?.correta" class="av-pontos num">+{{ s.minha_resposta.pontos }}</p>
        <p class="av-sub num">Você está em <strong>{{ s.eu?.posicao ? `${s.eu.posicao}º lugar` : '—' }}</strong> com {{ s.eu?.pontos ?? 0 }} pontos.</p>
      </div>

      <ul v-else class="av-opcoes" role="list" :data-n="opcoes.length">
        <li v-for="(o, i) in opcoes" :key="o.chave">
          <component
            :is="prof ? 'div' : 'button'" :type="prof ? undefined : 'button'" class="av-op"
            :style="{ '--h': CORES[i % 4] }" :disabled="!prof && (enviando || jaRespondi) ? true : undefined"
            :data-certa="eCerta(o.chave) || undefined" :data-apagada="s.estado === 'resultado' && !eCerta(o.chave) ? '' : undefined"
            :data-minha="minhaChave === o.chave || undefined"
            @click="!prof && responder(o.valor)"
          >
            <span class="av-forma" aria-hidden="true">{{ FORMAS[i % 4] }}</span>
            <img v-if="o.imagem" :src="o.imagem" alt="" class="av-op-img" />
            <span class="av-op-texto">{{ o.texto }}</span>
            <span v-if="s.estado === 'resultado'" class="av-votos num">
              <i :style="{ inlineSize: `${(votos(o.chave) / maxVotos) * 100}%` }" />{{ votos(o.chave) }}
            </span>
            <AppIcon v-if="eCerta(o.chave)" name="check" class="av-check" />
          </component>
        </li>
      </ul>
      <p v-if="s.estado === 'resultado' && s.pergunta.explicacao && prof" class="av-explica">{{ s.pergunta.explicacao }}</p>

      <aside v-if="prof && s.estado === 'resultado' && s.ranking?.length" class="av-rank-mini" aria-label="Ranking parcial">
        <p class="label muted">Ranking</p>
        <ol>
          <li v-for="r in s.ranking.slice(0, 5)" :key="r.aluno"><span class="num">{{ r.posicao }}</span><UserAvatar :name="r.nome" :foto="r.foto" size="xs" /><span class="av-rn">{{ r.nome }}</span><strong class="num">{{ r.pontos }}</strong></li>
        </ol>
      </aside>
    </section>

    <!-- Fim: pódio -->
    <section v-else-if="s?.estado === 'fim'" class="av-fim">
      <p class="label av-kicker">Resultado final</p>
      <h1 class="av-grande">{{ prof ? 'Pódio da turma' : s.eu?.posicao ? `Você ficou em ${s.eu.posicao}º` : 'Fim do quiz' }}</h1>
      <p v-if="!prof" class="av-sub num">{{ s.eu?.pontos ?? 0 }} pontos · {{ s.eu?.acertos ?? 0 }} de {{ s.total }} certas</p>
      <ol v-if="podio.length" class="av-podio" role="list">
        <li v-for="r in podio" :key="r.aluno" :data-pos="r.posicao">
          <UserAvatar :name="r.nome" :foto="r.foto" size="lg" />
          <strong>{{ r.nome }}</strong>
          <span class="num">{{ r.pontos }} pts</span>
          <span class="av-degrau num">{{ r.posicao }}º</span>
        </li>
      </ol>
      <ol v-if="(s.ranking?.length ?? 0) > 3" class="av-resto" :start="4">
        <li v-for="r in s.ranking!.slice(3)" :key="r.aluno"><span class="num">{{ r.posicao }}</span><span>{{ r.nome }}</span><strong class="num">{{ r.pontos }}</strong></li>
      </ol>
      <p v-if="!podio.length" class="av-sub">Ninguém respondeu.</p>
      <UiButton label="Voltar para a turma" variant="primary" @click="sair" />
    </section>

    <footer v-if="prof && s && s.estado !== 'fim'" class="av-controle">
      <span class="muted small">Espaço ou → avança</span>
      <UiButton label="Encerrar" variant="ghost" :disabled="agindo" @click="avancar('encerrar')" />
      <UiButton :label="rotuloAvancar" icon-right="arrowRight" variant="primary" :loading="agindo" @click="avancar()" />
    </footer>
  </main>
</template>

<style scoped>
@layer components {
  .av { display: grid; grid-template-rows: auto 1fr auto; min-block-size: 100dvh; padding: var(--space-4) clamp(1rem, 4vw, 3rem); gap: var(--space-6); background: var(--color-bg); }
  .av-topo { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); }
  .av-sair { display: inline-flex; align-items: center; gap: var(--space-2); color: var(--color-text-muted); font-weight: 600; }
  @media (hover: hover) { .av-sair:hover { color: var(--color-text); } }
  .av-titulo { display: none; align-items: center; gap: var(--space-2); color: var(--color-text-muted); }
  @media (width >= 48rem) { .av-titulo { display: inline-flex; } }
  .av-pulso { inline-size: 0.55rem; aspect-ratio: 1; border-radius: var(--radius-full); background: var(--color-danger); }
  @media (prefers-reduced-motion: no-preference) { .av-pulso { animation: pulso 1.4s ease-in-out infinite; } @keyframes pulso { 50% { opacity: 0.35; } } }
  .av-erro { color: var(--color-danger); }

  .av-centro { display: grid; align-content: center; justify-items: center; gap: var(--space-4); text-align: center; }
  .av-kicker { color: var(--color-accent-text); }
  .av-grande { font-size: clamp(2rem, 6vw, 4.5rem); letter-spacing: -0.045em; line-height: 0.95; max-inline-size: 18ch; }
  .av-medio { font-size: var(--text-2xl); letter-spacing: -0.03em; }
  .av-sub { max-inline-size: 46ch; color: var(--color-text-muted); font-size: var(--text-lg); }
  .av-sub strong { color: var(--color-text); }
  .av-icone { font-size: 3.5rem; color: var(--color-accent); }
  .av-espera { display: flex; gap: var(--space-2); }
  .av-espera i { inline-size: 0.75rem; aspect-ratio: 1; border-radius: var(--radius-full); background: var(--color-accent); opacity: 0.3; }
  @media (prefers-reduced-motion: no-preference) {
    .av-espera i { animation: pulso 1.2s ease-in-out infinite; }
    .av-espera i:nth-child(2) { animation-delay: 0.2s; } .av-espera i:nth-child(3) { animation-delay: 0.4s; }
  }

  .av-pergunta { display: grid; align-content: start; gap: var(--space-6); min-inline-size: 0; }
  .av-enunciado { display: grid; justify-items: center; gap: var(--space-4); text-align: center; }
  .av-q { font-size: clamp(1.5rem, 4.2vw, 3.25rem); letter-spacing: -0.035em; line-height: 1.05; max-inline-size: 28ch; }
  .av-tempo {
    display: grid; place-items: center; inline-size: 4.5rem; aspect-ratio: 1; border-radius: var(--radius-full);
    background: conic-gradient(var(--color-accent) calc(var(--f) * 360deg), var(--color-surface-2) 0);
  }
  .av-tempo span { display: grid; place-items: center; inline-size: 78%; aspect-ratio: 1; border-radius: inherit; background: var(--color-bg); font-size: var(--text-xl); font-weight: 700; }

  .av-opcoes { display: grid; gap: var(--space-3); }
  @media (width >= 40rem) { .av-opcoes { grid-template-columns: 1fr 1fr; } }
  .av-op {
    position: relative; display: flex; align-items: center; gap: var(--space-4); inline-size: 100%; min-block-size: clamp(4.5rem, 12vh, 7.5rem);
    padding: var(--space-4) var(--space-6); border-radius: var(--radius-md); overflow: hidden; text-align: start;
    background: oklch(52% 0.17 var(--h)); color: #fff; font-size: clamp(1.05rem, 2.2vw, 1.6rem); font-weight: 700;
    transition: transform var(--dur-fast) var(--ease-ui), opacity var(--dur-base) var(--ease-ui), filter var(--dur-base) var(--ease-ui);
  }
  button.av-op:not(:disabled) { cursor: pointer; }
  @media (hover: hover) { button.av-op:not(:disabled):hover { transform: translateY(-2px); filter: brightness(1.08); } }
  button.av-op:active:not(:disabled) { transform: scale(0.98); }
  .av-op:disabled { cursor: default; }
  .av-op[data-apagada] { opacity: 0.35; filter: saturate(0.4); }
  .av-op[data-minha] { outline: 4px solid var(--color-text); outline-offset: 3px; }
  .av-forma { flex: none; font-size: 1.4em; opacity: 0.85; }
  .av-op-img { flex: none; inline-size: 4rem; aspect-ratio: 1; border-radius: var(--radius-sm); object-fit: cover; }
  .av-op-texto { flex: 1; min-inline-size: 0; overflow-wrap: anywhere; }
  .av-votos { display: flex; align-items: center; gap: var(--space-2); inline-size: 6rem; font-size: 0.8em; }
  .av-votos i { block-size: 0.5rem; min-inline-size: 2px; border-radius: 2px; background: #fff; }
  .av-check { font-size: 1.4em; }
  .av-explica { max-inline-size: 60ch; justify-self: center; padding: var(--space-4); border-inline-start: 3px solid var(--color-accent); background: var(--color-surface); color: var(--color-text-muted); }

  .av-feedback .av-grande { color: var(--color-danger); }
  .av-feedback[data-certo] .av-grande { color: var(--color-accent-text); }
  .av-pontos { font: 800 clamp(2.5rem, 8vw, 4rem) / 1 var(--font-display); color: var(--color-accent-text); }

  .av-rank-mini { justify-self: center; inline-size: min(100%, 28rem); display: grid; gap: var(--space-2); }
  .av-rank-mini ol, .av-resto { display: grid; gap: var(--space-1); }
  .av-rank-mini li, .av-resto li { display: grid; grid-template-columns: 1.5rem auto minmax(0, 1fr) auto; align-items: center; gap: var(--space-2); padding: var(--space-2) var(--space-3); border-radius: var(--radius-sm); background: var(--color-surface); }
  .av-resto li { grid-template-columns: 1.5rem minmax(0, 1fr) auto; }
  .av-rn { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }

  .av-fim { display: grid; align-content: center; justify-items: center; gap: var(--space-6); text-align: center; }
  .av-podio { display: grid; grid-template-columns: repeat(3, minmax(0, 9rem)); align-items: end; gap: var(--space-3); }
  .av-podio li { display: grid; justify-items: center; gap: var(--space-2); min-inline-size: 0; }
  .av-podio li[data-pos="1"] { order: 2; } .av-podio li[data-pos="2"] { order: 1; } .av-podio li[data-pos="3"] { order: 3; }
  .av-podio strong { overflow: hidden; max-inline-size: 100%; white-space: nowrap; text-overflow: ellipsis; }
  .av-degrau {
    display: grid; place-items: center; inline-size: 100%; border-radius: var(--radius-sm) var(--radius-sm) 0 0;
    background: color-mix(in srgb, var(--color-accent) 22%, var(--color-surface)); font: 800 var(--text-2xl) / 1 var(--font-display);
  }
  .av-podio li[data-pos="1"] .av-degrau { block-size: 8rem; background: var(--color-accent); color: var(--color-on-accent); }
  .av-podio li[data-pos="2"] .av-degrau { block-size: 5.5rem; }
  .av-podio li[data-pos="3"] .av-degrau { block-size: 4rem; }
  .av-resto { inline-size: min(100%, 26rem); text-align: start; }

  .av-controle { display: flex; align-items: center; justify-content: flex-end; gap: var(--space-3); padding-block-start: var(--space-3); border-block-start: var(--line); }
  .av-controle .small { margin-inline-end: auto; font-size: var(--text-sm); }
}
</style>
