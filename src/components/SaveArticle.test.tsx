import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readReadingList } from '../lib/readingList';
import { makeArticle } from '../test/factories';
import { renderWithProviders } from '../test/render';
import { SaveArticle } from './SaveArticle';

const swedish = makeArticle({
  slug: 'frihet',
  headline: 'Frihet',
  translation: {
    isTranslation: false,
    other: { slug: 'freedom', headline: 'Freedom', language: 'en' },
  },
});
const english = makeArticle({
  slug: 'freedom',
  headline: 'Freedom',
  language: 'en',
  translation: {
    isTranslation: true,
    other: { slug: 'frihet', headline: 'Frihet', language: 'sv' },
  },
});

const button = () => screen.getByRole('button', { name: /^Spara artikeln/ });

describe('SaveArticle (US-0106)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('saves, leads to the list, is still saved on return, and removes (FR1.1–FR1.3, NFR3)', async () => {
    const { unmount } = renderWithProviders(<SaveArticle article={swedish} />);
    expect(button()).toHaveAccessibleName('Spara artikeln: Frihet');
    expect(button()).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();

    button().focus();
    await userEvent.keyboard('{Enter}');
    expect(button()).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Artikeln finns i din läslista.');
    expect(screen.getByRole('link', { name: 'Till läslistan' })).toHaveAttribute(
      'href',
      '/laslista',
    );
    unmount();

    renderWithProviders(<SaveArticle article={swedish} />);
    expect(button()).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(button());
    expect(button()).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('status')).toHaveTextContent('Artikeln är borttagen från läslistan.');
    expect(readReadingList()).toEqual([]);
  });

  it('shows the same on both language versions, and removes for both (FR3.3)', async () => {
    const { rerender } = renderWithProviders(<SaveArticle article={swedish} />);
    await userEvent.click(button());
    rerender(<SaveArticle article={english} />);
    expect(button()).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(button());
    rerender(<SaveArticle article={swedish} />);
    expect(button()).toHaveAttribute('aria-pressed', 'false');
  });

  it('says when the browser cannot save, and is not shown as saved (FR1.4)', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    renderWithProviders(<SaveArticle article={swedish} />);
    await userEvent.click(button());
    expect(screen.getByRole('alert')).toHaveTextContent('Artikeln kunde inte sparas.');
    expect(button()).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();

    setItem.mockRestore();
    await userEvent.click(button());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(button()).toHaveAttribute('aria-pressed', 'true');
  });

  it('says when the browser cannot remove, and is still shown as saved (FR1.4)', async () => {
    renderWithProviders(<SaveArticle article={swedish} />);
    await userEvent.click(button());
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    await userEvent.click(button());
    expect(screen.getByRole('alert')).toHaveTextContent('Artikeln kunde inte tas bort.');
    expect(button()).toHaveAttribute('aria-pressed', 'true');
  });
});
