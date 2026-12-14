import { SECTIONS } from '../domain/article';
import type { MessageKey } from '../i18n/dictionaries';

export interface NavItem {
  to: string;
  labelKey: MessageKey;
  testId: string;
}

/** The six navigation items, in order (FR4.1). */
export const NAV_ITEMS: NavItem[] = [
  ...SECTIONS.map((section) => ({
    to: `/${section}`,
    labelKey: `section.${section}` as MessageKey,
    testId: `nav-${section}`,
  })),
  { to: '/skribenter', labelKey: 'nav.contributors', testId: 'nav-skribenter' },
];

export const WORDMARK_URL = '/torgny-wordmark.svg';
