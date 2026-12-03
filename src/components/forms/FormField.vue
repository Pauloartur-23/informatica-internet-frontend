<script setup lang="ts">
/**
 * Campo de formulário: rótulo, input, dica e erro ligados por aria.
 * Senha ganha botão de mostrar/esconder. Use com v-model.
 */
import { computed, ref, useId } from 'vue'

interface Props {
  label: string
  type?: 'text' | 'email' | 'password' | 'tel'
  autocomplete?: string
  placeholder?: string
  hint?: string
  error?: string
  required?: boolean
  inputmode?: 'text' | 'email' | 'tel' | 'numeric'
}
const props = withDefaults(defineProps<Props>(), {
  type: 'text',
  autocomplete: 'off',
  placeholder: '',
  hint: '',
  error: '',
  required: false,
  inputmode: undefined,
})
const model = defineModel<string>({ default: '' })

const id = useId()
const show = ref(false)
const inputType = computed(() => (props.type === 'password' && show.value ? 'text' : props.type))
const describedBy = computed(() => [props.error && `${id}-err`, props.hint && `${id}-hint`].filter(Boolean).join(' ') || undefined)
</script>

<template>
  <div class="field" :data-invalid="!!error">
    <label class="field-label" :for="id">{{ label }}<span v-if="!required" class="optional"> (opcional)</span></label>
    <div class="field-control">
      <input
        :id="id"
        v-model="model"
        class="field-input"
        :type="inputType"
        :autocomplete="autocomplete"
        :placeholder="placeholder"
        :required="required"
        :inputmode="inputmode"
        :aria-invalid="!!error"
        :aria-describedby="describedBy"
      />
      <button
        v-if="type === 'password'"
        type="button"
        class="field-eye"
        :aria-label="show ? 'Esconder senha' : 'Mostrar senha'"
        :aria-pressed="show"
        @click="show = !show"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
          <path v-if="show" d="m4 4 16 16" />
        </svg>
      </button>
    </div>
    <p v-if="hint && !error" :id="`${id}-hint`" class="field-hint">{{ hint }}</p>
    <p v-if="error" :id="`${id}-err`" class="field-error" role="alert">{{ error }}</p>
    <slot />
  </div>
</template>

<style scoped>
@layer components {
  .field { display: grid; gap: var(--space-2); }
  .field-label { font: 600 var(--text-sm) / 1.2 var(--font-text); }
  .optional { color: var(--color-text-muted); font-weight: 400; }
  .field-control { position: relative; }
  .field-input {
    inline-size: 100%;
    min-block-size: 3.1rem;
    padding: var(--space-3) var(--space-4);
    border: var(--line);
    border-radius: var(--radius-md);
    background: var(--color-bg);
    font-size: var(--text-md);
    transition: border-color var(--dur-fast) var(--ease-ui), box-shadow var(--dur-fast) var(--ease-ui);
  }
  .field-input::placeholder { color: var(--color-text-muted); opacity: 0.7; }
  .field-input:focus-visible {
    outline: none;
    border-color: var(--color-accent);
    box-shadow: 0 0 0 3px color-mix(in oklch, var(--color-accent) 25%, transparent);
  }
  .field[data-invalid="true"] .field-input { border-color: var(--color-danger); }
  .field-control:has(.field-eye) .field-input { padding-inline-end: 3.25rem; }
  .field-eye {
    position: absolute;
    inset: 0 0 0 auto;
    display: grid;
    place-items: center;
    inline-size: 3rem;
    color: var(--color-text-muted);
    transition: color var(--dur-fast) var(--ease-ui);
  }
  .field-eye svg { inline-size: 1.15rem; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; }
  @media (hover: hover) { .field-eye:hover { color: var(--color-text); } }
  .field-hint { color: var(--color-text-muted); font-size: var(--text-xs); }
  .field-error { color: var(--color-danger); font-size: var(--text-sm); }
}
</style>
