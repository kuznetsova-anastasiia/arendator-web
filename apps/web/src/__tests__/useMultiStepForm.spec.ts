import { flushPromises, mount } from '@vue/test-utils'
import { type FormContext, useForm } from 'vee-validate'
import { beforeEach, describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { z } from 'zod'

import { useMultiStepForm } from '@/composables/useMultiStepForm'
import { zodSchema } from '@/validation/zod-schema'

const schema = z.object({
  city: z.string({ message: 'required' }).min(1, { message: 'required' }),
  budget: z.string({ message: 'required' }).min(1, { message: 'required' }),
})

type Values = z.input<typeof schema>

interface Api {
  form: FormContext<Values>
  wizard: ReturnType<typeof useMultiStepForm<Values>>
}

function setup(draftKey?: string): Api {
  let api: Api | undefined

  const Host = defineComponent({
    setup() {
      const form = useForm<Values>({
        validationSchema: zodSchema(schema),
        initialValues: { city: '', budget: '' },
      })
      form.defineField('city')
      form.defineField('budget')
      const wizard = useMultiStepForm<Values>({
        form,
        steps: () => [
          { id: 'where', fields: ['city'] },
          { id: 'price', fields: ['budget'] },
        ],
        draftKey,
      })
      api = { form: form as unknown as FormContext<Values>, wizard }
      return () => h('div')
    },
  })

  mount(Host)
  return api!
}

describe('useMultiStepForm', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('does not leave a step with invalid fields', async () => {
    const { form, wizard } = setup()

    expect(await wizard.next()).toBe(false)
    expect(wizard.index.value).toBe(0)
    expect(form.errors.value.city).toBe('required')
  })

  it('validates only the fields of the current step', async () => {
    const { form, wizard } = setup()
    form.setFieldValue('city', 'Київ')

    expect(await wizard.next()).toBe(true)
    expect(wizard.index.value).toBe(1)
    expect(wizard.isLast.value).toBe(true)
    expect(form.errors.value.budget).toBeUndefined()
  })

  it('goes back but not before the first step', async () => {
    const { form, wizard } = setup()
    form.setFieldValue('city', 'Київ')
    await wizard.next()

    wizard.back()
    wizard.back()

    expect(wizard.index.value).toBe(0)
    expect(wizard.isFirst.value).toBe(true)
  })

  it('saves a draft and restores it', async () => {
    const first = setup('draft.test')
    first.form.setFieldValue('city', 'Львів')
    await flushPromises()

    expect(JSON.parse(localStorage.getItem('draft.test') ?? '{}')).toMatchObject({ city: 'Львів' })

    const second = setup('draft.test')

    expect(second.wizard.hasDraft).toBe(true)
    expect(second.form.values.city).toBe('Львів')
  })

  it('clears the draft', async () => {
    const { form, wizard } = setup('draft.test')
    form.setFieldValue('city', 'Одеса')
    await flushPromises()

    wizard.clearDraft()

    expect(localStorage.getItem('draft.test')).toBeNull()
  })
})
