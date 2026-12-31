import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { answered, failed } from '../test/editorialRender';
import { renderWithProviders } from '../test/render';

const access = vi.hoisted(() => ({
  openLink: vi.fn(),
  choosePassword: vi.fn(),
  askForPassword: vi.fn(),
}));
vi.mock('../resources/accessResource', () => access);
const session = vi.hoisted(() => ({
  hasSession: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
  whoAmI: vi.fn(),
}));
vi.mock('../resources/editorialResource', () => session);
const { default: PasswordPage } = await import('./PasswordPage');

const GOOD = 'långa ord i rad';
const open = (code = 'a-code') =>
  renderWithProviders(
    <Routes>
      <Route path="/redaktion/losenord" element={<PasswordPage code={code} />} />
      <Route path="/redaktion" element={<p>Inne</p>} />
    </Routes>,
    { path: '/redaktion/losenord' },
  );
async function choose(password = GOOD) {
  const field = await screen.findByLabelText('Lösenord');
  await userEvent.clear(field);
  await userEvent.type(field, password);
  await userEvent.click(screen.getByTestId('password-submit'));
}

describe('choosing a password (US1.2)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    session.hasSession.mockResolvedValue(false);
    session.signOut.mockResolvedValue(undefined);
    session.signIn.mockImplementation(() => answered(null));
    access.openLink.mockImplementation(() => answered('invitation'));
    access.choosePassword.mockImplementation(() =>
      answered({ outcome: 'done', email: 'nils@example.org' }),
    );
  });

  it('saves it, signs in and opens the tool', async () => {
    open();
    await choose();
    expect(await screen.findByText('Inne')).toBeInTheDocument();
    expect(access.choosePassword).toHaveBeenCalledWith('a-code', GOOD);
    expect(session.signIn).toHaveBeenCalledWith('nils@example.org', GOOD);
  });

  it('helps password managers, and shows the password when asked to', async () => {
    open();
    const field = await screen.findByLabelText('Lösenord');
    expect(field).toHaveAttribute('autocomplete', 'new-password');
    expect(field).toHaveAttribute('type', 'password');
    expect(field).toHaveAccessibleDescription('Minst 12 tecken.');
    await userEvent.click(screen.getByRole('button', { name: 'Visa lösenordet' }));
    expect(field).toHaveAttribute('type', 'text');
    await userEvent.click(screen.getByRole('button', { name: 'Dölj lösenordet' }));
    expect(field).toHaveAttribute('type', 'password');
  });

  it('says at the field what is wrong, without asking the server (BR2.3, NFR1.8)', async () => {
    open();
    await choose('kort');
    const field = screen.getByLabelText('Lösenord');
    expect(field).toHaveAccessibleDescription(/för kort/);
    expect(field).toHaveFocus();
    await choose('å'.repeat(37));
    expect(field).toHaveAccessibleDescription(/högst 72 tecken, där å, ä och ö räknas som två/);
    expect(access.choosePassword).not.toHaveBeenCalled();
  });

  it('says when the server refuses the password, and lets the person try again', async () => {
    access.choosePassword.mockImplementationOnce(() =>
      answered({ outcome: 'password_refused', reason: 'too_common' }),
    );
    open();
    await choose();
    expect(screen.getByLabelText('Lösenord')).toHaveAccessibleDescription(/lätt att gissa/);
    await choose();
    expect(await screen.findByText('Inne')).toBeInTheDocument();
  });

  it('has one page for a link that does not work, whatever the reason, and offers a new one (NFR1.9)', async () => {
    access.openLink.mockImplementation(() => answered('invalid'));
    open();
    expect(
      await screen.findByRole('heading', { name: 'Länken fungerar inte längre' }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('password-mail')).toHaveAttribute(
      'href',
      expect.stringMatching(/^mailto:/),
    );
    expect(screen.getByTestId('to-sign-in')).toHaveAttribute('href', '/redaktion');
    await userEvent.click(screen.getByRole('button', { name: 'Skicka en ny länk' }));
    expect(screen.getByLabelText('E-post')).toHaveFocus();
  });

  it('asks before it signs somebody else out (NFR1.15)', async () => {
    session.hasSession.mockResolvedValue(true);
    session.whoAmI.mockImplementation(() => answered({ role: 'editor', name: 'Anna' }));
    open();
    expect(await screen.findByTestId('password-signed-in')).toHaveTextContent(
      'Du är inloggad som Anna. Fortsätt och logga ut Anna här?',
    );
    // Before anybody is signed out (entry BR4.1).
    expect(
      screen.getByText('Text som inte är sparad i en annan flik försvinner. Spara den först.'),
    ).toBeInTheDocument();
    expect(session.signOut).not.toHaveBeenCalled();
    expect(access.openLink).not.toHaveBeenCalled();
    await userEvent.click(screen.getByTestId('password-continue'));
    expect(await screen.findByTestId('password-form')).toBeInTheDocument();
    expect(session.signOut).toHaveBeenCalledOnce();
  });

  it('asks without a name when it cannot find out who it is', async () => {
    session.hasSession.mockResolvedValue(true);
    session.whoAmI.mockImplementation(() => failed('network'));
    open();
    expect(await screen.findByTestId('password-signed-in')).toHaveTextContent(
      'Någon är redan inloggad här.',
    );
  });

  it('goes straight on when the session on the device has ended', async () => {
    session.hasSession.mockResolvedValue(true);
    session.whoAmI.mockImplementation(() => failed('session_ended'));
    open();
    expect(await screen.findByTestId('password-form')).toBeInTheDocument();
    expect(session.signOut).not.toHaveBeenCalled();
  });

  it.each([
    ['account_exists', 'Adressen har redan ett konto.', 'password-sign-in'],
    ['busy', 'Vi arbetar redan med det.', 'password-message'],
    ['invalid', 'Den kan vara använd', 'password-invalid'],
  ])('says what happened: %s', async (outcome, words, testId) => {
    access.choosePassword.mockImplementation(() => answered({ outcome }));
    open();
    await choose();
    expect(await screen.findByTestId(testId)).toHaveTextContent(words);
    expect(session.signIn).not.toHaveBeenCalled();
  });

  it('says that the password is saved when only the sign-in failed', async () => {
    session.signIn.mockImplementation(() => failed('network'));
    open();
    await choose();
    expect(await screen.findByTestId('password-sign-in')).toHaveTextContent(
      'Lösenordet är sparat. Logga in.',
    );
  });

  it('looks at the link after a lost answer: used up means that it may be saved (W3)', async () => {
    access.choosePassword.mockImplementation(() => failed('network'));
    open();
    await screen.findByTestId('password-form');
    access.openLink.mockImplementation(() => answered('invalid'));
    await choose();
    expect(await screen.findByTestId('password-sign-in')).toHaveTextContent(
      'Lösenordet kan redan vara sparat. Försök logga in.',
    );
  });

  it('lets the person try again after a lost answer when the link still works', async () => {
    access.choosePassword.mockImplementationOnce(() => failed('network'));
    open();
    await choose();
    expect(await screen.findByTestId('password-message')).toHaveTextContent(
      'Det gick inte just nu',
    );
    expect(screen.getByLabelText('Lösenord')).toHaveValue(GOOD);
    // The first try was still going on, and has used up the link.
    access.choosePassword.mockImplementation(() => answered({ outcome: 'invalid' }));
    await choose();
    expect(await screen.findByTestId('password-sign-in')).toHaveTextContent('kan redan vara');
  });

  it('offers another try when the link cannot be checked', async () => {
    access.openLink.mockImplementationOnce(() => failed('network'));
    open();
    await userEvent.click(await screen.findByTestId('password-retry'));
    await waitFor(() => expect(screen.getByTestId('password-form')).toBeInTheDocument());
  });
});

