// Torgny's editorial line, as readers see it (US-0711, FR1).
//
// This is the only place where the text stands. Readers see it on the page about the editorial line,
// and the writer of drafts gets every word of it (FR1.5). The writer also gets Torgny's attitude to
// each party, which readers do not see. The product owner changes that in the editor tool, and it is
// stored in the database with versions of its own (US-0713). It must never be put here: everything in
// this file is sent to the reader's browser. Until `approvedOn` is filled in, the page
// does not exist, nothing links to it, and no draft can be written (FR1.1).
//
// To change it: change both languages, raise `version` by one, set `approvedOn` to the day when the
// product owner approved the new text, and add the version to editorialLine.test.ts. The version is
// that of this text only.

export type LineLanguage = 'sv' | 'en';

export interface EditorialLineSection {
  heading: string;
  text?: string;
  points?: readonly string[];
}

export interface EditorialLineText {
  title: string;
  introduction: string;
  sections: readonly EditorialLineSection[];
}

export interface EditorialLine {
  /** Recorded with every draft, so that it can be seen what a piece was written from. */
  version: number;
  /** The day when the product owner approved this version, as YYYY-MM-DD. Null until then. */
  approvedOn: string | null;
  texts: Record<LineLanguage, EditorialLineText>;
}

export const EDITORIAL_LINE: EditorialLine = {
  version: 2,
  approvedOn: '2026-12-16',
  texts: {
    sv: {
      title: 'Torgnys redaktionella linje',
      introduction:
        'Torgny är ett socialliberalt nätmagasin om politik, idéer och Europa. Här står vad vi tror på och vilka regler som gäller när vi skriver ledare och analyser.',
      sections: [
        {
          heading: 'Vad vi tror på',
          points: [
            'Individens frihet. Varje människa ska kunna forma sitt eget liv. Frihet kräver också reella möjligheter, som utbildning, trygghet och en väg tillbaka för den som har haft det svårt.',
            'En stark demokrati. Rättsstaten, fria medier, oberoende domstolar och minoriteters rättigheter ska skyddas, också när det är obekvämt för den som har makten.',
            'Ett öppet Europa. Vi tror på samarbete över gränserna, på fri rörlighet och på ett EU som kan handla gemensamt.',
          ],
        },
        {
          heading: 'Vad vår hållning får påverka',
          text: 'Vår hållning får påverka tonen, vad vi lyfter fram och hur vi bedömer ett förslag. Vi bedömer alltid det som ett parti gör eller föreslår. Ett förslag som vi tycker är bra får beröm, vilket parti det än kommer från.',
        },
        {
          heading: 'Vad vår hållning aldrig ändrar',
          points: [
            'Fakta. De är desamma vilket parti de än gäller, och vi utelämnar inte fakta som talar emot oss.',
            'Rättvis behandling. Vi återger motpartens starkaste argument så att motparten själv skulle känna igen det, innan vi svarar på det.',
            'Respekten för människor. Vi kritiserar politik, inte personer, och förlöjligar ingen.',
          ],
        },
        {
          heading: 'Så skriver vi ledare och analyser',
          text: 'Våra ledare är Torgnys åsikt. En del av våra analyser är skrivna med hjälp av AI, utifrån politisk analys från andra källor. Också de är Torgnys åsikt. AI skriver då utifrån den här texten och redaktionens interna riktlinjer. En redaktör på Torgny läser, ändrar vid behov och bestämmer om analysen ska publiceras. Det står alltid i analysen att den är Torgnys åsikt, att den är skriven med hjälp av AI och vad den bygger på.',
        },
      ],
    },
    en: {
      title: "Torgny's editorial line",
      introduction:
        'Torgny is a social-liberal online magazine about politics, ideas and Europe. This page says what we believe in and which rules apply when we write editorials and analyses.',
      sections: [
        {
          heading: 'What we believe in',
          points: [
            'Individual freedom. Everyone should be able to shape their own life. Freedom also takes real opportunities, such as education, security and a way back for those who have had a hard time.',
            'A strong democracy. The rule of law, free media, independent courts and the rights of minorities must be protected, also when that is inconvenient for those in power.',
            'An open Europe. We believe in cooperation across borders, in free movement and in an EU that can act together.',
          ],
        },
        {
          heading: 'What our outlook may influence',
          text: 'Our outlook may influence our tone, what we emphasise and how we judge a proposal. We always judge what a party does or proposes. A proposal that we think is good gets praise, whichever party it comes from.',
        },
        {
          heading: 'What our outlook never changes',
          points: [
            'Facts. They are the same whichever party they concern, and we do not leave out facts that speak against us.',
            "Fair treatment. We present the other side's strongest argument so that they would recognise it themselves, before we answer it.",
            'Respect for people. We criticise politics, not persons, and ridicule no one.',
          ],
        },
        {
          heading: 'How we write editorials and analyses',
          text: "Our editorials are Torgny's opinion. Some of our analyses are written with the help of AI, from political analysis by other sources. They too are Torgny's opinion. The AI then writes from this text and the editors' internal guidelines. An editor at Torgny reads the analysis, changes it where needed and decides whether to publish it. The analysis always says that it is Torgny's opinion, that it is written with the help of AI and what it builds on.",
        },
      ],
    },
  },
};

/** The complete text in one language, as the writer gets it (FR1.5). */
export function editorialLineText(line: EditorialLine, language: LineLanguage): string {
  const { title, introduction, sections } = line.texts[language];
  return [
    `# ${title}`,
    introduction,
    ...sections.flatMap(({ heading, text, points }) => [
      `## ${heading}`,
      ...(text ? [text] : []),
      ...(points ? [points.map((point) => `- ${point}`).join('\n')] : []),
    ]),
  ].join('\n\n');
}
