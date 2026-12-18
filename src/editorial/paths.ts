// The tool's addresses.
export const LIST_PATH = '/redaktion';
export const PEOPLE_PATH = '/redaktion/skribenter';
export const ANALYSES_PATH = '/redaktion/analyser';
/** Torgny's attitude to the parties (US-0713). */
export const ATTITUDES_PATH = '/redaktion/partier';
export const analysisPath = (id: string) => `${ANALYSES_PATH}/${id}`;
/** Stands in the address of an article that is not saved yet. */
export const NEW_ARTICLE = 'ny';
export const articlePath = (id: string) => `/redaktion/artiklar/${id}`;

/** Sent along when only the address changes, not the page. */
export interface PlaceState {
  keepPlace?: boolean;
  /** An article was just deleted for good; "images_left": some of its files remain (US-0612 NFR2). */
  deleted?: 'done' | 'images_left';
}
