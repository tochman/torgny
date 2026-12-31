import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEditorialContributor } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';

const resource = vi.hoisted(() => ({
  inviteContributor: vi.fn(),
  connectProfile: vi.fn(),
  saveProfile: vi.fn(),
}));
vi.mock('../resources/accessResource', () => resource);
const { InviteDialog } = await import('./InviteDialog');

const onDone = vi.fn();
const onClose = vi.fn();
const onRestore = vi.fn();
const profiles = [
  makeEditorialContributor({ id: 'p-1', name: 'Bart Ketling' }),
  makeEditorialContributor({ id: 'p-2', name: 'Torgnys redaktion', free: false }),
];
const open = () =>
  renderAsEditor(
    <InviteDialog profiles={profiles} onDone={onDone} onRestore={onRestore} onClose={onClose} />,
  );
const email = () => screen.getByLabelText('E-post');
const send = () => userEvent.click(screen.getByTestId('invite-send'));
async function fillIn(name = 'Nils Prov', address = 'nils@example.org') {
  await userEvent.clear(screen.getByLabelText('Namn'));
  if (name) await userEvent.type(screen.getByLabelText('Namn'), name);
  await userEvent.clear(email());
  if (address) await userEvent.type(email(), address);
}

describe('inviting a contributor (US1.1)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    resource.inviteContributor.mockImplementation(() => answered({ outcome: 'sent' }));
  });

  it('sends the name, the address and the language of the e-mail', async () => {
    open();
    expect(screen.getByLabelText('Språk i mejlen')).toHaveValue('sv');
    await fillIn(' Nils Prov ', 'Nils@Example.org');
    await userEvent.selectOptions(screen.getByLabelText('Språk i mejlen'), 'en');
    await send();
    expect(resource.inviteContributor).toHaveBeenCalledWith({
      id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      name: 'Nils Prov',
      email: 'nils@example.org',
      language: 'en',
    });
    expect(onDone).toHaveBeenCalledWith('sent', 'Nils Prov', undefined);
  });

  it.each(['not_sent', 'limit'])('closes when the person is saved but %s', async (outcome) => {
    resource.inviteContributor.mockImplementation(() => answered({ outcome }));
    open();
    await fillIn();
    await send();
    expect(onDone).toHaveBeenCalledWith(outcome, 'Nils Prov', undefined);
  });

  it('says at each field what is wrong, and sends nothing (BR1.2)', async () => {
    open();
    await fillIn('', 'inte en adress');
    await send();
    expect(screen.getByLabelText('Namn')).toHaveFocus();
    expect(screen.getByLabelText('Namn')).toHaveAttribute('aria-invalid', 'true');
    expect(email()).toHaveAccessibleDescription(/Skriv en e-postadress/);
    expect(resource.inviteContributor).not.toHaveBeenCalled();
  });

  it.each([
    [{ outcome: 'already_active', name: 'Ada', since: '2026-12-01T09:00:00Z' }, /Ada har redan/],
    [{ outcome: 'already_invited', name: 'Ada', since: '2026-12-01T09:00:00Z' }, /Ada har redan/],
    [
      {
        outcome: 'was_removed',
        name: 'Ada',
        since: '2026-12-01T09:00:00Z',
        textsUntil: '2026-12-31',
      },
      /togs bort/,
    ],
    [{ outcome: 'is_editor' }, /tillhör en redaktör/],
  ])('says who has the address already: $outcome', async (answer, words) => {
    resource.inviteContributor.mockImplementation(() => answered(answer));
    open();
    await fillIn();
    await send();
    expect(email()).toHaveAccessibleDescription(words);
    expect(email()).toHaveFocus();
    expect(onDone).not.toHaveBeenCalled();
  });

  it.each([
    [
      { mustBeInvited: false, textsKept: true },
      'Ingen ny inbjudan behövs. Om du ger tillbaka tillgången kan Ada logga in som förut. ' +
        'Opublicerade texter finns kvar till 31 december 2026.',
    ],
    [
      { mustBeInvited: true, textsKept: false },
      'Om du ger tillbaka tillgången skickas en ny inbjudan. ' +
        'Opublicerade texter raderades 31 december 2026.',
    ],
  ])('offers to give access back instead: %j (leaving BR2.4, NFR7.106)', async (what, words) => {
    const ada = {
      outcome: 'was_removed',
      contributorId: 'c-2',
      name: 'Ada',
      since: '2026-12-01T09:00:00Z',
      textsUntil: '2026-12-31',
      ...what,
    };
    resource.inviteContributor.mockImplementation(() => answered(ada));
    open();
    await fillIn();
    await send();
    expect(screen.getByTestId('invite-removed')).toHaveTextContent(words);
    await userEvent.click(screen.getByRole('button', { name: 'Ge tillbaka tillgång' }));
    expect(onRestore).toHaveBeenCalledExactlyOnceWith(ada);
    // It is about that address only.
    await userEvent.type(email(), 'x');
    expect(screen.queryByTestId('invite-removed')).not.toBeInTheDocument();
  });

  it('keeps its id for the same address, so that trying again invites once (BR1.5)', async () => {
    resource.inviteContributor.mockImplementation(() => failed('network'));
    open();
    await fillIn();
    await send();
    expect(screen.getByTestId('invite-failure')).toHaveTextContent('Vi fick inget svar.');
    expect(email()).toHaveValue('nils@example.org');
    await send();
    await fillIn('Ada', 'ada@example.org');
    await send();
    const ids = resource.inviteContributor.mock.calls.map(([{ id }]) => id);
    expect(ids[1]).toBe(ids[0]);
    expect(ids[2]).not.toBe(ids[0]);
  });

  it('says that it is being sent already', async () => {
    resource.inviteContributor.mockImplementation(() => answered({ outcome: 'busy' }));
    open();
    await fillIn();
    await send();
    expect(screen.getByTestId('invite-failure')).toHaveTextContent('Inbjudan skickas redan.');
  });

  it('asks before it throws away what is written', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    open();
    await fillIn();
    await userEvent.click(screen.getByTestId('invite-cancel'));
    expect(onClose).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    await userEvent.click(screen.getByTestId('invite-cancel'));
    expect(onClose).toHaveBeenCalledOnce();
    confirm.mockRestore();
  });

  const choose = (way: string) => userEvent.click(screen.getByRole('radio', { name: way }));
  const invitedId = () => (resource.inviteContributor.mock.calls[0]?.[0] as { id: string }).id;

  it('leaves the profile for later unless something else is chosen (US5.2)', async () => {
    open();
    expect(screen.getByRole('radio', { name: 'Skriv profilen senare' })).toBeChecked();
    await fillIn();
    await send();
    expect(resource.connectProfile).not.toHaveBeenCalled();
    expect(resource.saveProfile).not.toHaveBeenCalled();
  });

  it('connects a profile that nobody has, once the person is invited (decisions BR4.4)', async () => {
    resource.connectProfile.mockImplementation(() => answered('done'));
    open();
    await fillIn();
    await choose('Välj en profil som finns');
    expect(screen.getByTestId('profile-choose')).not.toHaveTextContent('Torgnys redaktion');
    await send();
    expect(screen.getByTestId('profile-choose')).toHaveAccessibleDescription('Välj en profil.');
    expect(resource.inviteContributor).not.toHaveBeenCalled();
    await userEvent.selectOptions(screen.getByTestId('profile-choose'), 'Bart Ketling');
    await send();
    expect(resource.connectProfile).toHaveBeenCalledWith(invitedId(), 'p-1');
    expect(onDone).toHaveBeenCalledWith('sent', 'Nils Prov', { saved: true });
  });

  async function writeNew() {
    await fillIn();
    await choose('Skriv en ny profil');
    await userEvent.type(screen.getByLabelText('Roll'), 'Lärare');
    await userEvent.type(screen.getByLabelText('Presentation'), 'Skriver om skolan.');
    await userEvent.type(screen.getByLabelText('Ämnen'), 'Skola, EU');
  }

  it.each(['sent', 'not_sent', 'limit'])(
    'saves a new profile also when the e-mail is %s (decisions NFR7.44)',
    async (outcome) => {
      resource.inviteContributor.mockImplementation(() => answered({ outcome }));
      resource.saveProfile.mockImplementation(() =>
        answered({ outcome: 'saved', contributor: makeEditorialContributor() }),
      );
      open();
      await writeNew();
      await send();
      expect(resource.saveProfile).toHaveBeenCalledWith(
        invitedId(),
        expect.objectContaining({
          updatedAt: null,
          slug: 'nils-prov',
          content: expect.objectContaining({
            name: 'Nils Prov',
            role: 'Lärare',
            topics: ['Skola', 'EU'],
          }) as unknown,
        }),
      );
      expect(onDone).toHaveBeenCalledWith(outcome, 'Nils Prov', { saved: true });
    },
  );

  it.each([
    [() => failed('network'), []],
    [
      () => answered({ outcome: 'problems', problems: [{ field: 'bio', reason: 'too_long' }] }),
      [{ field: 'bio', reason: 'too_long' }],
    ],
  ])('hands over what was written when only the profile fails (%#)', async (outcome, problems) => {
    resource.saveProfile.mockImplementation(outcome);
    open();
    await writeNew();
    await send();
    expect(onDone).toHaveBeenCalledWith('sent', 'Nils Prov', {
      saved: false,
      contributorId: invitedId(),
      unsaved: {
        id: expect.any(String) as unknown,
        content: expect.objectContaining({
          name: 'Nils Prov',
          bio: 'Skriver om skolan.',
        }) as unknown,
        problems,
      },
    });
  });

  it('says what a new profile lacks before anybody is invited', async () => {
    open();
    await fillIn();
    await choose('Skriv en ny profil');
    await send();
    expect(screen.getByLabelText('Roll')).toHaveFocus();
    expect(screen.getByLabelText('Presentation')).toHaveAccessibleDescription(
      'Presentation saknas.',
    );
    expect(resource.inviteContributor).not.toHaveBeenCalled();
  });
});
