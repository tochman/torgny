// @vitest-environment jsdom
// @vitest-environment-options { "url": "https://www.torgny.example/eu?q=hemligt#del" }
// What is put in Google's queue. Google's script is never run, and jsdom does not fetch it (US-1014 NFR6).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STATISTICS_STORAGE_KEY, saveStatisticsChoice } from './statisticsChoice';

const ID = 'G-TEST';
const ORIGIN = 'https://www.torgny.example';
const DAY = 24 * 60 * 60;

/** A fresh module for each test, as after a reload. */
let analytics: typeof import('./analytics');

const queue = () => (window.dataLayer ?? []).map((entry) => [...(entry as IArguments)]);
const events = () =>
  queue()
    .filter(([command]) => command === 'event')
    .map(([, name, fields]) => [name, fields] as [string, Record<string, string> | undefined]);
const pages = () => events().filter(([name]) => name === 'page_view');
const script = () => document.head.querySelector('script[src*="googletagmanager"]');
const isOff = () => (window as unknown as Record<string, unknown>)[`ga-disable-${ID}`];
const cameFrom = (referrer: string) =>
  Object.defineProperty(document, 'referrer', { configurable: true, value: referrer });
const link = (href: string) => Object.assign(document.createElement('a'), { href });

describe('Google Analytics', () => {
  beforeEach(async () => {
    vi.stubEnv('VITE_GA_MEASUREMENT_ID', ID);
    vi.resetModules();
    analytics = await import('./analytics');
    saveStatisticsChoice('yes');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
    script()?.remove();
    delete window.dataLayer;
    Reflect.deleteProperty(window, `ga-disable-${ID}`);
    Reflect.deleteProperty(document, 'referrer');
    window.history.replaceState(null, '', '/eu');
  });

  it.each([
    ['no answer', () => window.localStorage.removeItem(STATISTICS_STORAGE_KEY)],
    ['a no', () => saveStatisticsChoice('no')],
    ['a build without an ID', () => vi.stubEnv('VITE_GA_MEASUREMENT_ID', '')],
  ])('does nothing at all with %s (FR4.1, NFR5)', (_, prepare) => {
    prepare();
    analytics.countPage(`${ORIGIN}/eu`, 'EU – Torgny');
    analytics.countEndOfText();
    analytics.countOutboundLink(link('https://example.org/'));
    expect(script()).toBeNull();
    expect(window.dataLayer).toBeUndefined();
  });

  it('starts at the first page after a yes, without advertising, with clean addresses (FR3.1, FR4.2, FR4.5)', () => {
    cameFrom('https://sok.example/resultat?q=namn');
    analytics.countPage(`${ORIGIN}/eu`, 'EU – Torgny');

    const page = {
      page_location: `${ORIGIN}/eu`,
      page_referrer: 'https://sok.example/',
      page_title: 'EU – Torgny',
    };
    expect(queue()).toEqual([
      [
        'consent',
        'default',
        {
          ad_storage: 'denied',
          ad_user_data: 'denied',
          ad_personalization: 'denied',
          analytics_storage: 'granted',
        },
      ],
      [
        'set',
        expect.objectContaining({
          send_page_view: false,
          allow_google_signals: false,
          allow_ad_personalization_signals: false,
          cookie_update: false,
          ...page,
        }),
      ],
      // After the settings: Google's script starts here, and would otherwise count the real address.
      ['js', expect.any(Date)],
      ['config', ID, { send_page_view: false }],
      ['event', 'page_view', page],
    ]);
    // Google's script does not understand arrays.
    expect(Object.prototype.toString.call(window.dataLayer?.[0])).toBe('[object Arguments]');
    expect(script()).toHaveAttribute('src', `https://www.googletagmanager.com/gtag/js?id=${ID}`);
    expect(JSON.stringify(queue())).not.toMatch(/hemligt|namn|#/);
  });

  it.each(['', 'android-app://com.example.reader/', 'inte en adress'])(
    'tells no site when the visitor came from "%s" (FR4.2)',
    (referrer) => {
      cameFrom(referrer);
      analytics.countPage(`${ORIGIN}/eu`, 'EU');
      expect(pages()[0]?.[1]?.page_referrer).toBe('');
    },
  );

  it('counts the next page with the one before as referrer, and sets it for what Google sends by itself (FR3.1)', () => {
    analytics.countPage(`${ORIGIN}/eu`, 'EU');
    window.history.pushState(null, '', '/sok?q=energi');
    analytics.leavePage();
    analytics.countPage(`${ORIGIN}/sok`, 'Sök');
    const next = {
      page_location: `${ORIGIN}/sok`,
      page_referrer: `${ORIGIN}/eu`,
      page_title: 'Sök',
    };
    expect(queue().slice(-2)).toEqual([
      ['set', next],
      ['event', 'page_view', next],
    ]);
    expect(document.head.querySelectorAll('script[src*="googletagmanager"]')).toHaveLength(1);
  });

  it('counts a page that is drawn again once, and a page that is come back to twice (FR3.1, FR4.3)', () => {
    analytics.countPage(`${ORIGIN}/eu`, 'EU – Torgny');
    // As StrictMode, a change of language and a filter do.
    analytics.leavePage();
    window.history.replaceState(null, '', '/eu?format=notice');
    analytics.leavePage();
    analytics.countPage(`${ORIGIN}/eu`, 'EU – Torgny in English');
    expect(pages()).toHaveLength(1);

    window.history.pushState(null, '', '/redaktion');
    analytics.leavePage();
    analytics.pauseMeasuring();
    expect(isOff()).toBe(true);
    window.history.pushState(null, '', '/eu');
    analytics.countPage(`${ORIGIN}/eu`, 'EU – Torgny');
    expect(isOff()).toBe(false);
    expect(pages()).toHaveLength(2);
  });

  it('counts a page that was open before the yes, once (FR3.1)', () => {
    saveStatisticsChoice('no');
    analytics.countPage(`${ORIGIN}/eu`, 'EU');
    saveStatisticsChoice('yes');
    analytics.countPage(`${ORIGIN}/eu`, 'EU');
    analytics.countPage(`${ORIGIN}/eu`, 'EU');
    expect(pages()).toHaveLength(1);
  });

  it('counts the end of the text once for each visit to a page (FR3.2)', () => {
    const ends = () => events().filter(([name]) => name === 'read_to_end');
    analytics.countEndOfText();
    expect(ends()).toHaveLength(0);
    analytics.countPage(`${ORIGIN}/articles/a`, 'A');
    analytics.countEndOfText();
    analytics.countEndOfText();
    expect(ends()).toEqual([['read_to_end', undefined]]);
    analytics.countPage(`${ORIGIN}/articles/b`, 'B');
    analytics.countEndOfText();
    expect(ends()).toHaveLength(2);
  });

  it('counts links to other sites with only the domain name (FR3.3)', () => {
    analytics.countPage(`${ORIGIN}/eu`, 'EU');
    for (const href of [
      'https://news.example.org/a/hemlig?person=1#x',
      `${ORIGIN}/politik`,
      'mailto:nagon@example.org',
      'tel:+46700000000',
    ]) {
      analytics.countOutboundLink(link(href));
    }
    expect(events().slice(1)).toEqual([['outbound_click', { link_domain: 'news.example.org' }]]);
  });

  it('gives the cookies the time that is left of the 12 months (FR5.5)', () => {
    vi.useFakeTimers({ now: new Date('2027-01-02T12:00:00Z') });
    saveStatisticsChoice('yes');
    vi.setSystemTime(new Date('2027-04-12T12:00:00Z'));
    analytics.countPage(`${ORIGIN}/eu`, 'EU');
    expect(queue()[1]?.[1]).toMatchObject({ cookie_expires: (365 - 100) * DAY });
  });

  it('stops at once when a yes is withdrawn, and deletes only its cookies, also on the domain above (FR2.3)', () => {
    analytics.countPage(`${ORIGIN}/eu`, 'EU');
    document.cookie = '_ga=GA1.1.1.1; path=/; domain=torgny.example';
    document.cookie = '_ga_TEST=GS2.1; path=/; domain=torgny.example';
    document.cookie = '_ga_OLD=GS1.1; path=/';
    document.cookie = '_gallery=kvar; path=/';
    analytics.stopWithoutYes();
    expect(document.cookie).toContain('_ga=');

    saveStatisticsChoice('no');
    analytics.stopWithoutYes();
    expect(document.cookie).toBe('_gallery=kvar');
    expect(isOff()).toBe(true);
    analytics.countPage(`${ORIGIN}/politik`, 'Politik');
    analytics.countOutboundLink(link('https://example.org/'));
    expect(events()).toHaveLength(1);
  });
});
