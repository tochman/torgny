import type { CSSProperties } from 'react';
import { HALFTONE_CORNER, MOTIFS, motifFor } from '../lib/imageTreatment';

export interface TreatedImageProps {
  src: string;
  /** Missing alt text makes the image decorative (`alt=""`), FR3.2. */
  alt?: string;
  kind?: 'photo' | 'portrait';
  /** CSS aspect ratio such as "4 / 3", reserving space while loading (FR3.3). Omit when the parent sizes the image. */
  ratio?: string;
  /** The largest image above the fold: load it eagerly with high priority (NFR3). */
  priority?: boolean;
  /** Visible on first load but not the main image: load eagerly at normal priority. */
  eager?: boolean;
  objectPosition?: string;
  className?: string;
  testId?: string;
  /** Varies the orange motif when the same photo appears in several places (e.g. the article slug). */
  motifKey?: string;
}

/**
 * Torgny's automatic image treatment (FR3.1): monochrome photo with raised contrast,
 * a varied orange motif (slash, band, wedge, frame, underline or none; stable per image),
 * a halftone corner and fine grain.
 * Editors upload ordinary photos; the treatment is applied here.
 */
export function TreatedImage({
  src,
  alt = '',
  kind = 'photo',
  ratio,
  priority = false,
  eager = false,
  objectPosition,
  className = '',
  testId = 'treated-image',
  motifKey,
}: TreatedImageProps) {
  const motifName = motifFor(motifKey ?? src, kind);
  const motif = MOTIFS[motifName];
  const style: CSSProperties = ratio ? { aspectRatio: ratio } : {};
  return (
    <div
      className={`relative overflow-hidden bg-border-soft ${ratio ? 'w-full' : 'h-full w-full'} ${className}`}
      style={style}
      data-testid={testId}
      data-motif={motifName}
    >
      <img
        src={src}
        alt={alt}
        loading={priority || eager ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        className="absolute inset-0 h-full w-full object-cover grayscale contrast-115"
        style={objectPosition ? { objectPosition } : undefined}
      />
      <span
        aria-hidden="true"
        className={`treated-halftone absolute h-2/5 w-2/5 ${HALFTONE_CORNER[motif.halftone]}`}
      />
      {motif.clipPath ? (
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-accent"
          style={{ clipPath: motif.clipPath }}
        />
      ) : null}
      <span aria-hidden="true" className="treated-grain absolute inset-0" />
    </div>
  );
}
