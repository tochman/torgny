import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { Access, RemovalPreview } from './contributorModel';

const resource = vi.hoisted(() => ({ previewRemoval: vi.fn(), removeAccess: vi.fn() }));
vi.mock('../resources/accessResource', () => resource);
const { RemoveAccessDialog } = await import('./RemoveAccessDialog');

const nothing: RemovalPreview = {
  termsAccepted: true,
  hasProfile: true,
  deleteOn: '2027-01-30',
  toTakeBack: 0,
  toDelete: 0,
  toKeep: 0,
  unsubmittedChanges: false,
  declined: 0,
  published: 0,
  scheduled: 0,
};
const onDone = vi.fn();
const onClose = vi.fn();
const open = (preview: Partial<RemovalPreview>, state: Access['state'] = 'active') => {
  resource.previewRemoval.mockImplementation(() => answered({ ...nothing, ...preview }));
  const person = { contributorId: 'c-9', name: 'Nils Prov', state };
  renderAsEditor(<RemoveAccessDialog person={person} onDone={onDone} onClose={onClose} />);
};
const lines = async () => (await screen.findAllByRole('listitem')).map((line) => line.textContent);
const confirm = () => userEvent.click(screen.getByTestId('remove-confirm'));

describe('the question before access is removed (US6.1, leaving BR1.2)', () => {
  beforeEach(() => vi.resetAllMocks());

  it.each([
    [1, '1 ändring av en publicerad text raderas 30 januari 2027. Texten ligger kvar som den är.'],
    [
      2,
      '2 ändringar av publicerade texter raderas 30 januari 2027. Texterna ligger kvar som de är.',
    ],
  ])(
    'says what happens to changes of published texts: %s (US-0211 FR4.5)',
    async (changes, line) => {
      open({ changes });
      expect(await lines()).toEqual([line]);
    },
  );

  it('says what happens to the texts, one line for each kind', async () => {
    open({
      toTakeBack: 2,
      toDelete: 3,
      toKeep: 2,
      unsubmittedChanges: true,
      declined: 2,
      published: 4,
      scheduled: 1,
    });
    expect(screen.getByRole('heading')).toHaveTextContent('Ta bort tillgången för Nils Prov?');
    expect(screen.getByRole('heading')).toHaveFocus();
    expect(screen.getByRole('dialog')).toHaveTextContent(
      'Nils Prov kan inte längre logga in här. Det gäller direkt.',
    );
    expect(await lines()).toEqual([
      '2 texter som väntar tas tillbaka.',
      '3 opublicerade texter raderas 30 januari 2027, om du inte ger tillbaka tillgången före dess.',
      '2 texter som har varit publicerade eller godkända blir kvar hos redaktionen.',
      'Ändringar som inte har godkänts i dem raderas 30 januari 2027.',
      '2 avböjda texter raderas 12 månader efter beslutet, som förut.',
      '4 publicerade och 1 schemalagd text påverkas inte. Namn och profil finns kvar.',
    ]);
    // So that the numbers are read aloud when they come (leaving NFR5.11).
    expect(screen.getByRole('status')).toHaveTextContent('2 texter som väntar');
  });

  it('counts one as one', async () => {
    open({
      toTakeBack: 1,
      toDelete: 1,
      toKeep: 1,
      unsubmittedChanges: true,
      declined: 1,
      published: 1,
    });
    expect(await lines()).toEqual([
      '1 text som väntar tas tillbaka.',
      '1 opublicerad text raderas 30 januari 2027, om du inte ger tillbaka tillgången före dess.',
      '1 text som har varit publicerad eller godkänd blir kvar hos redaktionen.',
      'Ändringar som inte har godkänts i den raderas 30 januari 2027.',
      '1 avböjd text raderas 12 månader efter beslutet, som förut.',
      '1 publicerad text påverkas inte. Namn och profil finns kvar.',
    ]);
  });

  it('says when there are no texts', async () => {
    open({});
    expect(await lines()).toEqual(['Nils Prov har inga texter.']);
  });

  it('asks about an invitation, and says that the profile becomes free', async () => {
    open({ termsAccepted: false }, 'invited');
    expect(screen.getByRole('heading')).toHaveTextContent('Ta bort inbjudan till Nils Prov?');
    expect(screen.getByRole('dialog')).toHaveTextContent(
      'Länken i mejlet slutar fungera direkt. Nils Prov får inget mejl om det.',
    );
    expect(await lines()).toEqual(['Profilen blir ledig och kan väljas till en annan inbjudan.']);
  });

  it('removes nothing before the numbers are there', async () => {
    resource.previewRemoval.mockImplementation(() => new Promise(() => {}));
    const person = { contributorId: 'c-9', name: 'Nils Prov', state: 'active' } as const;
    renderAsEditor(<RemoveAccessDialog person={person} onDone={onDone} onClose={onClose} />);
    expect(screen.getByTestId('remove-consequences')).toHaveTextContent('Hämtar…');
    await confirm();
    expect(resource.removeAccess).not.toHaveBeenCalled();
  });

  it('says when the numbers could not be fetched, and offers another try', async () => {
    resource.previewRemoval.mockImplementationOnce(() => failed('network'));
    const person = { contributorId: 'c-9', name: 'Nils Prov', state: 'active' } as const;
    renderAsEditor(<RemoveAccessDialog person={person} onDone={onDone} onClose={onClose} />);
    expect(await screen.findByTestId('load-error')).toHaveTextContent(
      'Det gick inte att hämta vad som händer med texterna.',
    );
    await confirm();
    expect(resource.removeAccess).not.toHaveBeenCalled();
    resource.previewRemoval.mockImplementation(() => answered(nothing));
    await userEvent.click(screen.getByTestId('load-retry'));
    expect(await lines()).toHaveLength(1);
  });

  it.each([
    ['removed', () => answered('removed'), 'removed'],
    ['somebody else was first', () => answered('state_changed'), 'changed'],
    ['the person is gone', () => answered('not_found'), 'changed'],
    ['no answer', () => failed('network'), 'unknown'],
  ])('tells the list how it went: %s', async (_, answer, result) => {
    resource.removeAccess.mockImplementation(answer);
    open({});
    await lines();
    await confirm();
    expect(resource.removeAccess).toHaveBeenCalledExactlyOnceWith('c-9');
    await waitFor(() => expect(onDone).toHaveBeenCalledExactlyOnceWith(result));
  });

  it('removes once, however many times the button is pressed, and nothing when cancelled', async () => {
    resource.removeAccess.mockImplementation(() => new Promise(() => {}));
    open({});
    await lines();
    const buttons = screen.getAllByRole('button').map(({ textContent }) => textContent);
    expect(buttons).toEqual(['Avbryt', 'Ta bort tillgången']);
    await userEvent.dblClick(screen.getByTestId('remove-confirm'));
    expect(resource.removeAccess).toHaveBeenCalledOnce();
    expect(screen.getByTestId('remove-confirm')).toHaveTextContent('Tar bort…');
    await userEvent.click(screen.getByTestId('remove-cancel'));
    expect(onClose).not.toHaveBeenCalled();
  });
});
