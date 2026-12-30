import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { Access } from './contributorModel';

const resource = vi.hoisted(() => ({
  listAccess: vi.fn(),
  resendInvitation: vi.fn(),
  inviteContributor: vi.fn(),
}));
vi.mock('../resources/accessResource', () => resource);
const { AccessSection } = await import('./AccessSection');

const nils: Access = {
  contributorId: 'c-9',
  name: 'Nils Prov',
  email: 'nils@example.org',
  state: 'invited',
  since: '2026-12-29T09:12:00+00:00',
  wasSent: true,
};
const show = async (...people: Access[]) => {
  resource.listAccess.mockImplementation(() => answered(people));
  renderAsEditor(<AccessSection />);
  return screen.findAllByTestId('access-row');
};

describe('who can write for Torgny (US1.1)', () => {
  beforeEach(() => vi.resetAllMocks());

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
    renderAsEditor(<AccessSection />);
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
    renderAsEditor(<AccessSection />);
    await userEvent.click(await screen.findByRole('button', { name: 'Försök igen' }));
    expect(await screen.findByTestId('access-row')).toBeInTheDocument();
  });
});
