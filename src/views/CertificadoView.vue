<script setup lang="ts">
/**
 * Certificado de conclusão de trilha. Página pública: o endereço com o código serve de verificação,
 * então qualquer pessoa que receber o link (ou ler o QR Code impresso) confere se é verdadeiro.
 * Sempre em papel claro, A4 deitado, pronto para imprimir ou salvar em PDF.
 */
import { computed, onMounted, ref } from 'vue'
import QRCode from 'qrcode'
import UiButton from '@/components/kit/UiButton.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import EmptyState from '@/components/kit/EmptyState.vue'
import { trilhasApi, type DadosCertificado } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'

const props = defineProps<{ codigo: string }>()
const auth = useAuthStore()
const { show } = useToast()
const cert = ref<DadosCertificado | null>(null)
const erro = ref('')
const qr = ref('')
const link = computed(() => `${location.origin}/certificado/${props.codigo}`)

onMounted(async () => {
  try {
    cert.value = await trilhasApi.verificar(props.codigo)
    document.title = `Certificado · ${cert.value.aluno}`
    qr.value = await QRCode.toDataURL(link.value, { margin: 0, width: 220, color: { dark: '#1d2433', light: '#00000000' } })
  } catch (e) {
    erro.value = errorMessage(e)
  }
})

const data = computed(() => cert.value ? new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(cert.value.emitido_em)) : '')
async function copiar() {
  try {
    await navigator.clipboard.writeText(link.value)
    show('Link do certificado copiado.')
  } catch {
    show('Não deu para copiar. Copie o endereço da barra do navegador.', 'error')
  }
}
const imprimir = () => window.print()
</script>

