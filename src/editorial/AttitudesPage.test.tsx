// The attitudes in these tests are INVENTED, see TEST_ATTITUDES. Torgny's own must never be written here.
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TEST_ATTITUDES } from '../../supabase/functions/_shared/draftTestData';
import { LANGUAGE_STORAGE_KEY } from '../i18n/language';
import { makeAttitudesOverview, makeAttitudesVersion } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { AttitudesOutcome, AttitudesOverview } from './attitudesModel';

const { getAttitudes, saveAttitudes } = vi.hoisted(() => ({
  getAttitudes: vi.fn(),
  saveAttitudes: vi.fn(),
}));
vi.mock('../resources/editorialResource', () => ({ getAttitudes, saveAttitudes }));
const { AttitudesPage } = await import('./AttitudesPage');

const stand = (overrides: Partial<AttitudesOverview> = {}) =>
  getAttitudes.mockImplementation(() => answered(makeAttitudesOverview(overrides)));
const answers = (outcome: AttitudesOutcome) =>
  saveAttitudes.mockImplementation(() => answered(outcome));
const second = makeAttitudesVersion({
  version: 2,
  attitudes: { ...TEST_ATTITUDES, C: 'very_positive' },
  savedAt: '2026-12-17T09:30:00Z',
  savedBy: 'Bertil',
});
const centre = () => screen.findByLabelText('Centerpartiet');
const choose = async (party: string, words: string) =>
  userEvent.selectOptions(await screen.findByLabelText(party), words);
const save = () => userEvent.click(screen.getByRole('button', { name: 'Spara' }));
const state = () => screen.getByTestId('attitudes-state');

