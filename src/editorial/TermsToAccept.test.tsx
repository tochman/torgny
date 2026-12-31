import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CONTRIBUTOR_TERMS_VERSION } from '../domain/contributorTerms';
import { answered, failed, renderAsContributor } from '../test/editorialRender';

const acceptTerms = vi.hoisted(() => vi.fn());
vi.mock('../resources/editorialResource', () => ({ acceptTerms }));
const { TermsToAccept } = await import('./TermsToAccept');

const recheck = vi.fn();
const show = (
  terms: Partial<{ version: string; first: boolean }> = {},
  { onBack, language = 'sv' }: { onBack?: () => void; language?: 'sv' | 'en' } = {},
) =>
  renderAsContributor(
    <TermsToAccept
      person={{
        role: 'contributor',
        name: 'Nils',
        contributorId: 'c-9',
        language,
        byline: { name: 'Nils' },
        terms: { version: CONTRIBUTOR_TERMS_VERSION, first: true, ...terms },
      }}
      onBack={onBack}
    />,
    undefined,
    recheck,
  );

describe('the terms to accept (US1.6)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    recheck.mockResolvedValue(undefined);
  });

  it('are read from the title, and the buttons come after the whole text (NFR5)', () => {
    show();
    const title = screen.getByRole('heading', { level: 1, name: 'Innan du skriver' });
    expect(document.activeElement).toContainElement(title);
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(9);
    const end = screen.getByText(/^Version \d{4}-\d\d-\d\d\./);
    const accept = screen.getByRole('button', { name: 'Jag godkänner villkoren' });
    expect(end.compareDocumentPosition(accept)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.queryByText(/finns kvar\.$/, { selector: 'p' })).not.toBeInTheDocument();
  });

  it('are in the language of the invitation the first time only', () => {
    const { unmount } = show({}, { language: 'en' });
    expect(screen.getByRole('heading', { level: 1, name: 'Before you write' })).toBeVisible();
    unmount();
    window.localStorage.clear();
    show({ first: false }, { language: 'en' });
    expect(screen.getByRole('heading', { level: 1, name: 'Villkoren har ändrats' })).toBeVisible();
  });

  it('cover a page as a dialog, with the focus at the title and Tab inside', async () => {
    show({ first: false }, { onBack: vi.fn() });
    const dialog = screen.getByRole('dialog', { name: 'Villkoren har ändrats' });
    expect(dialog).toHaveTextContent('Det du har skrivit finns kvar.');
    expect(screen.getByRole('heading', { level: 2, name: 'Villkoren har ändrats' })).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(screen.getByTestId('terms-sign-out')).toHaveFocus();
  });

  it('ask again who it is after an answer that never came: it may be saved (entry W1)', async () => {
    acceptTerms.mockImplementation(() => failed('network'));
    show();
    await userEvent.click(screen.getByTestId('terms-accept'));
    expect(recheck).toHaveBeenCalledOnce();
    expect(await screen.findByRole('alert')).toHaveTextContent('Det gick inte just nu');
    // And the same button works again.
    acceptTerms.mockImplementation(() => answered('accepted'));
    await userEvent.click(screen.getByTestId('terms-accept'));
    expect(acceptTerms).toHaveBeenLastCalledWith('c-9', CONTRIBUTOR_TERMS_VERSION);
    expect(recheck).toHaveBeenCalledTimes(2);
  });

  it('cannot be accepted when the page shows another version than the newest (entry BR1.3)', () => {
    show({ version: '2999-01-01' });
    expect(screen.queryByTestId('terms-accept')).not.toBeInTheDocument();
    const old = screen.getByTestId('terms-old');
    expect(old).toHaveTextContent('Villkoren har ändrats igen. Ladda sidan igen.');
    // At once: after a reload the page cannot know that it has been reloaded (ND R-04).
    expect(old).toHaveTextContent('Hjälper det inte, skriv till torgny-magasin@auctum.se');
    expect(screen.getByTestId('terms-reload')).toBeInTheDocument();
    expect(screen.queryByTestId('terms-back')).not.toBeInTheDocument();
  });

  it('let the person copy the text before the page is loaded again', async () => {
    const onBack = vi.fn();
    acceptTerms.mockImplementation(() => answered('newer_version'));
    show({ first: false }, { onBack });
    await userEvent.click(screen.getByTestId('terms-accept'));
    expect(screen.getByTestId('terms-old')).toHaveFocus();
    expect(screen.getByRole('alert')).toHaveTextContent(/kopiera det först\..*Ladda sidan igen\./);
    expect(recheck).not.toHaveBeenCalled();
    await userEvent.click(screen.getByTestId('terms-back'));
    expect(onBack).toHaveBeenCalledOnce();
  });
});
