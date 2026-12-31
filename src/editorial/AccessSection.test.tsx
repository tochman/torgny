import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEditorialContributor } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { Access } from './contributorModel';
import type { EditorialContributor } from './model';
import { useLoaded } from './useLoaded';

const resource = vi.hoisted(() => ({
  listAccess: vi.fn(),
  resendInvitation: vi.fn(),
  inviteContributor: vi.fn(),
  connectProfile: vi.fn(),
  saveProfile: vi.fn(),
}));
vi.mock('../resources/accessResource', () => resource);
const { AccessSection } = await import('./AccessSection');

const listProfiles = vi.fn();
/** As the editors' pages use it: the profiles are also in the list above. */
function Section() {
  return <AccessSection profiles={useLoaded<EditorialContributor[]>(listProfiles)} />;
}

const bart = makeEditorialContributor({ id: 'p-1' });
const profile = makeEditorialContributor({
  id: 'p-9',
  name: 'Nils Prov',
  hidden: true,
  free: false,
});
const nils: Access = {
  contributorId: 'c-9',
  name: 'Nils Prov',
  email: 'nils@example.org',
  state: 'invited',
  since: '2026-12-29T09:12:00+00:00',
  wasSent: true,
  mayChangeProfile: true,
};
const show = async (...people: Access[]) => {
  resource.listAccess.mockImplementation(() => answered(people));
  renderAsEditor(<Section />);
  return screen.findAllByTestId('access-row');
};