describe('the attitudes to the parties (US-0713)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    stand();
  });

  it('shows each party with its attitude, and who changed them last and when (FR1.1, FR1.2, FR2.3)', async () => {
    renderAsEditor(<AttitudesPage />);
    expect(await centre()).toHaveValue('neutral');
    const fields = screen.getAllByRole('combobox');
    expect(fields).toHaveLength(8);
    expect(screen.getByLabelText('Miljöpartiet')).toHaveDisplayValue('mycket negativ');
    expect(
      within(fields[0] as HTMLElement)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual([
      'mycket negativ',
      'negativ',
      'neutral med dragning åt det negativa',
      'neutral',
      'neutral med dragning åt det positiva',
      'positiv',
      'mycket positiv',
    ]);
    expect(screen.getByTestId('attitudes-last')).toHaveTextContent(
      'Version 1, sparad 16 december 2026 kl. 09:00 av Anna',
    );
    expect(screen.getByTestId('attitudes-internal')).toHaveTextContent('Bara redaktionen');
    expect(state()).toHaveTextContent('Sparad');
  });

  it('saves a change as a new version, and shows it without starting over (FR2.6)', async () => {
    renderAsEditor(<AttitudesPage />);
    const field = await centre();
    await choose('Centerpartiet', 'mycket positiv');
    expect(state()).toHaveTextContent('Ej sparade ändringar');
    answers({
      outcome: 'saved',
      overview: makeAttitudesOverview({ versions: [second, makeAttitudesVersion()] }),
    });
    await save();
    expect(saveAttitudes).toHaveBeenCalledExactlyOnceWith(1, {
      ...TEST_ATTITUDES,
      C: 'very_positive',
    });
    expect(state()).toHaveTextContent('Sparad');
    expect(screen.getByTestId('attitudes-last')).toHaveTextContent('Version 2');
    // The same field and the same button: the keyboard is where it was.
    expect(await centre()).toBe(field);
    expect(screen.getByTestId('attitudes-save')).toHaveFocus();
    expect(getAttitudes).toHaveBeenCalledOnce();
    // Nothing is different now, so nothing is sent (FR2.7).
    await save();
    expect(saveAttitudes).toHaveBeenCalledOnce();
  });

  it('keeps what is chosen while a save is under way, and saves only once at a time (FR2.7)', async () => {
    let finish: (result: unknown) => void = () => undefined;
    saveAttitudes.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderAsEditor(<AttitudesPage />);
    await choose('Centerpartiet', 'mycket positiv');
    await save();
    await userEvent.click(screen.getByTestId('attitudes-save'));
    expect(saveAttitudes).toHaveBeenCalledOnce();
    await choose('Liberalerna', 'neutral');
    await act(async () =>
      finish({
        ok: true,
        data: { outcome: 'saved', overview: makeAttitudesOverview({ versions: [second] }) },
      }),
    );
    expect(screen.getByLabelText('Liberalerna')).toHaveValue('neutral');
    expect(await centre()).toHaveValue('very_positive');
    expect(state()).toHaveTextContent('Ej sparade ändringar');
    await save();
    expect(saveAttitudes).toHaveBeenLastCalledWith(2, { ...second.attitudes, L: 'neutral' });
  });

  it('starts empty before anything is saved, and points out each party without an attitude (FR2.4, FR3.3)', async () => {
    stand({ versions: [] });
    answers({
      outcome: 'problems',
      problems: [
        { field: 'attitude_S', reason: 'missing_attitude', detail: 'S' },
        { field: 'attitude_KD', reason: 'missing_attitude', detail: 'KD' },
      ],
    });
    renderAsEditor(<AttitudesPage />);
    expect(await centre()).toHaveDisplayValue('Välj');
    expect(screen.getByTestId('attitudes-none')).toHaveTextContent(
      'Ingen hållning är sparad än. Inga utkast kan skrivas innan det är gjort.',
    );
    expect(state()).toHaveTextContent('Inte sparad än');
    await save();
    expect(saveAttitudes).toHaveBeenCalledWith(
      null,
      expect.objectContaining({ S: '', C: '', L: '' }),
    );
    const list = within(await screen.findByTestId('problem-list'));
    await userEvent.click(
      list.getByRole('button', { name: 'Välj en hållning till Kristdemokraterna.' }),
    );
    expect(screen.getByLabelText('Kristdemokraterna')).toHaveFocus();
    expect(screen.getByLabelText('Kristdemokraterna')).toBeInvalid();
    await choose('Kristdemokraterna', 'neutral');
    expect(screen.getByLabelText('Kristdemokraterna')).not.toBeInvalid();
    expect(list.queryByText(/Kristdemokraterna/)).not.toBeInTheDocument();
  });

  it('shows them as text to an editor who may not change them, and who can (FR1.3, FR2.1)', async () => {
    stand({ mayChange: false, changers: ['Anna', 'Bertil'] });
    renderAsEditor(<AttitudesPage />);
    const party = await screen.findByTestId('attitudes-read-M');
    expect(party).toHaveTextContent('Moderaternaneutral med dragning åt det positiva');
    expect(screen.getByTestId('attitudes-changers')).toHaveTextContent('Det kan Anna och Bertil.');
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.queryByTestId('attitudes-save')).not.toBeInTheDocument();
  });

  it('says when nobody may change them, and that nothing is saved (FR1.3)', async () => {
    stand({ mayChange: false, changers: [], versions: [] });
    renderAsEditor(<AttitudesPage />);
    expect(await screen.findByTestId('attitudes-changers')).toHaveTextContent(
      'Ingen har rätt att ändra den än.',
    );
    expect(screen.getByTestId('attitudes-none')).toBeInTheDocument();
    expect(screen.queryByTestId('attitudes-read')).not.toBeInTheDocument();
  });

  it('shows the earlier versions, the newest first, with their attitudes (FR1.4)', async () => {
    const third = makeAttitudesVersion({ version: 3 });
    stand({ versions: [third, second, makeAttitudesVersion()] });
    renderAsEditor(<AttitudesPage />);
    const versions = await screen.findAllByTestId('attitudes-version');
    expect(versions.map((version) => version.querySelector('summary')?.textContent)).toEqual([
      'Version 2, sparad 17 december 2026 kl. 10:30 av Bertil',
      'Version 1, sparad 16 december 2026 kl. 09:00 av Anna',
    ]);
    expect(screen.getByTestId('attitudes-of-2-C')).toHaveTextContent('mycket positiv');
    expect(screen.getByTestId('attitudes-of-1-C')).toHaveTextContent('neutral');
  });

  describe('when somebody else has saved (FR2.8)', () => {
    const conflict = {
      outcome: 'conflict' as const,
      changedAt: second.savedAt,
      changedBy: second.savedBy,
    };
    const meet = async () => {
      answers(conflict);
      renderAsEditor(<AttitudesPage />);
      await choose('Liberalerna', 'neutral');
      await save();
      return screen.findByTestId('attitudes-conflict');
    };

    it('says who and when, and keeps what was chosen', async () => {
      expect(await meet()).toHaveTextContent(
        'Bertil sparade en ny version 17 december 2026 kl. 10:30.',
      );
      expect(screen.getByLabelText('Liberalerna')).toHaveValue('neutral');
      expect(state()).toHaveTextContent('Ej sparade ändringar');
    });

    it('loads the newer version after a question, and keeps the keyboard on the page', async () => {
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
      await meet();
      stand({ versions: [second, makeAttitudesVersion()] });
      await userEvent.click(screen.getByTestId('attitudes-load'));
      expect(getAttitudes).toHaveBeenCalledOnce();
      confirm.mockReturnValue(true);
      await userEvent.click(screen.getByTestId('attitudes-load'));
      await waitFor(() =>
        expect(screen.queryByTestId('attitudes-conflict')).not.toBeInTheDocument(),
      );
      expect(screen.getByLabelText('Liberalerna')).toHaveValue('very_positive');
      expect(await centre()).toHaveValue('very_positive');
      expect(screen.getByTestId('attitudes-now')).toHaveFocus();
      answers({ outcome: 'saved', overview: makeAttitudesOverview() });
      await choose('Liberalerna', 'neutral');
      await save();
      expect(saveAttitudes).toHaveBeenLastCalledWith(2, expect.anything());
      confirm.mockRestore();
    });

    it('keeps what was chosen when the newer version cannot be loaded', async () => {
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
      await meet();
      getAttitudes.mockImplementation(() => failed('network'));
      await userEvent.click(screen.getByTestId('attitudes-load'));
      expect(await screen.findByTestId('attitudes-failure')).toHaveTextContent('kunde inte hämtas');
      expect(screen.getByTestId('attitudes-conflict')).toBeInTheDocument();
      expect(screen.getByLabelText('Liberalerna')).toHaveValue('neutral');
      confirm.mockRestore();
    });
  });

  it('keeps what was chosen when it is uncertain whether it was saved', async () => {
    saveAttitudes.mockImplementation(() => failed('network'));
    renderAsEditor(<AttitudesPage />);
    await choose('Centerpartiet', 'positiv');
    await save();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Det är osäkert om ändringen sparades. Dina val finns kvar.',
    );
    expect(await centre()).toHaveValue('positive');
  });

  it('shows them as text when the right has been taken away since the page was opened (FR2.1)', async () => {
    answers({ outcome: 'not_allowed' });
    renderAsEditor(<AttitudesPage />);
    await choose('Centerpartiet', 'positiv');
    stand({ mayChange: false, changers: ['Bertil'] });
    await save();
    expect(await screen.findByTestId('attitudes-read-C')).toHaveTextContent('neutral');
    expect(screen.getByRole('alert')).toHaveTextContent('Inget sparades.');
    expect(screen.getByTestId('attitudes-now')).toHaveFocus();
  });

  it('is in English when the tool is (NFR3)', async () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    renderAsEditor(<AttitudesPage />);
    expect(
      await screen.findByLabelText('Christian Democrats (Kristdemokraterna)'),
    ).toHaveDisplayValue('negative');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Attitude to the parties' }),
    ).toBeInTheDocument();
    window.localStorage.removeItem(LANGUAGE_STORAGE_KEY);
  });

  it('says when they could not be loaded, and tries again', async () => {
    getAttitudes.mockImplementationOnce(() => failed('network'));
    renderAsEditor(<AttitudesPage />);
    await userEvent.click(await screen.findByTestId('load-retry'));
    expect(await centre()).toHaveValue('neutral');
  });
});
