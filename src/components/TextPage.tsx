import { CONTACT_EMAIL } from '../app/contact';
import type { EditorialLineText } from '../domain/editorialLine';

/** What becomes a link wherever it stands in the text (US-1002 FR1.3): these two and nothing else. */
const LINKS: Record<string, { href: string; testId: string }> = {
  [CONTACT_EMAIL]: { href: `mailto:${CONTACT_EMAIL}`, testId: 'text-email-link' },
  'imy.se': { href: 'https://www.imy.se', testId: 'text-imy-link' },
};
const LINKED = new RegExp(`(${Object.keys(LINKS).join('|').replaceAll('.', '\\.')})`);

export function LinkedText({ text }: { text: string }) {
  return text.split(LINKED).map((part, index) => {
    const link = LINKS[part];
    if (!link) return part;
    return (
      <a
        key={index}
        href={link.href}
        rel="noopener noreferrer"
        className="font-extrabold wrap-anywhere underline decoration-accent decoration-3 underline-offset-4"
        data-testid={link.testId}
      >
        {part}
      </a>
    );
  });
}

/** A page that is only text: the editorial line (US-0711) and the privacy policy (US-1002). */
export function TextPage({ text: page, testId }: { text: EditorialLineText; testId: string }) {
  return (
    <div
      className="mx-auto flex max-w-page flex-col gap-10 px-4 pt-10 pb-16 md:px-6 lg:px-18 lg:pt-14"
      data-testid={testId}
    >
      <header className="flex max-w-160 flex-col gap-3.5">
        <h1 className="m-0 text-6xl font-black tracking-card md:text-display-sm md:tracking-display">
          {page.title}
        </h1>
        <p className="m-0 text-lg font-medium lg:text-xl">{page.introduction}</p>
      </header>
      {page.sections.map(({ heading, text, points }) => (
        <section key={heading} className="flex max-w-160 flex-col gap-3.5">
          <h2 className="m-0 text-4xl font-black tracking-tight md:text-subhead">{heading}</h2>
          {text && (
            <p className="m-0 text-lg font-medium">
              <LinkedText text={text} />
            </p>
          )}
          {points && (
            <ul className="m-0 flex list-disc flex-col gap-2 pl-6 text-lg font-medium">
              {points.map((point) => (
                <li key={point}>
                  <LinkedText text={point} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
