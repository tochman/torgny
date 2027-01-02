import { useEffect } from 'react';
import { countPage, leavePage } from '../lib/analytics';
import { useStatisticsChoice } from '../lib/statisticsChoice';
import { type DocumentMeta, useDocumentMeta } from './useDocumentMeta';

/**
 * A public page's metadata, and its visit, if the visitor has said yes (US-1014 FR3.1). A page calls it when it
 * knows its title, so an article is counted with its own. The tool and the page that says that an address does
 * not exist use useDocumentMeta, and can therefore not be counted (FR4.3, FR4.6).
 */
export function usePublicPage(meta: DocumentMeta & { canonicalUrl: string }): void {
  useDocumentMeta(meta);
  const { title, canonicalUrl } = meta;
  const answer = useStatisticsChoice()?.answer;

  // Again at a new answer: the page that is open when the visitor says yes is counted too.
  useEffect(() => {
    countPage(canonicalUrl, title);
    return leavePage;
  }, [canonicalUrl, title, answer]);
}
