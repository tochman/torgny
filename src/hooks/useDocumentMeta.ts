// Sets document metadata for a page and restores the previous values on unmount (FR1.4).
import { useEffect } from 'react';

export { OG_LOCALES } from '../preview/linkPreview';

export interface DocumentMeta {
  title: string;
  /** The title when the page is shared, if it is not the same (US-0111). */
  ogTitle?: string;
  /**
   * Page language. Pages leave it out: `<html lang>` follows the interface language,
   * set by LanguageProvider (Implement the Torgny design, FR5.3).
   */
  lang?: string;
  description?: string;
  canonicalUrl?: string;
  /** The page's address in each language, by language code (translations FR3.6). */
  alternates?: Record<string, string>;
  ogLocale?: string;
  robots?: string;
}

type Restore = () => void;

function setHeadElement(
  selector: string,
  create: () => HTMLElement,
  attribute: string,
  value: string | undefined,
): Restore {
  if (value === undefined) return () => undefined;

  let element = document.head.querySelector<HTMLElement>(selector);
  const created = element === null;
  if (element === null) {
    element = create();
    document.head.appendChild(element);
  }
  const previous = element.getAttribute(attribute);
  element.setAttribute(attribute, value);

  const target = element;
  return () => {
    if (created) {
      target.remove();
    } else if (previous === null) {
      target.removeAttribute(attribute);
    } else {
      target.setAttribute(attribute, previous);
    }
  };
}

function metaByName(name: string, value: string | undefined): Restore {
  return setHeadElement(
    `meta[name="${name}"]`,
    () => Object.assign(document.createElement('meta'), { name }),
    'content',
    value,
  );
}

function metaByProperty(property: string, value: string | undefined): Restore {
  return setHeadElement(
    `meta[property="${property}"]`,
    () => {
      const meta = document.createElement('meta');
      meta.setAttribute('property', property);
      return meta;
    },
    'content',
    value,
  );
}

function canonicalLink(href: string | undefined): Restore {
  return setHeadElement(
    'link[rel="canonical"]',
    () => Object.assign(document.createElement('link'), { rel: 'canonical' }),
    'href',
    href,
  );
}

/** One element for each language, so each has a selector of its own. */
function alternateLink([hreflang, href]: [string, string]): Restore {
  return setHeadElement(
    `link[rel="alternate"][hreflang="${hreflang}"]`,
    () => Object.assign(document.createElement('link'), { rel: 'alternate', hreflang }),
    'href',
    href,
  );
}

/**
 * Removes what the server wrote for the first page (src/preview/linkPreview.ts). It must not stay
 * when the reader goes on: the browser's share button would then share the first page's address.
 */
function removeServerTags(): void {
  const tags = document.head.querySelectorAll('[data-preview]');
  if (tags.length === 0) return;
  tags.forEach((tag) => tag.remove());
  // As in index.html, until the next page sets its own.
  document.title = 'Torgny';
}

export function useDocumentMeta(meta: DocumentMeta): void {
  const { title, ogTitle = title, lang, description, canonicalUrl, ogLocale, robots } = meta;
  // As text, because the caller makes a new object at every render.
  const alternates = JSON.stringify(meta.alternates ?? {});

  useEffect(() => {
    const html = document.documentElement;
    const previousTitle = document.title;
    const previousLang = html.getAttribute('lang');

    document.title = title;
    if (lang !== undefined) html.setAttribute('lang', lang);

    const restorers: Restore[] = [
      metaByName('description', description),
      metaByName('robots', robots),
      canonicalLink(canonicalUrl),
      ...Object.entries(JSON.parse(alternates) as Record<string, string>).map(alternateLink),
      metaByProperty('og:title', ogTitle),
      metaByProperty('og:description', description),
      metaByProperty('og:locale', ogLocale),
      metaByProperty('og:url', canonicalUrl),
    ];

    return () => {
      for (const restore of restorers.reverse()) restore();
      document.title = previousTitle;
      removeServerTags();
      if (lang === undefined) return;
      if (previousLang === null) html.removeAttribute('lang');
      else html.setAttribute('lang', previousLang);
    };
  }, [title, ogTitle, lang, description, canonicalUrl, alternates, ogLocale, robots]);
}
