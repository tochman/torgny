import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEditorialContributor } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';

const resource = vi.hoisted(() => ({
  listEditorialContributors: vi.fn(),
  saveContributor: vi.fn(),
  uploadImage: vi.fn(),
}));
vi.mock('../resources/editorialResource', () => resource);
const { ContributorsPage } = await import('./ContributorsPage');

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

  it('adds one, after saying that it is public at once (FR8.1, FR8.2)', async () => {
    renderAsEditor(<ContributorsPage />);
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
    renderAsEditor(<ContributorsPage />);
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
    renderAsEditor(<ContributorsPage />);
    await userEvent.click(await screen.findByTestId('contributor-change'));
    await submit();
    expect((await screen.findAllByText(new RegExp(message))).length).toBeGreaterThan(0);
    expect(dialog().getByLabelText('Namn')).toHaveValue('Bart Ketling');
  });

  it('asks before something written is thrown away', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderAsEditor(<ContributorsPage />);
    await userEvent.click(await screen.findByTestId('contributor-change'));
    await userEvent.type(dialog().getByLabelText('Roll'), '!');
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    confirm.mockReturnValue(true);
    await userEvent.click(screen.getByTestId('contributor-cancel'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    confirm.mockRestore();
  });

  it('says when they could not be loaded', async () => {
    resource.listEditorialContributors.mockImplementationOnce(() => failed('network'));
    renderAsEditor(<ContributorsPage />);
    await userEvent.click(await screen.findByTestId('load-retry'));
    expect(await screen.findByTestId('contributor-row')).toBeInTheDocument();
  });
});
