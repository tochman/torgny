import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  makeCorrection,
  makeEditorialArticle,
  makeReport,
  makeTranslationLink,
} from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { CorrectionsSectionProps } from './CorrectionsSection';
import type { CorrectionsOverview } from './correctionsModel';

const resource = vi.hoisted(() => ({
  getCorrections: vi.fn(),
  addReport: vi.fn(),
  decideReport: vi.fn(),
  publishCorrection: vi.fn(),
  withdrawCorrection: vi.fn(),
}));
vi.mock('../resources/editorialResource', () => resource);
const { CorrectionsSection } = await import('./CorrectionsSection');
const { useLoaded } = await import('./useLoaded');

const onWriting = vi.fn();
const PUBLISHED = makeEditorialArticle({ state: 'published' });

/** Loads as the article's page does. */
function Section(props: Partial<CorrectionsSectionProps>) {
  const loaded = useLoaded<CorrectionsOverview | null>(resource.getCorrections);
  return (
    <CorrectionsSection
      article={PUBLISHED}
      hasUnsaved={false}
      loaded={loaded}
      onWriting={onWriting}
      {...props}
    />
  );
}
async function show(
  overview: Partial<CorrectionsOverview> = {},
  props: Partial<CorrectionsSectionProps> = {},
) {
  resource.getCorrections.mockImplementation(() =>
    answered({ reports: [], corrections: [], ...overview }),
  );
  renderAsEditor(<Section {...props} />);
  await waitFor(() => expect(screen.queryByText('Hämtar …')).not.toBeInTheDocument());
}
const done = (overview: Partial<CorrectionsOverview>) => () =>
  answered({ outcome: 'done', overview: { reports: [], corrections: [], ...overview } });
const click = (testId: string) => userEvent.click(screen.getByTestId(testId));
const message = () => screen.findByTestId('corrections-message');