describe('who can write for Torgny (US1.1)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    listProfiles.mockImplementation(() => answered([bart, profile]));
  });

  it('shows each person with address and state, and a new link only for those invited', async () => {
    const rows = await show(
      nils,
      { ...nils, contributorId: 'c-2', name: 'Ada', state: 'active' },
      { ...nils, contributorId: 'c-3', name: 'Bo', state: 'removed' },
    );
    expect(rows[0]).toHaveTextContent(/Nils Prov.*nils@example\.org.*Inbjuden.*Skickad /);
    expect(rows[1]).toHaveTextContent(/Ada.*Aktiv.*Sedan /);
    expect(rows[2]).toHaveTextContent(/Bo.*Borttagen.*Sedan /);
    expect(screen.getAllByRole('button', { name: /Skicka igen/ })).toHaveLength(1);
  });

  it('says when an invitation was never sent, and offers another try (NFR7.11)', async () => {
    const [row] = await show({ ...nils, wasSent: false });
    expect(row).toHaveTextContent('Inbjudan är inte skickad');
    expect(
      within(row!).getByRole('button', { name: 'Försök igen: Nils Prov' }),
    ).toBeInTheDocument();
  });

  it.each([
    ['sent', 'Inbjudan är skickad till Nils Prov.'],
    ['not_sent', 'Inbjudan till Nils Prov är inte skickad.'],
    ['limit', 'Gränsen för mejl är nådd.'],
    ['busy', 'Inbjudan skickas redan.'],
    ['state_changed', 'Nils Prov är inte inbjuden längre.'],
  ])('sends a new link, says how it went (%s) and loads the list again', async (outcome, words) => {
    resource.resendInvitation.mockImplementation(() => answered({ outcome }));
    await show(nils);
    await userEvent.click(screen.getByTestId('access-resend'));
    expect(await screen.findByTestId('access-result')).toHaveTextContent(words);
    expect(resource.resendInvitation).toHaveBeenCalledWith('c-9');
    await waitFor(() => expect(resource.listAccess).toHaveBeenCalledTimes(2));
  });

  it('points to the list after a lost answer', async () => {
    resource.resendInvitation.mockImplementation(() => failed('network'));
    await show(nils);
    await userEvent.click(screen.getByTestId('access-resend'));
    expect(await screen.findByTestId('access-result')).toHaveTextContent('Se i listan');
  });

  it('sends once, however many times the button is pressed', async () => {
    resource.resendInvitation.mockImplementation(() => new Promise(() => {}));
    await show(nils);
    await userEvent.dblClick(screen.getByTestId('access-resend'));
    expect(resource.resendInvitation).toHaveBeenCalledOnce();
    expect(screen.getByTestId('access-resend')).toHaveTextContent('Skickar…');
  });

  it('invites somebody, and shows them in the list', async () => {
    resource.inviteContributor.mockImplementation(() => {
      resource.listAccess.mockImplementation(() => answered([nils]));
      return answered({ outcome: 'sent' });
    });
    resource.listAccess.mockImplementation(() => answered([]));
    renderAsEditor(<Section />);
    expect(await screen.findByText('Ingen är inbjuden än.')).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('access-invite'));
    await userEvent.type(screen.getByTestId('invite-name'), 'Nils Prov');
    await userEvent.type(screen.getByTestId('invite-email'), 'nils@example.org');
    await userEvent.click(screen.getByTestId('invite-send'));
    expect(await screen.findByTestId('access-row')).toHaveTextContent('Nils Prov');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('access-result')).toHaveTextContent('skickad till Nils Prov');
  });

  it('offers another try when the list cannot be loaded', async () => {
    resource.listAccess.mockImplementationOnce(() => failed('network'));
    resource.listAccess.mockImplementation(() => answered([nils]));
    renderAsEditor(<Section />);
    await userEvent.click(await screen.findByRole('button', { name: 'Försök igen' }));
    expect(await screen.findByTestId('access-row')).toBeInTheDocument();
  });

  const press = (testId: string) => userEvent.click(screen.getByTestId(testId));
  const result = () => screen.findByTestId('access-result');

  it("opens the person's own profile, hidden until the first text (US5.2)", async () => {
    resource.saveProfile.mockImplementation(() =>
      answered({ outcome: 'saved', contributor: profile }),
    );
    await show({ ...nils, profileId: 'p-9' });
    await userEvent.click(screen.getByRole('button', { name: 'Ändra profil: Nils Prov' }));
    expect(screen.getByRole('dialog', { name: 'Profil för Nils Prov' })).toBeInTheDocument();
    expect(screen.getByTestId('contributor-role')).toHaveValue('Politisk analytiker');
    await press('contributor-save');
    expect(resource.saveProfile).toHaveBeenCalledWith(
      'c-9',
      expect.objectContaining({ id: 'p-9', updatedAt: profile.updatedAt }),
    );
    expect(await result()).toHaveTextContent(
      'Nils Prov är sparad. Profilen syns inte för läsarna än.',
    );
    await waitFor(() => expect(listProfiles).toHaveBeenCalledTimes(2));
  });

  it('gives a person without a profile one that nobody has', async () => {
    resource.connectProfile.mockImplementationOnce(() => answered('profile_taken'));
    resource.connectProfile.mockImplementation(() => answered('done'));
    await show(nils);
    await press('access-profile');
    const choice = screen.getByTestId('profile-choose');
    expect(choice).not.toHaveTextContent('Nils Prov');
    await press('profile-save');
    expect(choice).toHaveAccessibleDescription('Välj en profil.');
    await userEvent.selectOptions(choice, 'Bart Ketling');
    await press('profile-save');
    expect(choice).toHaveAccessibleDescription('Profilen har redan en skribent. Välj en annan.');
    await press('profile-save');
    expect(resource.connectProfile).toHaveBeenLastCalledWith('c-9', 'p-1');
    expect(await result()).toHaveTextContent('Profilen för Nils Prov är sparad.');
  });

  it('can exchange a wrong profile, after a question if something was changed (pictures BR7.2)', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    resource.connectProfile.mockImplementation(() => answered('done'));
    await show({ ...nils, profileId: 'p-9' });
    await press('access-profile');
    await userEvent.type(screen.getByTestId('contributor-role'), '!');
    await press('profile-other');
    expect(confirm).toHaveBeenCalledOnce();
    expect(screen.getByTestId('contributor-role')).toHaveValue('Politisk analytiker!');
    confirm.mockReturnValue(true);
    await press('profile-other');
    await userEvent.selectOptions(screen.getByTestId('profile-choose'), 'Bart Ketling');
    await press('profile-save');
    expect(resource.connectProfile).toHaveBeenCalledWith('c-9', 'p-1');
    confirm.mockRestore();
  });

  it('offers no other profile when a text has been accepted (pictures BR7.2)', async () => {
    await show({ ...nils, profileId: 'p-9', mayChangeProfile: false });
    await press('access-profile');
    expect(screen.getByTestId('contributor-role')).toBeInTheDocument();
    expect(screen.queryByTestId('profile-other')).not.toBeInTheDocument();
  });

  it('says when the profile cannot be exchanged any more (decisions BR4.4)', async () => {
    resource.connectProfile.mockImplementation(() => answered('has_texts'));
    await show(nils);
    await press('access-profile');
    await userEvent.selectOptions(screen.getByTestId('profile-choose'), 'Bart Ketling');
    await press('profile-save');
    expect(await screen.findByTestId('profile-failure')).toHaveTextContent(
      'Skribenten har redan en text med en annan profil',
    );
  });

  it('writes a new profile for a person without one', async () => {
    resource.saveProfile.mockImplementation(() =>
      answered({ outcome: 'saved', contributor: profile }),
    );
    await show(nils);
    await press('access-profile');
    await press('profile-new');
    await press('profile-save');
    expect(screen.getByTestId('contributor-name')).toHaveValue('Nils Prov');
    await press('contributor-save');
    expect(resource.saveProfile).toHaveBeenCalledWith(
      'c-9',
      expect.objectContaining({ updatedAt: null }),
    );
    expect(await result()).toHaveTextContent('syns inte för läsarna än');
  });

  it('opens the form with what was written when only the profile failed (decisions NFR7.44)', async () => {
    resource.inviteContributor.mockImplementation(() => answered({ outcome: 'sent' }));
    resource.saveProfile.mockImplementationOnce(() => failed('network'));
    resource.saveProfile.mockImplementation(() =>
      answered({ outcome: 'saved', contributor: profile }),
    );
    await show(nils);
    await press('access-invite');
    await userEvent.type(screen.getByTestId('invite-name'), 'Ada Prov');
    await userEvent.type(screen.getByTestId('invite-email'), 'ada@example.org');
    await press('profile-new');
    await userEvent.type(screen.getByTestId('contributor-role'), 'Lärare');
    await userEvent.type(screen.getByTestId('contributor-bio'), 'Skriver.');
    await press('invite-send');
    expect(await result()).toHaveTextContent('Inbjudan är skickad, men profilen är inte sparad.');
    expect(screen.getByRole('dialog', { name: 'Profil för Ada Prov' })).toBeInTheDocument();
    expect(screen.getByTestId('contributor-role')).toHaveValue('Lärare');
    await press('contributor-save');
    const ids = resource.saveProfile.mock.calls.map((call) => (call[1] as { id: string }).id);
    expect(ids[1]).toBe(ids[0]);
    expect(await result()).toHaveTextContent('är sparad');
  });

  it('says it when the profiles could not be loaded, and tries again', async () => {
    listProfiles.mockImplementation(() => failed('network'));
    await show(nils);
    await press('access-profile');
    expect(await result()).toHaveTextContent('Skribenterna kunde inte hämtas.');
    await waitFor(() => expect(listProfiles).toHaveBeenCalledTimes(2));
  });
});
