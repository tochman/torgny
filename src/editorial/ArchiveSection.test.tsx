import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEditorialArticle } from '../test/editorialFactories';
import { answered, renderAsEditor } from '../test/editorialRender';
import type { ArchiveSectionProps } from './ArchiveSection';

const resource = vi.hoisted(() => ({
  getEditorialArticle: vi.fn(),
  archiveArticle: vi.fn(),
}));
vi.mock('../resources/editorialResource', () => resource);
const { ArchiveSection } = await import('./ArchiveSection');

const draft = makeEditorialArticle({ revision: 3 });
const published = makeEditorialArticle({
  revision: 3,
  state: 'published',
  publishedAt: '2026-12-01T07:00:00Z',
  slugLocked: true,
});

function show(props: Partial<ArchiveSectionProps> = {}) {
  const all: ArchiveSectionProps = {
    article: draft,
    hasUnsaved: false,
    busy: false,
    save: vi.fn(() => Promise.resolve(makeEditorialArticle({ revision: 4 }))),
    onChanged: vi.fn(),
    onConflict: vi.fn(),
    onWorking: vi.fn(),
    ...props,
  };
  renderAsEditor(<ArchiveSection {...all} />);
  return all;
}
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));

describe('archiving, apart at the bottom (US-0612 FR1, US-0613 FR3.6)', () => {
  beforeEach(() => vi.resetAllMocks());

  it('sits in its own section, which says what an administrator can do', () => {
    show();
    const section = screen.getByRole('region', { name: 'Arkivera eller radera' });
    expect(section).toHaveTextContent('En administratör kan radera artikeln permanent');
  });

  it('warns that a published article is live before it archives it, with the reason (FR1.2, FR1.5)', async () => {
    const archived = makeEditorialArticle({ revision: 4, archived: true });
    resource.archiveArticle.mockImplementation(() =>
      answered({ outcome: 'done', article: archived }),
    );
    const { onChanged } = show({ article: published });
    await press('Arkivera');
    const dialog = screen.getByTestId('confirm-dialog');
    expect(dialog).toHaveTextContent(
      'Artikeln är publicerad. Den tas bort från webbplatsen direkt',
    );
    expect(resource.archiveArticle).not.toHaveBeenCalled();

    await userEvent.type(within(dialog).getByLabelText('Anledning (frivillig)'), ' Inaktuell ');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Arkivera' }));
    expect(resource.archiveArticle).toHaveBeenCalledWith('a-1', 3, 'Inaktuell');
    expect(onChanged).toHaveBeenCalledWith(archived);
  });

  it('archives a draft without the warning, and nothing when cancelled (FR1.1)', async () => {
    show();
    await press('Arkivera');
    const dialog = screen.getByTestId('confirm-dialog');
    expect(dialog).toHaveTextContent('Artikeln flyttas till Arkiverade');
    expect(dialog).not.toHaveTextContent('publicerad');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Avbryt' }));
    expect(resource.archiveArticle).not.toHaveBeenCalled();
  });

  it('saves what is written first, and archives the revision that was saved', async () => {
    resource.archiveArticle.mockImplementation(() =>
      answered({ outcome: 'done', article: makeEditorialArticle({ archived: true }) }),
    );
    const { save } = show({ hasUnsaved: true });
    await press('Arkivera');
    await userEvent.click(
      within(screen.getByTestId('confirm-dialog')).getByRole('button', { name: 'Arkivera' }),
    );
    expect(save).toHaveBeenCalledOnce();
    await waitFor(() => expect(resource.archiveArticle).toHaveBeenCalledWith('a-1', 4, ''));
  });

  it('says when somebody else had archived it already, and shows it as it is now (FR1.1)', async () => {
    const archived = makeEditorialArticle({ revision: 4, archived: true });
    resource.archiveArticle.mockImplementation(() => answered({ outcome: 'already_archived' }));
    resource.getEditorialArticle.mockImplementation(() => answered(archived));
    const { onChanged } = show();
    await press('Arkivera');
    await userEvent.click(
      within(screen.getByTestId('confirm-dialog')).getByRole('button', { name: 'Arkivera' }),
    );
    expect(await screen.findByTestId('archive-message')).toHaveTextContent(
      'Artikeln var redan arkiverad.',
    );
    expect(onChanged).toHaveBeenCalledWith(archived);
  });

  it('says so when the archive fails', async () => {
    resource.archiveArticle.mockImplementation(() =>
      Promise.resolve({ ok: false, error: 'network' }),
    );
    show();
    await press('Arkivera');
    await userEvent.click(
      within(screen.getByTestId('confirm-dialog')).getByRole('button', { name: 'Arkivera' }),
    );
    expect(await screen.findByTestId('archive-message')).toHaveTextContent(
      'Artikeln arkiverades inte.',
    );
  });
});
