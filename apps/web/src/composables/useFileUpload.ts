import { ref } from 'vue'

import { toApiError } from '@/api/errors'
import type { ApiErrorCode } from '@/api/types'

export const IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'image/avif',
]
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

interface FileUploadOptions {
  accept?: string[]
  maxBytes?: number
}

export function useFileUpload(options: FileUploadOptions = {}) {
  const accept = options.accept ?? IMAGE_TYPES
  const maxBytes = options.maxBytes ?? MAX_IMAGE_BYTES

  const uploading = ref(false)
  const progress = ref(0)
  const error = ref<ApiErrorCode | null>(null)

  function check(file: File): ApiErrorCode | null {
    if (file.type && !accept.includes(file.type)) {
      return 'FILE_INVALID_IMAGE'
    }

    if (file.size > maxBytes) {
      return 'FILE_TOO_LARGE'
    }

    return null
  }

  async function upload<T>(
    file: File,
    send: (file: File, onProgress: (percent: number) => void) => Promise<T>,
  ): Promise<T | null> {
    error.value = check(file)

    if (error.value) {
      return null
    }

    uploading.value = true
    progress.value = 0

    try {
      return await send(file, (percent) => {
        progress.value = percent
      })
    } catch (caught) {
      error.value = toApiError(caught).code
      return null
    } finally {
      uploading.value = false
    }
  }

  return { uploading, progress, error, accept, maxBytes, check, upload }
}
