import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  makeArticleVersion,
  makeContent,
  makeEditorialArticle,
  makeEditorialContributor,
} from '../test/editorialFactories';
import { answered, failed, renderAsContributor, renderAsEditor } from '../test/editorialRender';

const resource = vi.hoisted(() => ({
  PICTURE_PATH: '/bilder/',
  getPicture: vi.fn(),
  listArticleVersions: vi.fn(),
  listEditorialArticles: vi.fn(),
}));
vi.mock('../resources/editorialResource', () => resource);
const { PrivatePictures, ToolPicture } = await import('./PrivatePictures');
const { ArticlePreview } = await import('./ArticlePreview');
const { TextToRead } = await import('./WritingParts');
const { VersionsDialog } = await import('./VersionsDialog');

const LEAD = '/bilder/t-1/lead.webp';
const IN_BODY = '/bilder/t-1/body.webp';
const written = makeContent({
  body: `Först.\n\nMer.\n\n![En skola](${IN_BODY}) På landet | Foto: X\n\nSist.`,
  leadImageUrl: LEAD,
  leadImageAlt: 'En by',
  leadImageCredit: 'Foto: Y',
});
const source = (name: string) => screen.getByRole('img', { name }).getAttribute('src');

describe('contributors’ pictures in the tool (pictures BR2.2, BR2.3)', () => {
  const revoke = vi.fn();
  beforeEach(() => {
    vi.resetAllMocks();
    // Each copy is named after its file, so that the right one is seen in the right place.
    resource.getPicture.mockImplementation((address: string) => answered(new Blob([address])));
    let nr = 0;
    vi.stubGlobal(
      'URL',
      class extends URL {
        static createObjectURL = () => `blob:copy-${++nr}`;
        static revokeObjectURL = revoke;
      },
    );
    vi.stubGlobal('scrollTo', vi.fn());
  });
  afterEach(() => vi.unstubAllGlobals());

  it('are fetched once with the sign-in, and let go when the page closes', async () => {
    const { unmount } = renderAsContributor(
      <PrivatePictures>
        <ToolPicture src={LEAD} alt="En by" className="" />
        <ToolPicture src={LEAD} alt="Samma by" className="" />
        <ToolPicture src="/images/torgny.webp" alt="Torgnys egen" className="" />
      </PrivatePictures>,
    );
    await waitFor(() => expect(source('En by')).toBe('blob:copy-1'));
    expect(source('Samma by')).toBe('blob:copy-1');
    expect(source('Torgnys egen')).toBe('/images/torgny.webp');
    expect(resource.getPicture).toHaveBeenCalledExactlyOnceWith(LEAD);
    expect(revoke).not.toHaveBeenCalled();
    unmount();
    await waitFor(() => expect(revoke).toHaveBeenCalledExactlyOnceWith('blob:copy-1'));
  });

  it('say so when they cannot be fetched, with what they show', async () => {
    resource.getPicture.mockImplementation(() => failed('network'));
    renderAsContributor(
      <PrivatePictures>
        <ToolPicture src={LEAD} alt="En by" className="" testId="picture" />
      </PrivatePictures>,
    );
    await waitFor(() =>
      expect(screen.getByTestId('picture')).toHaveTextContent('Bilden kunde inte hämtas. En by'),
    );
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('are shown in the preview, the main picture and those in the text', async () => {
    renderAsContributor(
      <PrivatePictures>
        <ArticlePreview content={written} writer={{ name: 'Nils Prov' }} onBack={vi.fn()} />
      </PrivatePictures>,
    );
    await waitFor(() => expect(source('En by')).toMatch(/^blob:/));
    await waitFor(() => expect(source('En skola')).toMatch(/^blob:/));
    expect(source('En by')).not.toBe(source('En skola'));
  });

  it('are shown where a text is read, in their places and with caption and credit (US4.1)', async () => {
    renderAsEditor(
      <PrivatePictures>
        <TextToRead content={{ ...written, language: 'sv' }} />
      </PrivatePictures>,
    );
    await waitFor(() => expect(source('En skola')).toMatch(/^blob:/));
    const [lead, inBody] = screen.getAllByTestId('picture-to-read');
    expect(lead).toHaveTextContent('Foto: Y');
    expect(inBody).toHaveTextContent('På landet Foto: X');
    const place = (words: string) =>
      inBody!.compareDocumentPosition(screen.getByText(words)) & Node.DOCUMENT_POSITION_FOLLOWING;
    expect(place('Mer.')).toBeFalsy();
    expect(place('Sist.')).toBeTruthy();
  });

  it('are shown in an earlier version (US4.1)', async () => {
    resource.listArticleVersions.mockImplementation(() =>
      answered([makeArticleVersion({}, { leadImageUrl: LEAD, leadImageAlt: 'En by' })]),
    );
    renderAsEditor(
      <PrivatePictures>
        <VersionsDialog
          article={makeEditorialArticle({ state: 'published' })}
          content={makeContent()}
          hasUnsaved={false}
          busy={false}
          contributors={[makeEditorialContributor()]}
          onRestore={vi.fn()}
          onClose={vi.fn()}
        />
      </PrivatePictures>,
    );
    await waitFor(() => expect(source('En by')).toMatch(/^blob:/));
  });
});
