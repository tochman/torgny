import { afterEach, describe, expect, it, vi } from 'vitest';
import { cachedImageStyle, classifyPixels, detectImageStyle, SAMPLE_SIZE } from './imageStyle';

type Rgb = [number, number, number];

/** RGBA pixel data made of the given colours in the given shares. */
function pixels(parts: Array<[Rgb, number]>, total = 1000): Uint8ClampedArray {
  const data = new Uint8ClampedArray(total * 4);
  let offset = 0;
  for (const [[r, g, b], share] of parts) {
    const count = Math.round(total * share);
    for (let index = 0; index < count && offset < data.length; index += 1) {
      data.set([r, g, b, 255], offset);
      offset += 4;
    }
  }
  return data;
}

const ORANGE: Rgb = [255, 130, 0];
const OLD_ORANGE: Rgb = [255, 90, 0];
const GREY: Rgb = [128, 128, 128];
const BLUE: Rgb = [30, 80, 200];
const GREEN: Rgb = [40, 160, 60];

describe('classifyPixels (FR3.1)', () => {
  it('recognises a monochrome image carrying the orange motif as Torgny style', () => {
    expect(
      classifyPixels(
        pixels([
          [ORANGE, 0.18],
          [GREY, 0.82],
        ]),
      ),
    ).toBe('torgny');
    expect(
      classifyPixels(
        pixels([
          [OLD_ORANGE, 0.14],
          [GREY, 0.86],
        ]),
      ),
    ).toBe('torgny');
  });

  it('treats a colour photo as a photo, even one with some orange in it', () => {
    expect(
      classifyPixels(
        pixels([
          [BLUE, 0.4],
          [GREEN, 0.3],
          [GREY, 0.3],
        ]),
      ),
    ).toBe('photo');
    expect(
      classifyPixels(
        pixels([
          [ORANGE, 0.2],
          [BLUE, 0.2],
          [GREY, 0.6],
        ]),
      ),
    ).toBe('photo');
  });

  it('treats a plain monochrome photo as a photo (it still needs the motif)', () => {
    expect(classifyPixels(pixels([[GREY, 1]]))).toBe('photo');
  });

  it('needs more than a speck of orange', () => {
    expect(
      classifyPixels(
        pixels([
          [ORANGE, 0.01],
          [GREY, 0.99],
        ]),
      ),
    ).toBe('photo');
  });

  it('ignores transparent pixels and treats an empty image as a photo', () => {
    expect(classifyPixels(new Uint8ClampedArray(400))).toBe('photo');
  });
});

describe('detectImageStyle', () => {
  afterEach(() => vi.restoreAllMocks());

  function fakeCanvas(getImageData: () => { data: Uint8ClampedArray }) {
    const context = { drawImage: vi.fn(), getImageData: vi.fn(getImageData) };
    const canvas = { width: 0, height: 0, getContext: vi.fn(() => context) };
    const create = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) =>
      tag === 'canvas' ? (canvas as unknown as HTMLCanvasElement) : create(tag),
    );
    return { canvas, context };
  }

  it('reads a small sample of the image and remembers the result per URL', () => {
    const { canvas, context } = fakeCanvas(() => ({
      data: pixels(
        [
          [ORANGE, 0.2],
          [GREY, 0.8],
        ],
        SAMPLE_SIZE * SAMPLE_SIZE,
      ),
    }));
    const image = new Image();
    expect(detectImageStyle(image, '/pretreated-a.webp')).toBe('torgny');
    expect(canvas.width).toBe(SAMPLE_SIZE);
    expect(context.drawImage).toHaveBeenCalledWith(image, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
    expect(cachedImageStyle('/pretreated-a.webp')).toBe('torgny');
    expect(detectImageStyle(image, '/pretreated-a.webp')).toBe('torgny');
    expect(context.getImageData).toHaveBeenCalledTimes(1);
  });

  it('counts an image whose pixels cannot be read (another origin, no CORS) as a photo', () => {
    fakeCanvas(() => {
      throw new DOMException('The canvas has been tainted', 'SecurityError');
    });
    expect(detectImageStyle(new Image(), 'https://other.example/x.jpg')).toBe('photo');
  });

  it('counts an image as a photo when no canvas is available', () => {
    const create = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) =>
      tag === 'canvas' ? ({ getContext: () => null } as unknown as HTMLCanvasElement) : create(tag),
    );
    expect(detectImageStyle(new Image(), '/no-canvas.webp')).toBe('photo');
  });
});
