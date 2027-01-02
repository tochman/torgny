import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { ClapsSetting } from './model';

const resource = vi.hoisted(() => ({ getClapsSetting: vi.fn(), setClaps: vi.fn() }));
vi.mock('../resources/editorialResource', () => resource);
const { ClapsSection } = await import('./ClapsSection');

const ON: ClapsSetting = { on: true, otherVersion: false };
const OFF: ClapsSetting = {
  on: false,
  turnedOff: { by: 'Eva Exempel', at: '2027-01-02T08:14:00Z' },
  otherVersion: false,
};
async function show(setting: ClapsSetting) {
  resource.getClapsSetting.mockImplementation(() => answered(setting));
  renderAsEditor(<ClapsSection articleId="a-1" />);
  await userEvent.click(screen.getByTestId('section-claps-toggle'));
}
const summary = () => screen.getByTestId('section-claps-summary');
const help = () => screen.getByTestId('claps-help');
const button = () => screen.getByTestId('claps-switch');

describe('the setting for claps (US-0311 FR4.2)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.localStorage.clear();
  });

  it('is closed from the start, and its summary says how it is', async () => {
    resource.getClapsSetting.mockImplementation(() => answered(ON));
    renderAsEditor(<ClapsSection articleId="a-1" />);
    expect(await screen.findByText('Läsarna kan applådera')).toBe(summary());
    expect(screen.getByTestId('section-claps-toggle')).toHaveAttribute('aria-expanded', 'false');
    expect(resource.getClapsSetting).toHaveBeenCalledExactlyOnceWith('a-1');
  });

  it('turns claps off and on at once, says who and when, and keeps the keyboard’s place', async () => {
    await show(ON);
    expect(help()).toHaveTextContent(
      'Stäng av applåder om de kan se fel ut, till exempel för en nyhet om ett attentat eller ett dödsfall.Det gäller direkt. Applåderna som redan finns sparas.',
    );
    resource.setClaps.mockImplementation(() => answered(OFF));
    button().focus();
    await userEvent.keyboard('{Enter}');
    expect(resource.setClaps).toHaveBeenLastCalledWith('a-1', false);
    expect(summary()).toHaveTextContent('Avstängda');
    expect(help()).toHaveTextContent(
      'Läsarna ser varken ikonen eller antalet. Avstängt av Eva Exempel 2 januari 2027 kl. 09:14.',
    );
    expect(button()).toHaveTextContent('Slå på applåder');
    expect(button()).toHaveFocus();

    resource.setClaps.mockImplementation(() => answered(ON));
    await userEvent.keyboard('{Enter}');
    expect(resource.setClaps).toHaveBeenLastCalledWith('a-1', true);
    expect(button()).toHaveTextContent('Stäng av applåder');
  });

  it('says that it covers the other language version, only when there is one', async () => {
    await show({ ...ON, otherVersion: true });
    expect(help()).toHaveTextContent('Det gäller direkt, också för den andra språkversionen.');
    resource.setClaps.mockImplementation(() => answered({ ...OFF, otherVersion: true }));
    await userEvent.click(button());
    expect(help()).toHaveTextContent('Det gäller också den andra språkversionen.');
  });

  it('is as it was when the change fails, and says so', async () => {
    await show(ON);
    resource.setClaps.mockImplementation(() => failed('network'));
    await userEvent.click(button());
    expect(screen.getByRole('alert')).toHaveTextContent('Det gick inte att nå servern.');
    expect(summary()).toHaveTextContent('Läsarna kan applådera');
    resource.setClaps.mockImplementation(() => answered(OFF));
    await userEvent.click(button());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('sends one change at a time', async () => {
    await show(ON);
    let answer: (result: unknown) => void = () => undefined;
    resource.setClaps.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    await userEvent.dblClick(button());
    expect(resource.setClaps).toHaveBeenCalledOnce();
    await act(async () => answer({ ok: true, data: OFF }));
    expect(summary()).toHaveTextContent('Avstängda');
  });

  it('offers another try when it cannot be loaded', async () => {
    resource.getClapsSetting.mockImplementationOnce(() => failed('network'));
    renderAsEditor(<ClapsSection articleId="a-1" />);
    await userEvent.click(screen.getByTestId('section-claps-toggle'));
    expect(await screen.findByTestId('load-error')).toHaveTextContent(
      'Inställningen för applåder kunde inte hämtas.',
    );
    expect(screen.queryByTestId('claps-switch')).not.toBeInTheDocument();
    resource.getClapsSetting.mockImplementation(() => answered(ON));
    await userEvent.click(screen.getByTestId('load-retry'));
    expect(button()).toBeInTheDocument();
  });
});