describe('the reports about an article (corrections FR2)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.localStorage.clear();
  });

  it('enters a report with what it is about and its day, and asks for no name (FR2.1, FR2.5, NFR1)', async () => {
    resource.addReport.mockImplementation(done({ reports: [makeReport()] }));
    await show({}, { article: makeEditorialArticle() });
    const summary = screen.getByLabelText('Vad anmälan gäller');
    expect(summary).toHaveAccessibleDescription(/Skriv inte namn på eller kontaktuppgifter/);
    await userEvent.type(summary, 'Siffran är fel.');
    fireEvent.change(screen.getByLabelText('Dagen den kom in'), {
      target: { value: '2026-12-20' },
    });
    expect(onWriting).toHaveBeenLastCalledWith(true);
    await click('report-save');

    expect(resource.addReport).toHaveBeenCalledWith('a-1', 'Siffran är fel.', '2026-12-20');
    expect(await message()).toHaveTextContent('Anmälan är sparad.');
    expect(screen.getByRole('heading', { name: 'Anmälningar' })).toHaveFocus();
    expect(summary).toHaveValue('');
    expect(onWriting).toHaveBeenLastCalledWith(false);
    const report = screen.getByTestId('report');
    expect(report).toHaveTextContent('Siffran i andra stycket är fel.');
    expect(report).toHaveTextContent(
      'Kom in 20 december 2026. Införd 21 december 2026 kl. 09:00 av Anna.',
    );
    expect(within(report).getByTestId('report-state')).toHaveTextContent('Öppen');
  });

  it('says what is missing, and refuses a day that has not come (FR2.1)', async () => {
    await show();
    fireEvent.change(screen.getByTestId('report-day'), { target: { value: '2999-01-01' } });
    await click('report-save');
    expect(screen.getByText('Skriv vad anmälan gäller.')).toBeInTheDocument();
    expect(screen.getByText(/Ange vilken dag anmälan kom in/)).toBeInTheDocument();
    expect(screen.getByTestId('report-summary')).toHaveFocus();
    expect(resource.addReport).not.toHaveBeenCalled();
  });

  it('closes a report with an outcome and a reason, both required (FR2.2)', async () => {
    const decisions = [
      {
        outcome: 'no_error' as const,
        note: 'Siffran stämmer.',
        actor: 'Erik',
        at: '2026-12-22T08:00:00Z',
      },
    ];
    resource.decideReport.mockImplementation(
      done({ reports: [makeReport({ open: false, decisions })] }),
    );
    await show({ reports: [makeReport()] });
    await click('report-close');
    await click('confirm-ok');
    expect(screen.getByText('Välj ett utfall.')).toBeInTheDocument();
    expect(screen.getByText('Skriv en motivering.')).toBeInTheDocument();
    expect(resource.decideReport).not.toHaveBeenCalled();

    await userEvent.selectOptions(screen.getByLabelText('Utfall'), 'Inget fel');
    await userEvent.type(screen.getByLabelText('Motivering'), 'Siffran stämmer.');
    await click('confirm-ok');
    expect(resource.decideReport).toHaveBeenCalledWith('r-1', 'no_error', 'Siffran stämmer.');
    expect(await message()).toHaveTextContent('Anmälan är avslutad.');
    expect(screen.getByTestId('report-state')).toHaveTextContent('Avslutad: Inget fel');
    expect(screen.getByTestId('report-decision')).toHaveTextContent('Siffran stämmer.');
    expect(screen.getByTestId('report-decision')).toHaveTextContent('Erik');
  });

  it('opens a closed report again and keeps its history (FR2.4)', async () => {
    const closed = {
      outcome: 'other' as const,
      note: 'Svarade.',
      actor: 'Erik',
      at: '2026-12-22T08:00:00Z',
    };
    const reopened = { outcome: 'reopened' as const, actor: 'Anna', at: '2026-12-22T09:00:00Z' };
    resource.decideReport.mockImplementation(
      done({ reports: [makeReport({ decisions: [reopened, closed] })] }),
    );
    await show({ reports: [makeReport({ open: false, decisions: [closed] })] });
    await click('report-reopen');
    expect(resource.decideReport).toHaveBeenCalledWith('r-1', 'reopened', '');
    expect(await message()).toHaveTextContent('Anmälan är öppen igen.');
    const [first, second] = screen.getAllByTestId('report-decision');
    expect(first).toHaveTextContent('Öppnad igen');
    expect(second).toHaveTextContent('Svarade.');
  });

  it('keeps what was written when it cannot be sent, and loads how it is (NFR5)', async () => {
    resource.addReport.mockImplementation(() => failed('network'));
    await show();
    await userEvent.type(screen.getByTestId('report-summary'), 'Siffran är fel.');
    await click('report-save');
    expect(await message()).toHaveTextContent('Det du skrev finns kvar.');
    expect(screen.getByTestId('report-summary')).toHaveValue('Siffran är fel.');
    expect(onWriting).toHaveBeenLastCalledWith(true);
    expect(resource.getCorrections).toHaveBeenCalledTimes(2);
  });

  it('says so when somebody else has already closed the report', async () => {
    resource.decideReport.mockImplementation(() => answered({ outcome: 'already_closed' }));
    await show({ reports: [makeReport()] });
    await click('report-close');
    await userEvent.selectOptions(screen.getByTestId('report-outcome'), 'corrected');
    await userEvent.type(screen.getByTestId('report-note'), 'Rättad.');
    resource.getCorrections.mockImplementation(() =>
      answered({ reports: [makeReport({ open: false })], corrections: [] }),
    );
    await click('confirm-ok');
    expect(await message()).toHaveTextContent('Någon annan har redan avslutat anmälan.');
    expect(await screen.findByTestId('report-reopen')).toBeInTheDocument();
    // The note cannot be sent any more, so nothing warns for it when the page is left.
    expect(onWriting).toHaveBeenLastCalledWith(false);
  });
});

