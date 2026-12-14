import type { Translate } from '../i18n/language';

/** "1 artikel" / "3 artiklar" in the interface language. */
export function articleCount(t: Translate, count: number): string {
  return t(count === 1 ? 'contributor.articles.one' : 'contributor.articles.other', { count });
}
