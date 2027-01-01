import { useContext, useState, type CSSProperties, type SyntheticEvent } from 'react';
import { cachedImageStyle, detectImageStyle, type ImageStyle } from '../lib/imageStyle';
import { HALFTONE_CORNER, MOTIFS, motifFor } from '../lib/imageTreatment';
import { pictureSrcSet } from '../lib/pictureSizes';
import { PictureAddress, type ShownPicture } from './pictureAddress';

export interface TreatedImageProps {
  src: string;
  /** Missing alt text makes the image decorative (`alt=""`), FR3.2. */
  alt?: string;
  kind?: 'photo' | 'portrait';
  /** CSS aspect ratio such as "4 / 3", reserving space while loading (FR3.3). Omit when the parent sizes the image. */
  ratio?: string;
  /** How wide the image is shown, as in the `sizes` attribute. Given, a small screen gets a smaller file (NFR3). */
  sizes?: string;
  /** The largest image above the fold: load it eagerly with high priority (NFR3). */
  priority?: boolean;
  /** Not fetched yet: a more important picture goes first. The space is kept. */
  hold?: boolean;
  /** Called when the picture has loaded, or cannot be shown. */
  onSettled?: () => void;
  /** Visible on first load but not the main image: load eagerly at normal priority. */
  eager?: boolean;
  objectPosition?: string;
  className?: string;
  testId?: string;
  /** Varies the orange motif when the same photo appears in several places (e.g. the article slug). */
  motifKey?: string;
  /**
   * Dissolves the left edge into the surface behind (the text side of a card), as in
   * the reference images: always, from the tablet layout up, or only on desktop.
   */
  fadeEdge?: 'left' | 'left-md' | 'left-lg';
}

const FADE_CLASS: Record<NonNullable<TreatedImageProps['fadeEdge']>, string> = {
  left: '[mask-image:linear-gradient(to_right,transparent,black_30%)]',
  'left-md': 'md:[mask-image:linear-gradient(to_right,transparent,black_30%)]',
  'left-lg': 'lg:[mask-image:linear-gradient(to_right,transparent,black_30%)]',
};

/** Another origin is asked for CORS, so its pixels can be checked; same-origin needs nothing. */
function isCrossOrigin(src: string): boolean {
  return /^https?:\/\//i.test(src) && !src.startsWith(window.location.origin);
}

/**
 * Torgny's automatic image treatment (FR3.1).
 *
 * An image already in Torgny style (monochrome with the orange motif in it) is shown
 * as it is. Any other photo gets the treatment: bright, high-contrast monochrome; a
 * varied orange shape (slash, band, wedge, frame, underline or none; stable per image)
 * blended so it sits behind dark subjects, with halftone dots in it; a halftone field;
 * and fine grain. Until the image has loaded and been checked it is shown in plain
 * monochrome, so no shape appears and then vanishes.
 *
 * The shape and what is remembered about the style follow `src`, also when the file itself comes from
 * another place (PictureAddress).
 */
export function TreatedImage({
  src,
  alt = '',
  kind = 'photo',
  ratio,
  sizes,
  priority = false,
  hold = false,
  onSettled,
  eager = false,
  objectPosition,
  className = '',
  testId = 'treated-image',
  motifKey,
  fadeEdge,
}: TreatedImageProps) {
  const address = useContext(PictureAddress)(src);
  const shown: ShownPicture = hold ? {} : address;
  const [style, setStyle] = useState<ImageStyle | undefined>(() => cachedImageStyle(src));
  const [checkedSrc, setCheckedSrc] = useState(src);
  // Without an answer from the image service the picture itself is shown.
  const [smallerFailed, setSmallerFailed] = useState(false);
  // A host that refuses CORS gets one plain retry; its image is then treated as a photo.
  const [corsRefused, setCorsRefused] = useState(false);
  if (checkedSrc !== src) {
    setCheckedSrc(src);
    setStyle(cachedImageStyle(src));
    setSmallerFailed(false);
    setCorsRefused(false);
  }

  const srcSet =
    sizes && !smallerFailed && shown.src === src ? pictureSrcSet(src, ratio) : undefined;
  const crossOrigin = !corsRefused && isCrossOrigin(src) ? 'anonymous' : undefined;
  const onLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    setStyle(detectImageStyle(event.currentTarget, src));
    onSettled?.();
  };
  const onError = () => {
    if (srcSet) setSmallerFailed(true);
    else if (crossOrigin) setCorsRefused(true);
    else onSettled?.();
  };

  const pretreated = style === 'torgny';
  const motifName = motifFor(motifKey ?? src, kind);
  const motif = MOTIFS[motifName];
  const showTreatment = style === 'photo';
  const wrapperStyle: CSSProperties = ratio ? { aspectRatio: ratio } : {};
  const fadeClass = fadeEdge ? FADE_CLASS[fadeEdge] : '';

  return (
    <div
      className={`relative isolate overflow-hidden ${fadeEdge ? fadeClass : 'bg-border-soft'} ${ratio ? 'w-full' : 'h-full w-full'} ${className}`}
      style={wrapperStyle}
      data-testid={testId}
      data-motif={showTreatment ? motifName : undefined}
      data-image-style={style ?? 'checking'}
    >
      <img
        // Before src, so that the browser does not begin with the large file.
        sizes={srcSet && sizes}
        srcSet={srcSet}
        src={shown.src}
        alt={alt}
        crossOrigin={crossOrigin}
        loading={priority || eager ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        onLoad={onLoad}
        onError={onError}
        className={`absolute inset-0 h-full w-full object-cover transition-[filter] duration-200 motion-reduce:transition-none ${
          pretreated ? '' : 'grayscale contrast-125 brightness-110'
        } ${shown.src ? '' : 'text-transparent'}`}
        style={objectPosition ? { objectPosition } : undefined}
      />
      {showTreatment ? (
        <>
          <span
            aria-hidden="true"
            className={`treated-halftone absolute h-1/2 w-1/2 ${HALFTONE_CORNER[motif.halftone]}`}
          />
          {motif.clipPath ? (
            <>
              <span
                aria-hidden="true"
                className="treated-shape absolute inset-0 bg-accent"
                style={{ clipPath: motif.clipPath }}
              />
              <span
                aria-hidden="true"
                className="treated-halftone treated-shape-dots absolute inset-0"
                style={{ clipPath: motif.clipPath }}
              />
            </>
          ) : null}
        </>
      ) : null}
      {/* Grain is there from the first paint (it is a large background image, so adding
          it late would count as the page's main content arriving late); only an image
          already in Torgny style goes without it. */}
      {pretreated ? null : <span aria-hidden="true" className="treated-grain absolute inset-0" />}
      {shown.message && (
        <span className="absolute inset-0 grid place-items-center bg-surface-muted p-3 text-center text-meta font-semibold text-ink">
          {shown.message}
        </span>
      )}
    </div>
  );
}
