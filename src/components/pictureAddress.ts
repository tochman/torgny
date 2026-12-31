import { createContext } from 'react';

/** What stands in a picture's place. */
export interface ShownPicture {
  /** The address to fetch the file from. Missing while there is no file to show. */
  src?: string;
  /** Said in the picture's place when it cannot be shown. */
  message?: string;
}

/**
 * Where the file for an address in an article is fetched from. On the site always from the address itself.
 * The editor tool gives another answer for pictures that are not public yet (US-0201).
 */
export const PictureAddress = createContext<(stored: string) => ShownPicture>((stored) => ({
  src: stored,
}));
