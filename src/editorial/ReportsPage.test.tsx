import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeCorrection, makeReport } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';

const resource = vi.hoisted(() => ({ listCorrections: vi.fn() }));
vi.mock('../resources/editorialResource', () => resource);
const { ReportsPage } = await import('./ReportsPage');

const DELETED = { id: 'a-2', headline: 'Den raderade', slug: 'den-raderade', deleted: true };
const closed = makeReport({
  id: 'r-2',
  article: DELETED,
  summary: 'Fel namn.',
  open: false,
  decisions: [{ outcome: 'corrected', note: 'Bytt.', actor: 'Erik', at: '2026-12-22T08:00:00Z' }],
});

describe('all reports and corrections (corrections FR5.2, FR5.3)', () => {
  beforeEach(() => vi.resetAllMocks());

  it('shows every report, or only the open ones, and leads to the article', async () => {
    resource.listCorrections.mockImplementation(() =>
      answered({
        reports: [makeReport(), closed],
        corrections: [makeCorrection({ article: DELETED, reportId: 'r-2' })],
      }),
    );
    renderAsEditor(<ReportsPage />);
    expect(await screen.findAllByTestId('report-row')).toHaveLength(2);
    expect(screen.getByTestId('reports-count')).toHaveTextContent('Anmälningar: 2, varav öppna: 1');
    expect(screen.getByRole('link', { name: 'En rubrik' })).toHaveAttribute(
      'href',
      '/redaktion/artiklar/a-1',
    );
    // A deleted article has no page to go to, but its name and address are kept.
    expect(screen.queryByRole('link', { name: 'Den raderade' })).not.toBeInTheDocument();
    expect(screen.getAllByTestId('reported-article-deleted')[0]).toHaveTextContent(
      '/articles/den-raderade',
    );
    expect(screen.getByTestId('correction-row')).toHaveTextContent('Efter anmälan: Fel namn.');

    await userEvent.selectOptions(screen.getByLabelText('Visa'), 'Bara öppna');
    expect(screen.getAllByTestId('report-row')).toHaveLength(1);
    expect(screen.getByTestId('report-row')).toHaveTextContent('Siffran i andra stycket är fel.');
  });

  it('says that there are none', async () => {
    resource.listCorrections.mockImplementation(() => answered({ reports: [], corrections: [] }));
    renderAsEditor(<ReportsPage />);
    expect(await screen.findByTestId('reports-count')).toHaveTextContent(
      'Det finns inga anmälningar.',
    );
    expect(screen.getByText('Det finns inga rättelser till läsarna.')).toBeInTheDocument();
  });

  it('says that they could not be loaded', async () => {
    resource.listCorrections.mockImplementation(() => failed('network'));
    renderAsEditor(<ReportsPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Anmälningarna och rättelserna kunde inte hämtas.',
    );
  });
});
