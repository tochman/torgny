// The tool's addresses.
export const LIST_PATH = '/redaktion';
export const PEOPLE_PATH = '/redaktion/skribenter';
/** Stands in the address of an article that is not saved yet. */
export const NEW_ARTICLE = 'ny';
export const articlePath = (id: string) => `/redaktion/artiklar/${id}`;

/** Sent along when only the address changes, not the page. */
export interface PlaceState {
  keepPlace?: boolean;
}