<template>
  <main class="cert-pagina" data-theme="light">
    <EmptyState v-if="erro" icon="award" title="Certificado não encontrado" :text="`${erro} Confira se o código está certo.`">
      <UiButton label="Ir para o início" to="/" variant="primary" />
    </EmptyState>
    <template v-else>
      <nav class="cert-barra" aria-label="Ações do certificado">
        <UiButton v-if="auth.isLoggedIn" label="Voltar" icon="arrowLeft" variant="ghost" @click="$router.back()" />
        <span class="cert-verificado" role="status"><span aria-hidden="true">✓</span> Certificado verdadeiro, emitido pela Sala</span>
        <span class="cert-acoes">
          <UiButton label="Copiar link" icon="link" @click="copiar" />
          <UiButton label="Imprimir ou salvar PDF" icon="printer" variant="primary" :disabled="!cert" @click="imprimir" />
        </span>
      </nav>

      <SkeletonBlock v-if="!cert" height="36rem" class="cert-folha" />
      <article v-else class="cert-folha" aria-label="Certificado">
        <div class="cert-moldura">
          <header class="cert-topo">
            <span class="cert-marca"><span class="cert-simbolo" aria-hidden="true">§</span> Sala</span>
            <span class="cert-cod">Nº {{ cert.codigo }}</span>
          </header>

          <div class="cert-corpo">
            <p class="cert-kicker">Certificado de conclusão</p>
            <p class="cert-texto">Certificamos que</p>
            <h1 class="cert-nome">{{ cert.aluno }}</h1>
            <p class="cert-texto">
              concluiu a trilha <strong>{{ cert.trilha }}</strong>, com {{ cert.passos }} {{ cert.passos === 1 ? 'etapa' : 'etapas' }},
              na turma <strong>{{ cert.turma }}</strong><template v-if="cert.carga_horaria">, com carga horária de <strong>{{ cert.carga_horaria }}</strong></template>.
            </p>
            <p v-if="cert.descricao" class="cert-desc">{{ cert.descricao }}</p>
          </div>

          <footer class="cert-rodape">
            <div class="cert-assina">
              <span class="cert-linha" />
              <strong>{{ cert.professor || 'Professor da turma' }}</strong>
              <span>Professor · {{ cert.turma }}</span>
            </div>
            <div class="cert-assina">
              <span class="cert-data">{{ data }}</span>
              <span class="cert-linha" />
              <span>Data de conclusão</span>
            </div>
            <div class="cert-qr">
              <img v-if="qr" :src="qr" alt="" width="88" height="88" />
              <span>Confira em<br /><b>{{ link.replace(/^https?:\/\//, '') }}</b></span>
            </div>
          </footer>
        </div>
      </article>
    </template>
  </main>
</template>

<style scoped>
@layer components {
  .cert-pagina {
    --papel: #fbfaf6; --tinta: #1d2433; --azul: #2f5fd0; --fio: #d9d4c7;
    display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; align-content: start; gap: var(--space-6); min-block-size: 100dvh; padding: var(--space-6) var(--space-4) var(--space-16);
    background: var(--color-bg); color: var(--color-text);
  }
  .cert-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-3); inline-size: min(100%, 68rem); }
  .cert-verificado { display: inline-flex; align-items: center; gap: var(--space-2); padding: var(--space-2) var(--space-3); border-radius: var(--radius-sm); background: color-mix(in srgb, var(--color-accent) 12%, transparent); color: var(--color-accent-text); font-size: var(--text-sm); font-weight: 600; }
  .cert-acoes { display: flex; flex-wrap: wrap; gap: var(--space-2); }

  .cert-folha {
    inline-size: min(100%, 68rem); aspect-ratio: 297 / 210; padding: clamp(0.6rem, 2vw, 1.4rem);
    background: var(--papel); color: var(--tinta); box-shadow: 0 1px 2px rgb(0 0 0 / 0.08), 0 24px 48px -24px rgb(0 0 0 / 0.25);
    container-type: inline-size; min-inline-size: 0;
  }
  .cert-moldura {
    position: relative; display: grid; grid-template-rows: auto 1fr auto; block-size: 100%; padding: 4.5cqi 6cqi 3.5cqi;
    border: 1px solid var(--fio); outline: 4px solid var(--papel); outline-offset: -9px; box-shadow: inset 0 0 0 9px var(--papel), inset 0 0 0 10px var(--fio);
    background:
      linear-gradient(90deg, var(--azul) 0 0.9cqi, transparent 0) left / 100% 100% no-repeat;
  }
  .cert-moldura { overflow: hidden; }
  .cert-moldura::after {
    content: "§"; position: absolute; inset: auto 4cqi 6cqi auto; font: 800 38cqi / 0.8 var(--font-display);
    color: var(--azul); opacity: 0.06; pointer-events: none;
  }
  .cert-topo, .cert-corpo, .cert-rodape { position: relative; z-index: 1; }
  .cert-topo { display: flex; justify-content: space-between; align-items: baseline; }
  .cert-marca { display: inline-flex; align-items: center; gap: 0.4em; font: 800 2.2cqi / 1 var(--font-display); letter-spacing: -0.03em; }
  .cert-simbolo { color: var(--azul); }
  .cert-cod { font: 500 1.25cqi / 1 var(--font-mono); letter-spacing: 0.14em; color: #6b7080; }
  .cert-corpo { display: grid; align-content: center; justify-items: start; gap: 1.4cqi; max-inline-size: 70cqi; }
  .cert-kicker { font: 600 1.3cqi / 1 var(--font-mono); letter-spacing: 0.22em; text-transform: uppercase; color: var(--azul); }
  .cert-texto { font-size: 1.85cqi; line-height: 1.5; color: #3a4152; }
  .cert-texto strong { color: var(--tinta); }
  .cert-nome { font: 800 6.4cqi / 0.95 var(--font-display); letter-spacing: -0.045em; color: var(--tinta); padding-block-end: 1cqi; border-block-end: 3px solid var(--azul); }
  .cert-desc { font-size: 1.45cqi; color: #6b7080; max-inline-size: 60ch; }
  .cert-rodape { display: grid; grid-template-columns: 1fr 1fr auto; align-items: end; gap: 5cqi; }
  .cert-assina { display: grid; gap: 0.5cqi; font-size: 1.3cqi; color: #6b7080; }
  .cert-assina strong { font-size: 1.6cqi; color: var(--tinta); }
  .cert-linha { display: block; block-size: 1px; background: var(--tinta); margin-block-end: 0.6cqi; }
  .cert-data { font: 700 1.7cqi / 1.2 var(--font-display); color: var(--tinta); }
  .cert-qr { display: flex; align-items: end; gap: 1.2cqi; font-size: 1.1cqi; line-height: 1.4; color: #6b7080; }
  .cert-qr img { inline-size: 8cqi; block-size: auto; }
  .cert-qr b { color: var(--tinta); font-family: var(--font-mono); font-weight: 500; overflow-wrap: anywhere; }
}

@media print {
  @page { size: A4 landscape; margin: 0; }
  .cert-pagina { padding: 0; background: #fff; }
  .cert-barra { display: none; }
  .cert-folha { inline-size: 297mm; block-size: 210mm; box-shadow: none; padding: 8mm; }
}
</style>
