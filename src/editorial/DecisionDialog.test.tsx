import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEditorialArticle, makeRecord, makeSubmission } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { Decision } from './DecisionDialog';

const resource = vi.hoisted(() => ({ decideOnText: vi.fn() }));
vi.mock('../resources/accessResource', () => resource);
const { DecisionDialog } = await import('./DecisionDialog');

const onDone = vi.fn();
const onRefused = vi.fn();
const onClose = vi.fn();
function Dialog({
  kind,
  changed,
  oncePublic,
}: {
  kind: Decision;
  changed: boolean;
  oncePublic: boolean;
}) {
  const [comment, setComment] = useState('');
  return (
    <DecisionDialog
      kind={kind}
      article={makeEditorialArticle({ revision: 3 })}
      submission={makeSubmission({ changed, oncePublic })}
      comment={comment}
      onComment={setComment}
      {...{ onDone, onRefused, onClose }}
    />
  );
}
const show = (kind: Decision = 'return', changed = false, oncePublic = false) =>
  renderAsEditor(<Dialog {...{ kind, changed, oncePublic }} />);
const field = () => screen.getByLabelText('Kommentar till Nils Prov');
const write = (comment: string) => fireEvent.change(field(), { target: { value: comment } });
const send = () => userEvent.click(screen.getByTestId('decision-send'));

describe('returning and declining (US4.3, US4.4)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    resource.decideOnText.mockImplementation(() => answered({ outcome: 'done' }));
  });

  it('says that declining is final, and that the contributor reads the comment (NFR4.12, NFR6.5)', () => {
    show('decline');
    const dialog = screen.getByRole('dialog', { name: 'Avböj texten?' });
    expect(dialog).toHaveTextContent('Det går inte att ångra.');
    expect(dialog).toHaveTextContent('Texten tas bort efter 12 månader.');
    expect(field()).toHaveAccessibleDescription(/Nils Prov läser kommentaren/);
    expect(screen.queryByTestId('decision-changes')).not.toBeInTheDocument();
  });

  it('says that a text that has been published is kept (after BR5.4)', () => {
    show('decline', false, true);
    const dialog = screen.getByRole('dialog', { name: 'Avböj texten?' });
    expect(dialog).toHaveTextContent('Texten sparas, eftersom den har varit publicerad.');
    expect(dialog).not.toHaveTextContent('12 månader');
  });

  it('says that saved changes go along, only when there are any', () => {
    show('return', true);
    expect(screen.getByTestId('decision-changes')).toHaveTextContent(
      'Dina sparade ändringar följer med.',
    );
  });

  it('needs a comment of at most 2,000 characters (decisions BR2.2)', async () => {
    show();
    write('  \n ');
    await send();
    expect(field()).toHaveAccessibleDescription(/Skriv en kommentar\./);
    expect(field()).toHaveFocus();
    write('å'.repeat(2001));
    await send();
    expect(field()).toHaveAccessibleDescription(/högst 2 000 tecken/);
    expect(resource.decideOnText).not.toHaveBeenCalled();
    write(` ${'å'.repeat(2000)} `);
    await send();
    expect(resource.decideOnText).toHaveBeenCalledWith('return', 'a-1', 3, 'å'.repeat(2000));
    expect(onDone).toHaveBeenCalledOnce();
  });

  it('keeps the comment after a lost answer, and can send it again (decisions NFR7.38)', async () => {
    resource.decideOnText.mockImplementationOnce(() => failed('network'));
    show();
    write('Skriv om.');
    await send();
    expect(await screen.findByTestId('decision-failed')).toHaveTextContent(
      'Kommentaren finns kvar här.',
    );
    expect(field()).toHaveValue('Skriv om.');
    await send();
    expect(onDone).toHaveBeenCalledOnce();
    expect(resource.decideOnText.mock.calls[1]).toEqual(resource.decideOnText.mock.calls[0]);
  });

  it('hands over what happened when somebody was first', async () => {
    const answer = { outcome: 'state_changed', record: makeRecord({ kind: 'taken_back' }) };
    resource.decideOnText.mockImplementation(() => answered(answer));
    show();
    write('x');
    await send();
    expect(onRefused).toHaveBeenCalledWith(answer);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('is sent once, and is not closed while it is sent', async () => {
    resource.decideOnText.mockImplementation(() => new Promise(() => {}));
    show();
    write('x');
    await userEvent.dblClick(screen.getByTestId('decision-send'));
    expect(screen.getByTestId('decision-send')).toHaveTextContent('Skickar…');
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByTestId('decision-cancel'));
    expect(onClose).not.toHaveBeenCalled();
    expect(resource.decideOnText).toHaveBeenCalledOnce();
  });
});
