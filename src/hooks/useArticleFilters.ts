// The article filters that live in the page address, shared by the section pages and the
// search page, so a filtered view can be shared and reached with the back button (FR2.7).
import { useSearchParams } from 'react-router-dom';
import {
  type CoverageArea,
  type Format,
  type Language,
  isCoverageArea,
  isFormat,
  isLanguage,
} from '../domain/article';

export interface ChosenFilters {
  format?: Format;
  coverage?: CoverageArea;
  topic?: string;
  language?: Language;
}

export type FilterName = keyof ChosenFilters;

const FILTER_NAMES: FilterName[] = ['format', 'coverage', 'topic', 'language'];

export interface ArticleFiltersState {
  /** Only the filters that are chosen, ready for the article feed. */
  chosen: ChosenFilters;
  select: (name: FilterName, value: string | undefined) => void;
  /** Removes the filters and keeps the rest of the address, such as a search text (FR2.9). */
  clear: () => void;
}

/** An unknown value in the address counts as no filter (FR3.7). */
function known<T extends string>(
  value: string | null,
  isKnown: (value: unknown) => value is T,
): T | undefined {
  return isKnown(value) ? value : undefined;
}

/** Reads and changes the filters. `fixedCoverage`: the page itself has a coverage area, so none can be chosen. */
export function useArticleFilters({ fixedCoverage = false } = {}): ArticleFiltersState {
  const [searchParams, setSearchParams] = useSearchParams();
  const format = known(searchParams.get('format'), isFormat);
  const coverage = fixedCoverage ? undefined : known(searchParams.get('coverage'), isCoverageArea);
  const topic = searchParams.get('topic') || undefined;
  const language = known(searchParams.get('language'), isLanguage);

  return {
    chosen: {
      ...(format && { format }),
      ...(coverage && { coverage }),
      ...(topic && { topic }),
      ...(language && { language }),
    },
    select(name, value) {
      const next = new URLSearchParams(searchParams);
      if (value) next.set(name, value);
      else next.delete(name);
      setSearchParams(next);
    },
    clear() {
      const next = new URLSearchParams(searchParams);
      for (const name of FILTER_NAMES) next.delete(name);
      setSearchParams(next);
    },
  };
}
