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

  it('shows where a change to a published text is (US-0211 FR5.3)', async () => {
    const at = '2027-01-09T13:05:00Z';
    const rows = [
      ['draft', 'Ändring ej inskickad', 'Ändring sparad 9 januari 2027'],
      ['waiting', 'Ändring väntar', 'Ändring inskickad 9 januari 2027'],
      ['returned', 'Ändring returnerad', 'Ändring returnerad 9 januari 2027'],
    ] as const;
    resource.listOwnTexts.mockImplementation(() =>
      answered(
        rows.map(([state], index) => ({
          ...text,
          id: `t-${index}`,
          state: 'published',
          publishAt: '2027-01-03T07:00:00Z',
          change: { state, at, closed: false },
        })),
      ),
    );
    renderAsContributor(<MyTextsPage />);
    const shown = await screen.findAllByTestId('text-row');
    rows.forEach(([, label, time], index) => {
      expect(shown[index]).toHaveTextContent(time);
      expect(within(shown[index]!).getByTestId('change-state')).toHaveTextContent(label);
      expect(within(shown[index]!).getByTestId('text-state')).toHaveTextContent('Publicerad');
    });
  });

  it('says which texts are drafts again, until each is opened (after BR3.6)', async () => {
    const at = '2026-12-31T08:00:00Z';
    const publishAt = '2027-01-02T07:00:00Z';
    const takenDown = { ...text, record: { kind: 'taken_down', at }, takenDownAt: at };
    resource.listOwnTexts.mockImplementation(() =>
      answered([
        { ...takenDown, takeDownUnseen: true },
        {
          ...takenDown,
          id: 't-2',
          headline: 'Why',
          language: 'en',
          record: { kind: 'time_cancelled', at, publishAt },
          takeDownUnseen: true,
        },
        { ...takenDown, id: 't-3', headline: 'Sedd', takeDownUnseen: false },
      ]),
    );
    renderAsContributor(<MyTextsPage />);
    const section = await screen.findByRole('region', { name: 'Texter som är dina utkast igen' });
    expect(section).toHaveTextContent(
      '"Därför behövs byn" är inte längre publicerad. Den är ditt utkast igen.',
    );
    expect(section).toHaveTextContent(
      '"Why" publiceras inte 2 januari 2027 kl. 08:00. Den är ditt utkast igen.',
    );
    expect(section).not.toHaveTextContent('Sedd');
    const link = within(section).getByRole('link', { name: 'Why' });
    expect(link).toHaveAttribute('href', '/redaktion/texter/t-2');
    expect(link).toHaveAttribute('lang', 'en');
    const rows = screen.getAllByTestId('text-row');
    expect(rows[0]).toHaveTextContent(/Avpublicerad 31 december.*Utkast/);
    expect(rows[1]).toHaveTextContent(/Tiden borttagen 31 december.*Utkast/);
  });

  it('says why a text that waited is a draft, after the access was given back (leaving BR2.3)', async () => {
    const at = '2026-12-31T08:00:00Z';
    resource.listOwnTexts.mockImplementation(() =>
      answered([{ ...text, record: { kind: 'access_removed', at } }]),
    );
    renderAsContributor(<MyTextsPage />);
    expect(await screen.findByTestId('text-row')).toHaveTextContent(
      /Togs tillbaka 31 december 2026 kl\. 09:00, när din tillgång togs bort.*Utkast/,
    );
  });

  it('has no such message when nothing was taken down', async () => {
    resource.listOwnTexts.mockImplementation(() => answered([text]));
    renderAsContributor(<MyTextsPage />);
    await screen.findByTestId('text-row');
    expect(screen.queryByTestId('taken-down')).not.toBeInTheDocument();
  });

  it('has words for a text without a headline or a language', async () => {
    resource.listOwnTexts.mockImplementation(() =>
      answered([{ ...text, headline: '', language: '' }]),
    );
    renderAsContributor(<MyTextsPage />);
    const link = await screen.findByRole('link', { name: 'Utan rubrik' });
    expect(link).not.toHaveAttribute('lang');
    expect(screen.getByTestId('text-row')).toHaveTextContent('Inget språk valt · Sparad');
  });

  it('links to what is on the site, and shows the day a declined text is deleted (US2.2)', async () => {
    resource.listOwnTexts.mockImplementation(() =>
      answered([
        { ...text, state: 'published', articleAddress: '/articles/byn' },
        { ...text, id: 't-2', state: 'declined', deleteOn: '2027-12-31T08:00:00Z' },
      ]),
    );
    renderAsContributor(<MyTextsPage />);
    const link = await screen.findByRole('link', {
      name: 'Öppna på torgnymagasin.se: Därför behövs byn',
    });
    expect(link).toHaveAttribute('href', '/articles/byn');
    const [published, declined] = screen.getAllByTestId('text-row');
    expect(published).not.toHaveTextContent('Raderas');
    expect(declined).toHaveTextContent('Raderas 31 december 2027');
    expect(within(declined!).queryByTestId('open-on-site')).not.toBeInTheDocument();
  });

  it('copies the whole address of a published text, and says when it cannot (US-0206)', async () => {
    const user = userEvent.setup();
    resource.listOwnTexts.mockImplementation(() =>
      answered([{ ...text, state: 'published', articleAddress: '/articles/byn' }, text]),
    );
    renderAsContributor(<MyTextsPage />);
    const button = await screen.findByRole('button', { name: 'Kopiera länk: Därför behövs byn' });
    expect(screen.getAllByTestId('copy-link')).toHaveLength(1);
    await user.click(button);
    expect(await screen.findByText('Länken är kopierad.')).toHaveAttribute('role', 'status');
    expect(await navigator.clipboard.readText()).toBe(`${window.location.origin}/articles/byn`);

    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('refused'));
    await user.click(button);
    expect(await screen.findByText(/^Länken kunde inte kopieras\./)).toBeInTheDocument();
  });

  it('says that a text was just deleted, where the keyboard is (US2.5)', async () => {
    resource.listOwnTexts.mockImplementation(() => answered([]));
    renderAsContributor(<MyTextsPage />, {
      path: { pathname: '/redaktion', state: { deleted: 'done' } },
    });
    expect(await screen.findByTestId('text-deleted')).toHaveTextContent('Texten är raderad.');
    expect(document.activeElement).toContainElement(screen.getByTestId('text-deleted'));
  });

  it('leads to the first text when there is none', async () => {
    resource.listOwnTexts.mockImplementation(() => answered([]));
    renderAsContributor(<MyTextsPage />);
    expect(await screen.findByTestId('texts-empty')).toHaveTextContent('Du har inga texter än.');
    expect(screen.getByTestId('first-text')).toHaveAttribute('href', '/redaktion/texter/ny');
    // In a new tab, and it says so (US-0214 FR3.3).
    const guide = screen.getByRole('link', {
      name: 'Ny här? Se filmerna och läs guiden (öppnas i en ny flik)',
    });
    expect(guide).toHaveAttribute('href', '/skribenter');
    expect(guide).toHaveAttribute('target', '_blank');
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
