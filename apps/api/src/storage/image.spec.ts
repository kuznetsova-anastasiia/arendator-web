import sharp from 'sharp';

import { AppException } from '../common/app.exception.js';
import { AVATAR_SIZE, processAvatar } from './image.js';

function photo(width: number, height: number): Promise<Buffer> {
  return sharp({
    create: { width, height, channels: 3, background: '#4a7c59' },
  })
    .jpeg()
    .withExif({
      IFD0: { Copyright: 'Owner' },
      IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '50/1 27/1 0/1' },
    })
    .toBuffer();
}

describe('processAvatar', () => {
  it('crops the image to a square WebP', async () => {
    const output = await processAvatar(await photo(1200, 800));
    const metadata = await sharp(output).metadata();

    expect(metadata.format).toBe('webp');
    expect(metadata.width).toBe(AVATAR_SIZE);
    expect(metadata.height).toBe(AVATAR_SIZE);
  });

  it('removes EXIF data including GPS coordinates', async () => {
    const input = await photo(600, 600);
    expect((await sharp(input).metadata()).exif).toBeDefined();

    const output = await processAvatar(input);

    expect((await sharp(output).metadata()).exif).toBeUndefined();
  });

  it('rejects files that are not images', async () => {
    await expect(
      processAvatar(Buffer.from('MZ fake executable renamed to .jpg')),
    ).rejects.toBeInstanceOf(AppException);
  });

  it('rejects unsupported image formats', async () => {
    const gif = await sharp({
      create: { width: 10, height: 10, channels: 3, background: '#000' },
    })
      .gif()
      .toBuffer();

    await expect(processAvatar(gif)).rejects.toBeInstanceOf(AppException);
  });
});
