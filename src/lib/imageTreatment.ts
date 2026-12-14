// The orange motif and halftone on a treated image (FR3.1). Pure, so the
// treatment is the same on every visit and can be tested without rendering.
//
// docs/design/visual-identity.md, "Orange graphic motif": the slash is a device,
// not a fixed template. Vary direction, angle, width, length, placement and crop;
// it may be a slash, a band, a corner wedge, a frame or an underline, and it does
// not have to appear on every image. Orange is framing or emphasis, never a filter
// over a face.
//
// As in the reference images, the shape reads as sitting behind the subject: it is
// blended with multiply, so it shows on the light background and dark subjects stay
// dark in front of it, and it carries its own halftone dots.

type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

interface Motif {
  /** CSS clip-path for the orange shape; null means no orange on this image. */
  clipPath: string | null;
  /** Where the halftone field sits, away from the orange shape. */
  halftone: Corner;
}

export const MOTIFS = {
  'slash-rising': {
    clipPath: 'polygon(34% 100%, 56% 100%, 100% 30%, 100% 6%)',
    halftone: 'top-left',
  },
  'slash-falling': {
    clipPath: 'polygon(0 14%, 0 40%, 44% 100%, 68% 100%)',
    halftone: 'top-right',
  },
  'slash-steep': {
    clipPath: 'polygon(66% 0, 86% 0, 70% 100%, 50% 100%)',
    halftone: 'bottom-left',
  },
  'wedge-bottom-left': { clipPath: 'polygon(0 46%, 0 100%, 48% 100%)', halftone: 'top-right' },
  'wedge-top-right': { clipPath: 'polygon(52% 0, 100% 0, 100% 50%)', halftone: 'bottom-left' },
  'wedge-bottom-right': {
    clipPath: 'polygon(100% 42%, 100% 100%, 44% 100%)',
    halftone: 'top-left',
  },
  'band-bottom': {
    clipPath: 'polygon(0 80%, 100% 70%, 100% 86%, 0 96%)',
    halftone: 'top-right',
  },
  'band-vertical': {
    clipPath: 'polygon(72% 0, 88% 0, 88% 100%, 72% 100%)',
    halftone: 'bottom-left',
  },
  'slash-lower-left': {
    clipPath: 'polygon(0 56%, 0 82%, 22% 100%, 48% 100%)',
    halftone: 'top-right',
  },
  'frame-corner': {
    clipPath: 'polygon(0 0, 6% 0, 6% 92%, 60% 92%, 60% 100%, 0 100%)',
    halftone: 'top-right',
  },
  underline: { clipPath: 'polygon(0 92%, 50% 92%, 50% 100%, 0 100%)', halftone: 'top-left' },
  none: { clipPath: null, halftone: 'bottom-left' },
} as const satisfies Record<string, Motif>;
export type MotifName = keyof typeof MOTIFS;

const PHOTO_MOTIFS: MotifName[] = [
  'slash-rising',
  'wedge-top-right',
  'band-bottom',
  'slash-falling',
  'wedge-bottom-left',
  'slash-steep',
  'band-vertical',
  'frame-corner',
  'wedge-bottom-right',
  'underline',
  'none',
];
// Faces sit high and central in a portrait: keep any shape to the lower edge or corners.
export const PORTRAIT_MOTIFS: MotifName[] = [
  'wedge-bottom-right',
  'slash-lower-left',
  'band-bottom',
  'underline',
  'frame-corner',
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
