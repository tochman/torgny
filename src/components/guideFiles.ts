// What the page says about the files in public/guide/ (US-0214). src/guide/guide.test.ts compares it with the
// files, so a film or a guidebook that is made again is noticed.
export const GUIDE_URL = '/guide/skriva-for-torgny.pdf';
/** The size of the guidebook in whole megabytes. */
export const GUIDE_MB = 6;
/** The length of each film. Film 1 is /guide/film-1.mp4, and so on. */
export const FILM_SECONDS = [53, 54, 42, 49] as const;
