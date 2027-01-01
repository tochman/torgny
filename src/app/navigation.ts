import { SECTIONS } from '../domain/article';
import type { SectionPageKey } from '../pages/SectionPage';
import type { MessageKey } from '../i18n/dictionaries';

/** The invitation to write, with the films and the guide for contributors (US-0213, US-0214). */
export const CONTRIBUTORS_PATH = '/skribenter';

export interface NavItem {
  to: string;
  labelKey: MessageKey;
  testId: string;
}

/** The sections in order, with the Sverige page directly after EU (FR3.1). */
export const SECTION_PAGES: SectionPageKey[] = SECTIONS.flatMap((section): SectionPageKey[] =>
  section === 'eu' ? ['eu', 'sverige'] : [section],
);

/** The seven navigation items, in order (FR4.1). */
export const NAV_ITEMS: NavItem[] = [
  ...SECTION_PAGES.map((section) => ({
    to: `/${section}`,
    labelKey: `section.${section}` as MessageKey,
    testId: `nav-${section}`,
  })),
  { to: CONTRIBUTORS_PATH, labelKey: 'nav.contributors', testId: 'nav-skribenter' },
];

export const SEARCH_PATH = '/sok';
/** What the reader has saved in this browser (US-0106 FR2.1). */
export const READING_LIST_PATH = '/laslista';
export const ABOUT_PATH = '/om-torgny';
/** The contact section of the About page (FR4.1). */
export const CONTACT_PATH = `${ABOUT_PATH}#kontakt`;
/** The page exists only when the editorial line has been approved (drafts FR1.1). */
export const EDITORIAL_LINE_PATH = '/redaktionell-linje';
export const PRIVACY_PATH = '/integritetspolicy';
/** The terms for contributors (US-0201). The e-mails to contributors have the same address. */
export const CONTRIBUTOR_TERMS_PATH = '/skribentvillkor';

export const WORDMARK_URL = '/torgny-wordmark.svg';
