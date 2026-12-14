import type { ContentOrigin, Language } from '../domain/article';

// FR1.3: every article carries a visible origin label, shown uppercase via CSS.
// Only `editorial` is used in this slice. The other wordings are provisional and
// will be confirmed by the stories that introduce those origins.
const LABELS: Record<ContentOrigin, Record<Language, string>> = {
  editorial: { sv: 'Ledare', en: 'Editorial' },
  contributor: { sv: 'Läsarartikel', en: 'Contributor' },
  external_analysis: { sv: 'Extern analys', en: 'External analysis' },
  sponsored: { sv: 'Annons', en: 'Sponsored' },
};

export interface OriginLabelProps {
  origin: ContentOrigin;
  language: Language;
}

export function OriginLabel({ origin, language }: OriginLabelProps) {
  return (
    <p className="origin-label" data-testid="origin-label" data-origin={origin}>
      {LABELS[origin][language]}
    </p>
  );
}
