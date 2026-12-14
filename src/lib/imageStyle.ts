// Detects images that are already in Torgny style (FR3.1): monochrome with the
// orange motif already in them, like the reference portraits in assets/design.
// Those are shown as they are; the automatic treatment would grey out their
// orange and add a second motif on top.

export type ImageStyle = 'torgny' | 'photo';

/** Pixels sampled per side: enough to see a motif, cheap to read. */
export const SAMPLE_SIZE = 48;
/** At least this share of the image is Torgny orange... */
export const MIN_ORANGE_SHARE = 0.03;
/** ...and at most this share is any other colour. */
export const MAX_OTHER_COLOUR_SHARE = 0.05;

function hueSaturationValue(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const value = max / 255;
  const saturation = max === 0 ? 0 : delta / max;
  if (delta === 0) return [0, saturation, value];
  let hue: number;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  hue *= 60;
  if (hue < 0) hue += 360;
  return [hue, saturation, value];
}

/**
 * Classifies RGBA pixel data. Torgny style means: a visible share of signal orange
 * (old #FF5A00 to the current #FF8200, with halftone and grain variations) and almost no other colour.
 */
export function classifyPixels(data: ArrayLike<number>): ImageStyle {
  let pixels = 0;
  let orange = 0;
  let otherColour = 0;
  for (let index = 0; index + 3 < data.length; index += 4) {
    const alpha = data[index + 3] ?? 0;
    if (alpha < 128) continue;
    pixels += 1;
    const [hue, saturation, value] = hueSaturationValue(
      data[index] ?? 0,
      data[index + 1] ?? 0,
      data[index + 2] ?? 0,
    );
    if (hue >= 10 && hue <= 40 && saturation > 0.6 && value > 0.6) orange += 1;
    else if (saturation > 0.25 && value > 0.25) otherColour += 1;
  }
  if (pixels === 0) return 'photo';
  return orange / pixels >= MIN_ORANGE_SHARE && otherColour / pixels <= MAX_OTHER_COLOUR_SHARE
    ? 'torgny'
    : 'photo';
}

const cache = new Map<string, ImageStyle>();

/** The style already detected for this image URL, if any (so revisits render at once). */
export function cachedImageStyle(src: string): ImageStyle | undefined {
  return cache.get(src);
}

/**
 * Reads a loaded image's pixels through a small canvas. An image the browser will not
 * let the page read (another origin without CORS) cannot be checked, so it counts as
 * an ordinary photo and gets the treatment.
 */
export function detectImageStyle(image: HTMLImageElement, src: string): ImageStyle {
  const known = cache.get(src);
  if (known) return known;
  let style: ImageStyle = 'photo';
  try {
    const canvas = document.createElement('canvas');
    canvas.width = SAMPLE_SIZE;
    canvas.height = SAMPLE_SIZE;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (context) {
      context.drawImage(image, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
      style = classifyPixels(context.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data);
    }
  } catch {
    style = 'photo';
  }
  cache.set(src, style);
  return style;
}
