import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import MultiChipSelect from '@/components/ui/MultiChipSelect.vue'

const options = [
  { value: 'studio', label: 'Studio' },
  { value: 'one', label: '1 room' },
  { value: 'two', label: '2 rooms' },
]

function last<T>(items: T[] | undefined): T | undefined {
  return items?.[items.length - 1]
}

describe('MultiChipSelect', () => {
  it('adds and removes values', async () => {
    const wrapper = mount(MultiChipSelect, {
      props: { label: 'Rooms', options, modelValue: ['one'] },
    })
    const inputs = wrapper.findAll('input[type="checkbox"]')

    await inputs[2]!.setValue(true)
    expect(last(wrapper.emitted('update:modelValue'))).toEqual([['one', 'two']])

    await wrapper.setProps({ modelValue: ['one', 'two'] })
    await inputs[1]!.setValue(false)
    expect(last(wrapper.emitted('update:modelValue'))).toEqual([['two']])
  })

  it('marks selected options and shows the error', () => {
    const wrapper = mount(MultiChipSelect, {
      props: { label: 'Rooms', options, modelValue: ['two'], error: 'Choose at least one' },
    })

    expect(wrapper.findAll('.chip--active').map((chip) => chip.text())).toEqual(['2 rooms'])
    expect(wrapper.find('[role="alert"]').text()).toBe('Choose at least one')
  })

  it('keeps the exclusive option alone', async () => {
    const pets = [
      { value: 'none', label: 'None' },
      { value: 'cat', label: 'Cat' },
      { value: 'dog', label: 'Dog' },
    ]
    const wrapper = mount(MultiChipSelect, {
      props: { label: 'Pets', options: pets, modelValue: ['cat', 'dog'], exclusive: 'none' },
    })
    const inputs = wrapper.findAll('input[type="checkbox"]')

    await inputs[0]!.setValue(true)
    expect(last(wrapper.emitted('update:modelValue'))).toEqual([['none']])

    await wrapper.setProps({ modelValue: ['none'] })
    await inputs[1]!.setValue(true)
    expect(last(wrapper.emitted('update:modelValue'))).toEqual([['cat']])
  })
})
