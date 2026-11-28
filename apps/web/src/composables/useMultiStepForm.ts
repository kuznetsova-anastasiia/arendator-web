import type { GenericObject, Path } from 'vee-validate'
import { computed, ref, watch } from 'vue'

export interface FormStep<TValues> {
  id: string
  fields: Path<TValues>[]
}

interface StepForm {
  values: object
  setValues: (values: never, shouldValidate?: boolean) => void
  validateField: (field: never) => Promise<{ valid: boolean }>
}

interface MultiStepOptions<TValues extends GenericObject> {
  form: StepForm
  steps: () => FormStep<TValues>[]
  draftKey?: string
}

function readDraft<T>(key: string | undefined): Partial<T> | null {
  if (!key) return null

  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as Partial<T>) : null
  } catch {
    return null
  }
}

export function useMultiStepForm<TValues extends GenericObject>(
  options: MultiStepOptions<TValues>,
) {
  const index = ref(0)
  const steps = computed(() => options.steps())
  const current = computed(() => steps.value[Math.min(index.value, steps.value.length - 1)]!)
  const isFirst = computed(() => index.value === 0)
  const isLast = computed(() => index.value >= steps.value.length - 1)

  const draft = readDraft<TValues>(options.draftKey)

  if (draft) {
    options.form.setValues(draft as never, false)
  }

  if (options.draftKey) {
    watch(
      () => options.form.values,
      (values) => {
        try {
          localStorage.setItem(options.draftKey!, JSON.stringify(values))
        } catch {
          return
        }
      },
      { deep: true },
    )
  }

  async function validateCurrent(): Promise<boolean> {
    const results = await Promise.all(
      current.value.fields.map((field) => options.form.validateField(field as never)),
    )
    return results.every((result) => result.valid)
  }

  async function next(): Promise<boolean> {
    if (!(await validateCurrent())) {
      return false
    }

    if (!isLast.value) {
      index.value += 1
    }

    return true
  }

  function back(): void {
    if (!isFirst.value) {
      index.value -= 1
    }
  }

  function clearDraft(): void {
    if (!options.draftKey) return

    try {
      localStorage.removeItem(options.draftKey)
    } catch {
      return
    }
  }

  return {
    index,
    steps,
    current,
    isFirst,
    isLast,
    hasDraft: draft !== null,
    validateCurrent,
    next,
    back,
    clearDraft,
  }
}