describe('the corrections that readers get (corrections FR3)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.localStorage.clear();
  });

  it('publishes a correction after a question, linked to its report (FR3.1–FR3.3, FR3.6)', async () => {
    const reports = [makeReport()];
    resource.publishCorrection.mockImplementation(
      done({ reports, corrections: [makeCorrection({ reportId: 'r-1' })] }),
    );
    await show({ reports });
    expect(screen.getByTestId('corrections-guideline')).toHaveTextContent(
      'Sakfel som påverkar förståelsen rättas synligt.',
    );
    await click('correction-publish');
    expect(screen.getByText('Skriv vad som ändrades.')).toBeInTheDocument();
    expect(screen.getByText('Skriv varför.')).toBeInTheDocument();
    expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Vad som ändrades'), 'Siffran är 12 procent.');
    await userEvent.type(screen.getByLabelText('Varför'), 'Vi läste fel.');
    await userEvent.selectOptions(screen.getByTestId('correction-report'), 'r-1');
    await click('correction-publish');
    expect(resource.publishCorrection).not.toHaveBeenCalled();
    expect(screen.queryByTestId('correction-unpublished-changes')).not.toBeInTheDocument();
    expect(screen.queryByTestId('correction-other-version')).not.toBeInTheDocument();
    await click('confirm-ok');

    expect(resource.publishCorrection).toHaveBeenCalledWith(
      'a-1',
      'Siffran är 12 procent.',
      'Vi läste fel.',
      'r-1',
    );
    expect(await message()).toHaveTextContent('Rättelsen är publicerad.');
    expect(screen.getByTestId('correction-what')).toHaveValue('');
    expect(screen.getByTestId('correction')).toHaveTextContent(
      'Efter anmälan: Siffran i andra stycket är fel.',
    );
  });

  it('warns of unpublished changes and of the other language version (FR3.3, FR3.4)', async () => {
    await show({}, { hasUnsaved: true, link: makeTranslationLink() });
    await userEvent.type(screen.getByTestId('correction-what'), 'A');
    await userEvent.type(screen.getByTestId('correction-why'), 'B');
    await click('correction-publish');
    expect(screen.getByTestId('correction-unpublished-changes')).toHaveTextContent(
      'Läsarna ser fortfarande den gamla texten.',
    );
    expect(screen.getByTestId('correction-other-version')).toHaveTextContent('Värmen');
  });

  it('cannot be written for an article that is not published (FR5.4)', async () => {
    await show({ corrections: [makeCorrection()] }, { article: makeEditorialArticle() });
    expect(screen.getByTestId('corrections-not-published')).toBeInTheDocument();
    expect(screen.queryByTestId('correction-publish')).not.toBeInTheDocument();
    // What is there can still be handled.
    expect(screen.getByTestId('correction-withdraw')).toBeEnabled();
  });

  it('takes a correction away from readers with a reason, and keeps it in the tool (FR3.5)', async () => {
    const withdrawn = { by: 'Erik', at: '2026-12-22T08:00:00Z', note: 'Den var själv fel.' };
    resource.withdrawCorrection.mockImplementation(
      done({ corrections: [makeCorrection({ withdrawn })] }),
    );
    await show({ corrections: [makeCorrection()] });
    await click('correction-withdraw');
    await click('confirm-ok');
    expect(screen.getByText('Skriv en motivering.')).toBeInTheDocument();
    await userEvent.type(screen.getByTestId('correction-note'), 'Den var själv fel.');
    await click('confirm-ok');
    expect(resource.withdrawCorrection).toHaveBeenCalledWith('k-1', 'Den var själv fel.');
    expect(await message()).toHaveTextContent('Rättelsen är borttagen från läsarna.');
    expect(screen.getByTestId('correction')).toHaveTextContent('Siffran är 12 procent.');
    expect(screen.getByTestId('correction-withdrawn')).toHaveTextContent('Den var själv fel.');
    expect(screen.queryByTestId('correction-withdraw')).not.toBeInTheDocument();
  });
});
