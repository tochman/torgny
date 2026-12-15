// Prepares an image before it is uploaded (FR5.1, FR5.2): checks the file, scales it down and
// draws it again. Only the picture is drawn, so position data and other hidden information in the
// file never leave the computer.
import { type Result, err, ok } from '../domain/article';

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_SIDE = 1600;
const WEBP_QUALITY = 0.82;
const JPEG_QUALITY = 0.85;

export type ImageFileError = 'type' | 'size' | 'unreadable';

export interface DecodedImage {
  width: number;
  height: number;
}

/** What the browser does. Tests pass their own, because jsdom can neither read nor draw images. */
export interface ImageTools<Image extends DecodedImage> {
  decode: (file: Blob) => Promise<Image>;
  /** Draws the image in the given size. Null, or another type, when the browser cannot make it. */
  encode: (image: Image, size: DecodedImage, type: string, quality: number) => Promise<Blob | null>;
}

const browserTools: ImageTools<ImageBitmap> = {
  // Turns the picture the right way up by itself when the camera was held sideways.
  decode: (file) => createImageBitmap(file),
  encode: (image, { width, height }, type, quality) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return Promise.resolve(null);
    // See-through parts become white; JPEG would make them black.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, width, height);
    return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  },
};

/** The size with the longest side at most 1,600 px. A small image is never made larger. */
export function scaledSize({ width, height }: DecodedImage): DecodedImage {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** prepareImage with the given tools. */
export async function prepareImageWith<Image extends DecodedImage>(
  file: Blob,
  tools: ImageTools<Image>,
): Promise<Result<Blob, ImageFileError>> {
  if (!IMAGE_TYPES.includes(file.type)) return err('type');
  if (file.size > MAX_FILE_BYTES) return err('size');
  try {
    const image = await tools.decode(file);
    const size = scaledSize(image);
    const webp = await tools.encode(image, size, 'image/webp', WEBP_QUALITY);
    if (webp?.type === 'image/webp') return ok(webp);
    // Safari can show WebP but not make it, and gives a PNG instead.
    const jpeg = await tools.encode(image, size, 'image/jpeg', JPEG_QUALITY);
    if (jpeg?.type === 'image/jpeg') return ok(jpeg);
  } catch {
    // A damaged file, or one that is not the kind of image its name says.
  }
  return err('unreadable');
}

export function prepareImage(file: Blob): Promise<Result<Blob, ImageFileError>> {
  return prepareImageWith(file, browserTools);
}
