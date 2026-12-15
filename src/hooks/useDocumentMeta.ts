// Sets document metadata for a page and restores the previous values on unmount (FR1.4).
import { useEffect } from 'react';
import type { Language } from '../domain/article';

/** `og:locale` for a page whose content has its own language. */
export const OG_LOCALES: Record<Language, string> = { sv: 'sv_SE', en: 'en_GB' };

export interface DocumentMeta {
  title: string;
  /**
   * Page language. Pages leave it out: `<html lang>` follows the interface language,
   * set by LanguageProvider (Implement the Torgny design, FR5.3).
   */
  lang?: string;
  description?: string;
  canonicalUrl?: string;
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

export function useDocumentMeta(meta: DocumentMeta): void {
  const { title, lang, description, canonicalUrl, ogLocale, robots } = meta;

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
      metaByProperty('og:title', title),
      metaByProperty('og:description', description),
      metaByProperty('og:locale', ogLocale),
      metaByProperty('og:url', canonicalUrl),
    ];

    return () => {
      for (const restore of restorers.reverse()) restore();
      document.title = previousTitle;
      if (lang === undefined) return;
      if (previousLang === null) html.removeAttribute('lang');
      else html.setAttribute('lang', previousLang);
    };
  }, [title, lang, description, canonicalUrl, ogLocale, robots]);
}
