import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EDITORIAL_LINE, type EditorialLine } from '../domain/editorialLine';
import { LANGUAGE_STORAGE_KEY } from '../i18n/language';
import { renderWithProviders } from '../test/render';
import { EditorialLinePage } from './EditorialLinePage';

// Both as they are before and after the approval, whatever the text in use is right now.
const approved: EditorialLine = { ...EDITORIAL_LINE, approvedOn: '2026-12-16' };
const waiting: EditorialLine = { ...EDITORIAL_LINE, approvedOn: null };

const introductionOf = (line: EditorialLine) => line.texts.sv.introduction;

describe('the page about the editorial line (drafts FR1)', () => {
  it.each(['sv', 'en'] as const)('has every word of it (%s) (drafts FR1.4, FR1.5)', (language) => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    renderWithProviders(<EditorialLinePage line={approved} />);
    const { title, introduction, sections } = approved.texts[language];
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByText(introduction)).toBeInTheDocument();
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual(sections.map((section) => section.heading));
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(
      sections.flatMap((section) => section.points ?? []),
    );
    for (const { text } of sections) if (text) expect(screen.getByText(text)).toBeInTheDocument();
    expect(document.title).toBe(`${title} – Torgny`);
  });

  it('does not exist before the line is approved (drafts FR1.1)', () => {
    renderWithProviders(<EditorialLinePage line={waiting} />);
    expect(screen.getByTestId('not-found')).toBeInTheDocument();
    expect(screen.queryByText(introductionOf(waiting))).not.toBeInTheDocument();
  });
});
