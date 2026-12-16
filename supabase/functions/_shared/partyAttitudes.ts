// Torgny's attitude to each party in the Riksdag (US-0711, FR1.2). Only the writer of drafts gets it.
//
// The product owner decided on 2026-12-16 that readers do not see it for now. The site must therefore
// never import this file, which src/architecture.test.ts checks. To change an attitude: change both
// languages, raise `version` in editorialLine.ts, which is recorded with every draft, and add the
// version to editorialLine.test.ts. Articles that are already written stay as they are.
import type { LineLanguage } from './editorialLine.ts';

export const PARTY_ATTITUDES: Record<LineLanguage, readonly string[]> = {
  sv: [
    'Sverigedemokraterna: mycket negativ',
    'Centerpartiet: negativ',
    'Liberalerna: negativ',
    'Socialdemokraterna: neutral med dragning åt det negativa',
    'Moderaterna: neutral med dragning åt det negativa',
    'Kristdemokraterna: neutral med dragning åt det negativa',
    'Vänsterpartiet: neutral',
    'Miljöpartiet: neutral',
  ],
  en: [
    'Sweden Democrats (Sverigedemokraterna): very negative',
    'Centre Party (Centerpartiet): negative',
    'Liberals (Liberalerna): negative',
    'Social Democrats (Socialdemokraterna): neutral, leaning negative',
    'Moderates (Moderaterna): neutral, leaning negative',
    'Christian Democrats (Kristdemokraterna): neutral, leaning negative',
    'Left Party (Vänsterpartiet): neutral',
    'Green Party (Miljöpartiet): neutral',
  ],
};