describe('a forgotten password (US1.5)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    session.hasSession.mockResolvedValue(false);
    session.signIn.mockImplementation(() => answered(null));
    access.askForPassword.mockImplementation(() => answered('received'));
  });
  const ask = async (email = 'nils@example.org') => {
    await userEvent.type(screen.getByLabelText('E-post'), email);
    await userEvent.click(screen.getByTestId('password-ask'));
  };

  it('asks for an address without a link, and says the same to everybody (entry BR3.1, BR3.7)', async () => {
    open('');
    expect(screen.getByRole('heading', { name: 'Välj ett nytt lösenord' })).toBeInTheDocument();
    expect(access.openLink).not.toHaveBeenCalled();
    await ask();
    expect(access.askForPassword).toHaveBeenCalledWith('nils@example.org', 'sv');
    const answer = await screen.findByTestId('password-asked');
    expect(answer).toHaveTextContent('Om adressen har tillgång till Torgny kommer ett mejl');
    expect(answer).toHaveTextContent('Titta i skräpposten.');
    expect(answer).toHaveTextContent('skriv till torgny-magasin@auctum.se.');
    // Read out, now that the form is gone.
    expect(answer).toHaveFocus();
  });

  it('says at the field when it is not an address, and asks nobody', async () => {
    open('');
    await ask('nils');
    expect(screen.getByLabelText('E-post')).toHaveAccessibleDescription(/Skriv en e-postadress/);
    expect(screen.getByLabelText('E-post')).toHaveFocus();
    expect(access.askForPassword).not.toHaveBeenCalled();
  });

  it('keeps the address when no answer came, for another try', async () => {
    access.askForPassword.mockImplementationOnce(() => failed('network'));
    open('');
    await ask();
    expect(await screen.findByTestId('password-ask-failed')).toHaveTextContent(
      'Det gick inte just nu',
    );
    expect(screen.getByLabelText('E-post')).toHaveValue('nils@example.org');
    await userEvent.click(screen.getByTestId('password-ask'));
    expect(await screen.findByTestId('password-asked')).toBeInTheDocument();
  });

  it('has other words than for an invitation, and lets the person in (entry BR3.5, BR3.7)', async () => {
    access.openLink.mockImplementation(() => answered('password'));
    access.choosePassword.mockImplementation(() =>
      answered({ outcome: 'done', email: 'anna@example.org' }),
    );
    open();
    const form = await screen.findByTestId('password-form');
    expect(screen.getByRole('heading', { name: 'Välj ett nytt lösenord' })).toBeInTheDocument();
    expect(form).toHaveTextContent('Lösenordet gäller också i Fulcrum');
    expect(form).toHaveTextContent('Du loggas ut på alla andra enheter inom en timme.');
    expect(form).not.toHaveTextContent('inbjuden');
    await choose();
    expect(await screen.findByText('Inne')).toBeInTheDocument();
    expect(session.signIn).toHaveBeenCalledWith('anna@example.org', GOOD);
  });
});
