// The orange motif and halftone on a treated image (FR3.1). Pure, so the
// treatment is the same on every visit and can be tested without rendering.
//
// docs/design/visual-identity.md, "Orange graphic motif": the slash is a device,
// not a fixed template. Vary direction, angle, width, length, placement and crop;
// it may be a slash, a band, a corner wedge, a frame or an underline, and it does
// not have to appear on every image. Never over the centre of a photo or a face.

type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

interface Motif {
  /** CSS clip-path for the orange shape; null means no orange on this image. */
  clipPath: string | null;
  /** Where the halftone field sits, away from the orange shape. */
  halftone: Corner;
}

/** Every motif keeps clear of the image centre. */
export const MOTIFS = {
  'slash-top-right': {
    clipPath: 'polygon(64% 0, 80% 0, 100% 30%, 100% 54%)',
    halftone: 'bottom-left',
  },
  'slash-bottom-left': {
    clipPath: 'polygon(0 46%, 0 70%, 20% 100%, 36% 100%)',
    halftone: 'top-right',
  },
  'slash-steep-right': {
    clipPath: 'polygon(80% 0, 88% 0, 76% 100%, 68% 100%)',
    halftone: 'top-left',
  },
  'slash-thin-top-left': {
    clipPath: 'polygon(0 22%, 0 31%, 31% 0, 22% 0)',
    halftone: 'bottom-right',
  },
  'band-bottom': { clipPath: 'polygon(0 88%, 100% 82%, 100% 91%, 0 97%)', halftone: 'top-right' },
  'band-left': { clipPath: 'polygon(0 0, 7% 0, 7% 100%, 0 100%)', halftone: 'top-right' },
  'wedge-top-left': { clipPath: 'polygon(0 0, 30% 0, 0 44%)', halftone: 'bottom-right' },
  'wedge-bottom-right': {
    clipPath: 'polygon(100% 56%, 100% 100%, 64% 100%)',
    halftone: 'top-left',
  },
  'frame-bottom-left': {
    clipPath: 'polygon(0 0, 4% 0, 4% 95%, 62% 95%, 62% 100%, 0 100%)',
    halftone: 'top-right',
  },
  underline: { clipPath: 'polygon(6% 92%, 44% 92%, 44% 96%, 6% 96%)', halftone: 'top-left' },
  none: { clipPath: null, halftone: 'bottom-left' },
} as const satisfies Record<string, Motif>;
export type MotifName = keyof typeof MOTIFS;

const PHOTO_MOTIFS: MotifName[] = [
  'slash-top-right',
  'band-bottom',
  'wedge-top-left',
  'slash-steep-right',
  'frame-bottom-left',
  'slash-bottom-left',
  'band-left',
  'wedge-bottom-right',
  'slash-thin-top-left',
  'underline',
  'none',
];
// Faces sit high and central in a portrait: keep any shape to the lower edge or corners.
const PORTRAIT_MOTIFS: MotifName[] = [
  'wedge-bottom-right',
  'slash-bottom-left',
  'band-bottom',
  'underline',
  'frame-bottom-left',
  'none',
];

export const HALFTONE_CORNER: Record<Corner, string> = {
  'bottom-left': 'bottom-0 left-0 [mask-image:linear-gradient(to_top_right,black,transparent_70%)]',
  'bottom-right':
    'bottom-0 right-0 [mask-image:linear-gradient(to_top_left,black,transparent_70%)]',
  'top-left': 'top-0 left-0 [mask-image:linear-gradient(to_bottom_right,black,transparent_70%)]',
  'top-right': 'top-0 right-0 [mask-image:linear-gradient(to_bottom_left,black,transparent_70%)]',
};

/** A small, stable string hash (FNV-1a), so an image is treated the same on every visit. */
export function stableHash(value: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * The motif for one image. `key` is the image URL, or something more specific
 * (such as the article slug) when the same photo is shown in several places,
 * so repeated photos do not all carry the same shape.
 */
export function motifFor(key: string, kind: 'photo' | 'portrait'): MotifName {
  const motifs = kind === 'portrait' ? PORTRAIT_MOTIFS : PHOTO_MOTIFS;
  return motifs[stableHash(key) % motifs.length] ?? 'none';
}
