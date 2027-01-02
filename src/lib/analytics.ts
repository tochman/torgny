// Google Analytics (US-1014): the only file that talks to Google (C1). Every function checks for itself that
// this build measures (NFR5) and that the visitor has said yes (FR4.1), so that no caller can forget it. What is
// measured is in FR3: pages, whether an article is read to the end, and links to other sites.
//
// A change in what is measured is a new question to the visitor (QUESTION_VERSION in statisticsChoice.ts) and a
// new version of the privacy policy.
import { readStatisticsChoice, validUntil } from './statisticsChoice';

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

/** Given only when the live site is built (NFR5). Without it there is no question and no measuring. */
export const measurementId = (): string | undefined =>
  import.meta.env.VITE_GA_MEASUREMENT_ID || undefined;

/** The ID, if the visitor may be measured now. */
const allowedId = (): string | undefined =>
  readStatisticsChoice()?.answer === 'yes' ? measurementId() : undefined;

/** Google's own switch. While it is on, the script sends nothing by itself either (FR2.3, FR4.3). */
function switchOff(id: string, isOff: boolean): void {
  (window as unknown as Record<string, unknown>)[`ga-disable-${id}`] = isOff;
}

/** Google's script only understands the real `arguments` object, not an array. */
function gtag(..._args: unknown[]): void {
  window.dataLayer ??= [];
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments);
}

interface OpenPage {
  address: string;
  /** What the browser's own address was, to see when the visitor has moved on. */
  path: string;
  isCounted: boolean;
  isEndCounted: boolean;
}

let openPage: OpenPage | undefined;
let lastCounted: string | undefined;
let isStarted = false;

/** Only the site that the visitor came from, never which page there (FR4.2). */
function cameFrom(): string {
  if (lastCounted !== undefined) return lastCounted;
  try {
    const { protocol, origin } = new URL(document.referrer);
    return /^https?:$/.test(protocol) ? `${origin}/` : '';
  } catch {
    // No referrer, which is the most common.
    return '';
  }
}

/** Fetches the script. If it is blocked or fails, the queue is never read, and nothing else happens (NFR2). */
function start(id: string, page: Record<string, string>): void {
  isStarted = true;
  const choice = readStatisticsChoice();
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted',
  });
  // Before `js`, and with `set`: at `js` the script starts, and it ignores what comes in `config`. In another
  // order it counts a page by itself with the browser's whole address, search words included, and _ga gets
  // Google's own lifetime. Tried with the real script on 2027-01-02.
  gtag('set', {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    // At most 12 months from the yes, and not renewed at each visit (FR5.5).
    cookie_update: false,
    cookie_expires: choice ? Math.floor((validUntil(choice) - Date.now()) / 1000) : 0,
    ...page,
  });
  gtag('js', new Date());
  gtag('config', id, { send_page_view: false });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.append(script);
}

/**
 * A public page is open. It is counted once, now or when the visitor says yes while it is open (FR3.1). The
 * address is the page's canonical one, so nothing after `?` or `#` can follow along (FR4.2).
 */
export function countPage(address: string, title: string): void {
  if (openPage?.address !== address) {
    openPage = {
      address,
      path: window.location.pathname,
      isCounted: false,
      isEndCounted: false,
    };
  }
  const id = allowedId();
  if (!id) return;
  switchOff(id, false);
  if (openPage.isCounted) return;
  openPage.isCounted = true;

  const page = { page_location: address, page_referrer: cameFrom(), page_title: title };
  // `set` too: Google's own events, such as user_engagement, would otherwise use the browser's address.
  if (isStarted) gtag('set', page);
  else start(id, page);
  gtag('event', 'page_view', page);
  lastCounted = address;
}

/**
 * The page has gone away. If the visitor has moved on, it is a new visit to come back to it. Otherwise it is
 * only drawn again, as after a change of language, and is not counted again (FR3.1).
 */
export function leavePage(): void {
  if (openPage && window.location.pathname !== openPage.path) openPage = undefined;
}

/** The reader has come to the end of the article's text: once for each visit to the page (FR3.2). */
export function countEndOfText(): void {
  if (!allowedId() || !openPage?.isCounted || openPage.isEndCounted) return;
  openPage.isEndCounted = true;
  gtag('event', 'read_to_end');
}

/** A link to another site was followed: only its domain name is sent (FR3.3). Not from a page that is not counted. */
export function countOutboundLink(
  link: Pick<HTMLAnchorElement, 'protocol' | 'host' | 'hostname'>,
): void {
  if (!allowedId() || !openPage?.isCounted) return;
  if (!/^https?:$/.test(link.protocol) || link.host === window.location.host) return;
  // Not `click`: Google reserves that name.
  gtag('event', 'outbound_click', { link_domain: link.hostname });
}

/** The visitor has left the public pages for the tool, where nothing is measured (FR4.3). */
export function pauseMeasuring(): void {
  const id = measurementId();
  if (id) switchOff(id, true);
}

/** Without a valid yes, Google's script is silenced and its cookies deleted, also old ones (FR2.3, FR4.1). */
export function stopWithoutYes(): void {
  const id = measurementId();
  if (!id || allowedId()) return;
  switchOff(id, true);
  const names = document.cookie
    .split('; ')
    .map((cookie) => cookie.split('=')[0] ?? '')
    .filter((name) => /^_ga(?:_|$)/.test(name));
  // Google sets them for the highest domain that the browser allows, and a cookie is only deleted for the same.
  const labels = window.location.hostname.split('.');
  const domains = labels.map((_, index) => `; domain=${labels.slice(index).join('.')}`);
  for (const name of names) {
    for (const domain of ['', ...domains]) {
      document.cookie = `${name}=; path=/; max-age=0${domain}`;
    }
  }
}
