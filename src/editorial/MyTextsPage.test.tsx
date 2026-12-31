import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { answered, failed, renderAsContributor } from '../test/editorialRender';

const resource = vi.hoisted(() => ({ listOwnTexts: vi.fn() }));
vi.mock('../resources/contributorResource', () => resource);
const { MyTextsPage } = await import('./MyTextsPage');

const text = {
  id: 't-1',
  state: 'draft',
  savedAt: '2026-12-30T09:12:00+00:00',
  headline: 'Därför behövs byn',
  language: 'sv',
};

describe('a contributor’s own texts (US2.1)', () => {
  beforeEach(() => vi.resetAllMocks());

  it('shows each with its state, its language and when it was saved or submitted', async () => {
    resource.listOwnTexts.mockImplementation(() =>
      answered([text, { ...text, id: 't-2', state: 'waiting', headline: 'Why', language: 'en' }]),
    );
    renderAsContributor(<MyTextsPage />);
    const [draft, waiting] = await screen.findAllByTestId('text-row');
    expect(draft).toHaveTextContent(/Därför behövs byn.*Svenska · Sparad .*Utkast/);
    expect(waiting).toHaveTextContent(/Why.*Engelska · Inskickad .*Väntar/);
    const link = within(waiting!).getByRole('link', { name: 'Why' });
    expect(link).toHaveAttribute('href', '/redaktion/texter/t-2');
    expect(link).toHaveAttribute('lang', 'en');
  });

  it('shows when each decision was made, or when the text is public (US4.3, US4.4)', async () => {
    const at = '2026-12-31T08:00:00Z';
    const rows = [
      [
        { state: 'returned', record: { kind: 'returned', at } },
        /Returnerad 31 december.*Returnerad/,
      ],
      [{ state: 'declined', record: { kind: 'declined', at } }, /Avböjd 31 december.*Avböjd/],
      [{ state: 'scheduled', publishAt: at }, /Publiceras 31 december.*Schemalagd/],
      [{ state: 'published', publishAt: at }, /Publicerad 31 december.*Publicerad/],
    ] as const;
    resource.listOwnTexts.mockImplementation(() =>
      answered(rows.map(([part], index) => ({ ...text, ...part, id: `t-${index}` }))),
    );
    renderAsContributor(<MyTextsPage />);
    const shown = await screen.findAllByTestId('text-row');
    rows.forEach(([, words], index) => expect(shown[index]).toHaveTextContent(words));
  });

  it('has words for a text without a headline or a language', async () => {
    resource.listOwnTexts.mockImplementation(() =>
      answered([{ ...text, headline: '', language: '' }]),
    );
    renderAsContributor(<MyTextsPage />);
    const link = await screen.findByRole('link', { name: 'Utan rubrik' });
    expect(link).not.toHaveAttribute('lang');
  });

  it('leads to the first text when there is none', async () => {
    resource.listOwnTexts.mockImplementation(() => answered([]));
    renderAsContributor(<MyTextsPage />);
    expect(await screen.findByTestId('texts-empty')).toHaveTextContent('Du har inga texter än.');
    expect(screen.getByTestId('first-text')).toHaveAttribute('href', '/redaktion/texter/ny');
  });

  it('offers another try when the texts cannot be loaded', async () => {
    resource.listOwnTexts.mockImplementationOnce(() => failed('network'));
    resource.listOwnTexts.mockImplementation(() => answered([text]));
    renderAsContributor(<MyTextsPage />);
    expect(await screen.findByText(/Dina texter kunde inte hämtas/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Försök igen' }));
    expect(await screen.findByTestId('text-row')).toBeInTheDocument();
  });
});
