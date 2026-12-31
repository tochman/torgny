import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LANGUAGE_STORAGE_KEY } from '../i18n/language';
import {
  makeContent,
  makeEditorialContributor,
  makeRecord,
  makeSubmission,
} from '../test/editorialFactories';
import { answered, renderAsEditor } from '../test/editorialRender';
import type { Submission } from './model';

const resource = vi.hoisted(() => ({ saveProfile: vi.fn() }));
vi.mock('../resources/accessResource', () => resource);
const { SomebodyWasFirst, SubmissionPanel } = await import('./SubmissionPanel');

const onProfileSaved = vi.fn();
const show = (submission: Partial<Submission> = {}) =>
  renderAsEditor(
    <SubmissionPanel submission={makeSubmission(submission)} onProfileSaved={onProfileSaved} />,
  );
const panel = () => screen.getByTestId('submission-panel');

describe('about a submitted text (US4.1)', () => {
  beforeEach(() => vi.resetAllMocks());

  it('says who wrote it and what is suggested', () => {
    show({ suggestedSection: 'eu' });
    expect(panel()).toHaveTextContent(/Från Nils Prov, inskickad 30 december 2026/);
    expect(panel()).toHaveTextContent('Föreslår: Krönika, EU');
    expect(screen.queryByText('Tidigare beslut')).not.toBeInTheDocument();
    expect(screen.queryByTestId('profile-missing')).not.toBeInTheDocument();
  });

  it('has words for a writer whose data is erased (leaving NFR7.107)', () => {
    show({ contributorName: '', submittedAt: undefined });
    expect(panel()).toHaveTextContent('Tidigare skribent');
    expect(panel()).not.toHaveTextContent('inskickad');
  });

  it('leaves out what was not suggested', () => {
    show({ suggestedFormat: '' });
    expect(panel()).not.toHaveTextContent('Föreslår');
  });

  it('shows earlier decisions with their comments', () => {
    show({
      records: [
        makeRecord(),
        makeRecord({ id: 2, kind: 'returned', by: 'Bo', comment: 'Skriv om början.' }),
        makeRecord({ id: 3 }),
      ],
    });
    expect(screen.getByRole('heading', { name: 'Tidigare beslut' })).toBeInTheDocument();
    expect(screen.getAllByTestId('record')).toHaveLength(3);
    expect(panel()).toHaveTextContent('Skriv om början.');
  });

  it('writes the missing profile here, and moves on to the panel (decisions BR4.2)', async () => {
    const profile = makeEditorialContributor({ hidden: true });
    resource.saveProfile.mockImplementation(() =>
      answered({ outcome: 'saved', contributor: profile }),
    );
    show({ profileMissing: true });
    expect(screen.getByTestId('profile-missing')).toHaveTextContent(
      'Nils Prov har ingen profil än. Texten kan inte publiceras utan den.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Skriv profilen' }));
    await userEvent.click(screen.getByTestId('contributor-save'));
    expect(resource.saveProfile).toHaveBeenCalledWith(
      'w-1',
      expect.objectContaining({ updatedAt: null, slug: 'nils-prov' }),
    );
    expect(onProfileSaved).toHaveBeenCalledWith(profile);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(panel()).toHaveFocus();
  });
});

describe('somebody was first (decisions BR1.3)', () => {
  it('says it in English too, and copies nothing when everything was saved', () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    renderAsEditor(<SomebodyWasFirst record={makeRecord({ kind: 'taken_back' })} unsaved={null} />);
    window.localStorage.clear();
    const notice = screen.getByRole('alert');
    expect(notice).toHaveTextContent('Your decision does not count');
    expect(notice).toHaveTextContent('Nils Prov took the text back');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('says that the contributor has gone on with a text that was taken down (after BR4.3)', () => {
    renderAsEditor(<SomebodyWasFirst record={null} contributorName="Nils Prov" unsaved={null} />);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Nils Prov har sparat en ändring i texten. Den kan publiceras först när den har skickats in igen.',
    );
  });

  it('copies what was not saved', async () => {
    const user = userEvent.setup();
    const unsaved = makeContent({ headline: 'Ny rubrik', body: 'Ny text.' });
    renderAsEditor(
      <SomebodyWasFirst record={makeRecord({ kind: 'returned' })} unsaved={unsaved} />,
    );
    await user.click(screen.getByRole('button', { name: 'Kopiera det som inte sparades' }));
    expect(await navigator.clipboard.readText()).toBe('Ny rubrik\n\nNy text.');
    expect(await screen.findByTestId('conflict-copied')).toBeInTheDocument();
  });
});
