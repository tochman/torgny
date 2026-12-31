import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEditorialArticle } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';

const resource = vi.hoisted(() => ({ getDeclinedText: vi.fn() }));
vi.mock('../resources/accessResource', () => resource);
const { DeclinedText } = await import('./DeclinedTextPage');

const show = () =>
  renderAsEditor(
    <DeclinedText id="t-1">
      <p>Bara rubriken</p>
    </DeclinedText>,
  );

describe('a declined text (leaving BR4.3)', () => {
  beforeEach(() => vi.resetAllMocks());

  it('can be read as it was declined, and not changed', async () => {
    const article = makeEditorialArticle({}, { headline: 'Byn', body: 'Så var det.' });
    resource.getDeclinedText.mockImplementation(() => answered(article));
    show();
    expect(await screen.findByTestId('declined-text')).toHaveTextContent(
      'Texten är avböjd. Den kan läsas men inte ändras.',
    );
    expect(resource.getDeclinedText).toHaveBeenCalledWith('t-1');
    expect(screen.getByText('Så var det.')).toBeInTheDocument();
    expect(screen.getByText('Byn')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByText('Bara rubriken')).not.toBeInTheDocument();
  });

  it('shows no text that was never accepted', async () => {
    resource.getDeclinedText.mockImplementation(() => answered(null));
    show();
    expect(await screen.findByText('Bara rubriken')).toBeInTheDocument();
    expect(screen.queryByTestId('declined-text')).not.toBeInTheDocument();
  });

  it('offers another try when it cannot be loaded', async () => {
    resource.getDeclinedText.mockImplementationOnce(() => failed('network'));
    resource.getDeclinedText.mockImplementation(() => answered(makeEditorialArticle()));
    show();
    await userEvent.click(await screen.findByTestId('load-retry'));
    expect(await screen.findByTestId('declined-text')).toBeInTheDocument();
  });
});
