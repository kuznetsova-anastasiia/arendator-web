import {
  useForm,
  type FormOptions,
  type GenericObject,
  type Path,
  type TypedSchema,
} from 'vee-validate'
import { ref } from 'vue'

import { toApiError } from '@/api/errors'
import type { ApiErrorCode } from '@/api/types'

interface ApiFormOptions<TValues extends GenericObject, TOutput extends GenericObject> {
  schema: TypedSchema<TValues, TOutput>
  initialValues?: FormOptions<TValues, TOutput>['initialValues']
}

export function useApiForm<TValues extends GenericObject, TOutput extends GenericObject>(
  options: ApiFormOptions<TValues, TOutput>,
) {
  const form = useForm<TValues, TOutput>({
    validationSchema: options.schema,
    initialValues: options.initialValues,
  })
  const formError = ref<ApiErrorCode | null>(null)

  function field<TField extends Path<TValues>>(path: TField) {
    return form.defineField(path, { validateOnModelUpdate: false })
  }

  function submit(action: (values: TOutput) => Promise<void>, onInvalid?: () => void) {
    return form.handleSubmit(async (values) => {
      formError.value = null

      try {
        await action(values)
      } catch (error) {
        const apiError = toApiError(error)

        for (const fieldError of apiError.fieldErrors) {
          if (fieldError.field in form.values) {
            form.setFieldError(fieldError.field as Path<TValues>, 'validation.invalid')
          }
        }

        formError.value = apiError.code

        if (apiError.fieldErrors.length > 0) {
          onInvalid?.()
        }
      }
    }, onInvalid)
  }

  return {
    ...form,
    field,
    submit,
    formError,
  }
}
