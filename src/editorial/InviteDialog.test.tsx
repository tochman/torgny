import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { answered, failed, renderAsEditor } from '../test/editorialRender';

const resource = vi.hoisted(() => ({ inviteContributor: vi.fn() }));
vi.mock('../resources/accessResource', () => resource);
const { InviteDialog } = await import('./InviteDialog');

const onDone = vi.fn();
const onClose = vi.fn();
const open = () => renderAsEditor(<InviteDialog onDone={onDone} onClose={onClose} />);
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
    expect(onDone).toHaveBeenCalledWith('sent', 'Nils Prov');
  });

  it.each(['not_sent', 'limit'])('closes when the person is saved but %s', async (outcome) => {
    resource.inviteContributor.mockImplementation(() => answered({ outcome }));
    open();
    await fillIn();
    await send();
    expect(onDone).toHaveBeenCalledWith(outcome, 'Nils Prov');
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
    [{ outcome: 'was_removed', name: 'Ada', since: '2026-12-01T09:00:00Z' }, /togs bort/],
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
});
