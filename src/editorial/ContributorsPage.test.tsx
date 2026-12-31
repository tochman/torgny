import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEditorialContributor } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { EditorialContributor } from './model';
import { useLoaded } from './useLoaded';

const resource = vi.hoisted(() => ({
  listEditorialContributors: vi.fn(),
  saveContributor: vi.fn(),
  uploadImage: vi.fn(),
}));
vi.mock('../resources/editorialResource', () => resource);
const { ContributorsPage } = await import('./ContributorsPage');

/** As the editors' pages use it: they load the profiles, for the list of who has access too. */
function Page() {
  return (
    <ContributorsPage
      loaded={useLoaded<EditorialContributor[]>(resource.listEditorialContributors)}
    />
  );
}

const bart = makeEditorialContributor();
const dialog = () => within(screen.getByRole('dialog'));
const submit = () => userEvent.click(screen.getByTestId('contributor-save'));

describe('contributors (FR8)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    resource.listEditorialContributors.mockImplementation(() => answered([bart]));
    resource.saveContributor.mockImplementation(() =>
      answered({ outcome: 'saved', contributor: bart }),
    );
  });

  it('finds one by name, with the search in the address (US-0613 FR4.2)', async () => {
    resource.listEditorialContributors.mockImplementation(() =>
      answered([
        bart,
        makeEditorialContributor({ id: 'c-2', name: 'Erik Lund' }),
        makeEditorialContributor({ id: 'c-3', name: 'Torgnys redaktion' }),
      ]),
    );
    renderAsEditor(<Page />, { path: '/redaktion/skribenter?q=lund' });
    const names = async () =>
      (await screen.findAllByTestId('contributor-row')).map(
        (row) => row.querySelector('strong')?.textContent,
      );
    expect(await names()).toEqual(['Erik Lund']);
    expect(screen.getByLabelText('Sök namn')).toHaveValue('lund');

    await userEvent.clear(screen.getByLabelText('Sök namn'));
    expect(await names()).toHaveLength(3);
    await userEvent.type(screen.getByLabelText('Sök namn'), 'TORGNY');
    expect(await names()).toEqual(['Torgnys redaktion']);
    await userEvent.type(screen.getByLabelText('Sök namn'), 'x');
    expect(screen.getByTestId('people-no-match')).toHaveTextContent('Ingen skribent stämmer');
    expect(screen.queryByTestId('contributor-row')).not.toBeInTheDocument();
  });

  it('uses the same page layout as the article list (US-0613 FR4.1)', async () => {
    renderAsEditor(<Page />);
    expect(screen.getByRole('heading', { level: 1, name: 'Skribenter' })).toBeInTheDocument();
    expect(within(screen.getByTestId('filter-bar')).getByLabelText('Sök namn')).toBeInTheDocument();
    expect(await screen.findAllByTestId('contributor-row')).toHaveLength(1);
  });

  it('adds one, after saying that it is public at once (FR8.1, FR8.2)', async () => {
    renderAsEditor(<Page />);
    await userEvent.click(screen.getByTestId('contributor-add'));
    expect(screen.getByTestId('contributor-public')).toHaveTextContent(
      'syns för läsarna så fort de sparas',
    );
    await userEvent.type(dialog().getByLabelText('Namn'), 'Åsa Öberg');
    expect(screen.getByRole('dialog')).toHaveTextContent('/skribenter/asa-oberg');
    await userEvent.type(dialog().getByLabelText('Roll'), 'Krönikör');
    await userEvent.type(dialog().getByLabelText('Presentation'), 'Skriver.');
    await userEvent.type(dialog().getByLabelText('Ämnen'), 'EU, , Klimat ');
    await submit();
    expect(resource.saveContributor).toHaveBeenCalledWith({
      id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      updatedAt: null,
      slug: 'asa-oberg',
      content: {
        name: 'Åsa Öberg',
        role: 'Krönikör',
        language: 'sv',
        bio: 'Skriver.',
        topics: ['EU', 'Klimat'],
        portraitUrl: '',
        portraitAlt: '',
      },
    });
    expect(await screen.findByTestId('contributor-saved')).toBeInTheDocument();
    expect(resource.listEditorialContributors).toHaveBeenCalledTimes(2);
  });

  it('changes one, whose address stays (FR8.1, FR8.3)', async () => {
    renderAsEditor(<Page />);
    await userEvent.click(await screen.findByRole('button', { name: 'Ändra Bart Ketling' }));
    await userEvent.type(dialog().getByLabelText('Namn'), ' den andre');
    expect(screen.getByRole('dialog')).toHaveTextContent('/skribenter/bart-ketling');
    await submit();
    expect(resource.saveContributor).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'c-1',
        // Exactly as the database wrote it, or every change would look like somebody else's.
        updatedAt: '2026-12-01T09:00:00.123456+00:00',
        content: expect.objectContaining({ name: 'Bart Ketling den andre', topics: ['Energi'] }),
      }),
    );
  });

  it.each([
    [
      () => answered({ outcome: 'problems', problems: [{ field: 'bio', reason: 'missing' }] }),
      'Presentation saknas.',
    ],
    [
      () => answered({ outcome: 'conflict', changedAt: '2026-12-01T09:00:00Z' }),
      'Någon annan har ändrat skribenten.',
    ],
    [() => failed('network'), 'Skribenten sparades inte.'],
  ])('keeps the form open and says what is wrong (%#)', async (outcome, message) => {
    resource.saveContributor.mockImplementation(outcome);
    renderAsEditor(<Page />);
    await userEvent.click(await screen.findByTestId('contributor-change'));
    await submit();
    expect((await screen.findAllByText(new RegExp(message))).length).toBeGreaterThan(0);
    expect(dialog().getByLabelText('Namn')).toHaveValue('Bart Ketling');
  });

  it('asks before something written is thrown away', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderAsEditor(<Page />);
    await userEvent.click(await screen.findByTestId('contributor-change'));
    await userEvent.type(dialog().getByLabelText('Roll'), '!');
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    confirm.mockReturnValue(true);
    await userEvent.click(screen.getByTestId('contributor-cancel'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    confirm.mockRestore();
  });

  it('says that a hidden profile is not seen yet, in the form and after it (US5.2)', async () => {
    const hidden = makeEditorialContributor({ name: 'Nils Prov', hidden: true, free: false });
    resource.listEditorialContributors.mockImplementation(() => answered([hidden]));
    resource.saveContributor.mockImplementation(() =>
      answered({ outcome: 'saved', contributor: hidden }),
    );
    renderAsEditor(<Page />);
    expect(
      screen.getByText(/En ny skribents profil syns för läsarna först när/),
    ).toBeInTheDocument();
    await userEvent.click(await screen.findByTestId('contributor-change'));
    expect(screen.getByTestId('contributor-public')).toHaveTextContent(
      'Profilen syns för läsarna först när skribentens första text publiceras.',
    );
    expect(screen.getByTestId('contributor-save')).toHaveTextContent(/^Spara$/);
    await submit();
    expect(await screen.findByTestId('contributor-saved')).toHaveTextContent(
      'Nils Prov är sparad. Profilen syns inte för läsarna än.',
    );
  });

  it('says when they could not be loaded', async () => {
    resource.listEditorialContributors.mockImplementationOnce(() => failed('network'));
    renderAsEditor(<Page />);
    await userEvent.click(await screen.findByTestId('load-retry'));
    expect(await screen.findByTestId('contributor-row')).toBeInTheDocument();
  });
});
