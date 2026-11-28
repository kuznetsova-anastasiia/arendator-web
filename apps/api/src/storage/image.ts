import { HttpStatus } from '@nestjs/common';
import sharp from 'sharp';

import { AppException } from '../common/app.exception.js';
import { ErrorCode } from '../common/error-codes.js';

export const AVATAR_SIZE = 512;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_INPUT_PIXELS = 40_000_000;
export const ALLOWED_IMAGE_FORMATS = ['jpeg', 'png', 'webp', 'heif', 'avif'];

function invalidImage(): AppException {
  return new AppException(
    HttpStatus.BAD_REQUEST,
    ErrorCode.InvalidImage,
    'File is not a supported image',
  );
}

export async function processAvatar(input: Buffer): Promise<Buffer> {
  let format: string | undefined;

  try {
    ({ format } = await sharp(input, {
      limitInputPixels: MAX_INPUT_PIXELS,
    }).metadata());
  } catch {
    throw invalidImage();
  }

  if (!format || !ALLOWED_IMAGE_FORMATS.includes(format)) {
    throw invalidImage();
  }

  try {
    return await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize(AVATAR_SIZE, AVATAR_SIZE, { fit: 'cover', position: 'attention' })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw invalidImage();
  }
}
