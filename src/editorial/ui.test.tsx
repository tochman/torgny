import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/render';
import { AttentionLabel, Collapsible, ListPage, StateBadge } from './ui';

describe('the parts every page shares (US-0613 FR5.1)', () => {
  beforeEach(() => window.localStorage.clear());

  it('names and colours a state the same way everywhere', () => {
    renderWithProviders(
      <>
        <StateBadge state="draft" testId="a" />
        <StateBadge state="scheduled" testId="b" />
        <StateBadge state="published" testId="c" />
        <StateBadge state="archived" testId="d" />
        <StateBadge state="published" testId="e" />
      </>,
    );
    expect(screen.getByTestId('a')).toHaveTextContent('Utkast');
    expect(screen.getByTestId('b')).toHaveTextContent('Schemalagd');
    expect(screen.getByTestId('c')).toHaveTextContent('Publicerad');
    expect(screen.getByTestId('d')).toHaveTextContent('Arkiverad');
    expect(screen.getByTestId('c').className).toBe(screen.getByTestId('e').className);
    expect(screen.getByTestId('c').className).not.toBe(screen.getByTestId('a').className);
  });

  it('lays out a list page: title, count and action, then the filters, then the list (FR4.1)', () => {
    renderWithProviders(
      <ListPage
        title="Saker"
        count={<p>3 saker</p>}
        action={<button type="button">Ny sak</button>}
        filters={<input aria-label="Sök" />}
      >
        <ul aria-label="listan" />
      </ListPage>,
    );
    const heading = screen.getByRole('heading', { level: 1, name: 'Saker' });
    const search = screen.getByLabelText('Sök');
    const list = screen.getByRole('list', { name: 'listan' });
    expect(screen.getByText('3 saker')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ny sak' })).toBeInTheDocument();
    expect(heading.compareDocumentPosition(search) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(search.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows an attention label as it is given', () => {
    renderWithProviders(<AttentionLabel testId="label">Opublicerade ändringar</AttentionLabel>);
    expect(screen.getByTestId('label')).toHaveTextContent('Opublicerade ändringar');
  });
});

describe('a section that opens and closes (US-0613 FR3.2, FR3.4, NFR1)', () => {
  beforeEach(() => window.localStorage.clear());

  const section = (props: { defaultOpen?: boolean; openNow?: boolean } = {}) => (
    <Collapsible name="test" title="Detaljer" summary="Ledare · Svenska" testId="sec" {...props}>
      <label>
        Ämne <input />
      </label>
    </Collapsible>
  );

  it('has a heading that is a button with aria-expanded, and a line that says what is inside', async () => {
    renderWithProviders(section({ defaultOpen: false }));
    const toggle = screen.getByRole('button', { name: /Detaljer/ });
    expect(screen.getByRole('heading', { level: 2 })).toContainElement(toggle);
    expect(toggle).toHaveTextContent('Ledare · Svenska');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByLabelText('Ämne')).not.toBeVisible();
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByLabelText('Ämne')).toBeVisible();
  });

  it('keeps what is written in it while it is closed', async () => {
    renderWithProviders(section());
    await userEvent.type(screen.getByLabelText('Ämne'), 'Energi');
    await userEvent.click(screen.getByRole('button', { name: /Detaljer/ }));
    await userEvent.click(screen.getByRole('button', { name: /Detaljer/ }));
    expect(screen.getByLabelText('Ämne')).toHaveValue('Energi');
  });

  it('remembers whether it is open, one key for each section', async () => {
    const { unmount } = renderWithProviders(section());
    await userEvent.click(screen.getByRole('button', { name: /Detaljer/ }));
    expect(window.localStorage.getItem('torgny.editor.section.test')).toBe('closed');
    unmount();
    renderWithProviders(section());
    expect(screen.getByRole('button', { name: /Detaljer/ })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('opens when asked to, and can be closed again', async () => {
    const { rerender } = renderWithProviders(section({ defaultOpen: false }));
    rerender(section({ defaultOpen: false, openNow: true }));
    const toggle = screen.getByRole('button', { name: /Detaljer/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    // Asked to open is not what the editor chose: nothing is stored until a click.
    expect(window.localStorage.getItem('torgny.editor.section.test')).toBe('closed');
  });
});
