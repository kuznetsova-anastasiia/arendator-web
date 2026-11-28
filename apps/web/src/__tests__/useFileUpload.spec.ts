import { describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/api/errors'
import { MAX_IMAGE_BYTES, useFileUpload } from '@/composables/useFileUpload'

function file(type: string, size = 10): File {
  return new File([new Uint8Array(size)], 'photo', { type })
}

type Send = (file: File, onProgress: (percent: number) => void) => Promise<string>

describe('useFileUpload', () => {
  it('accepts images within the size limit', () => {
    const { check } = useFileUpload()

    expect(check(file('image/jpeg'))).toBeNull()
    expect(check(file('image/heic'))).toBeNull()
  })

  it('rejects other file types and large files before sending', async () => {
    const { check, upload, error } = useFileUpload()
    const send = vi.fn<Send>()

    expect(check(file('application/pdf'))).toBe('FILE_INVALID_IMAGE')
    expect(check(file('image/png', MAX_IMAGE_BYTES + 1))).toBe('FILE_TOO_LARGE')

    expect(await upload(file('image/png', MAX_IMAGE_BYTES + 1), send)).toBeNull()
    expect(error.value).toBe('FILE_TOO_LARGE')
    expect(send).not.toHaveBeenCalled()
  })

  it('reports progress and returns the result', async () => {
    const { upload, progress, uploading } = useFileUpload()
    const seen: boolean[] = []

    const result = await upload(file('image/png'), async (_, onProgress) => {
      seen.push(uploading.value)
      onProgress(40)
      onProgress(100)
      return 'done'
    })

    expect(result).toBe('done')
    expect(seen).toEqual([true])
    expect(progress.value).toBe(100)
    expect(uploading.value).toBe(false)
  })

  it('keeps the server error code', async () => {
    const { upload, error } = useFileUpload()

    const result = await upload(file('image/png'), async () => {
      throw new ApiError(400, 'FILE_INVALID_IMAGE', 'bad image')
    })

    expect(result).toBeNull()
    expect(error.value).toBe('FILE_INVALID_IMAGE')
  })
})
