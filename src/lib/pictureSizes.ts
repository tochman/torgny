// Smaller copies of Torgny's own pictures from Netlify's image service, so that a phone does not fetch
// a file made for a large screen (NFR3). netlify.toml limits which pictures the service takes.

const WIDTHS = [200, 400, 750, 1080, 1600];
const STORED_IMAGES = '/storage/v1/object/public/images/';

/**
 * The `srcset` for a picture, or undefined when it has to be fetched as it is. That goes for contributors'
 * pictures (/bilder/), because the service would keep its copy after the text is taken down (US-0201,
 * NFR2.9), and for other sites' pictures, which the service refuses.
 *
 * With a ratio such as "16 / 10", what the page would hide is cut away too.
 */
export function pictureSrcSet(src: string, ratio?: string): string | undefined {
  const storage = `${(import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/+$/, '')}${STORED_IMAGES}`;
  if (!src.startsWith('/images/') && !(src.startsWith('https://') && src.startsWith(storage))) {
    return undefined;
  }
  const [across = 0, down = 0] = ratio?.split('/').map(Number) ?? [];
  return WIDTHS.map((width) => {
    const query = new URLSearchParams({ url: src, w: String(width) });
    if (across > 0 && down > 0) {
      query.set('h', String(Math.round((width * down) / across)));
      query.set('fit', 'cover');
    }
    query.set('q', '60');
    return `/.netlify/images?${query} ${width}w`;
  }).join(', ');
}
