import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { answered, failed, renderAsContributor, renderAsEditor } from '../test/editorialRender';

const uploadImage = vi.hoisted(() => vi.fn());
const prepareImage = vi.hoisted(() => vi.fn());
vi.mock('../resources/editorialResource', () => ({ uploadImage }));
vi.mock('./imageFile', () => ({
  prepareImage,
  IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
}));
const { BodyField } = await import('./BodyField');

function Harness({ text }: { text: string }) {
  const [value, setValue] = useState(text);
  return <BodyField value={value} onChange={setValue} errors={[]} />;
}

function write(text: string, start: number, end = start) {
  renderAsEditor(<Harness text={text} />);
  const field = screen.getByLabelText<HTMLTextAreaElement>('Text');
  field.focus();
  field.setSelectionRange(start, end);
  return field;
}
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));

describe('the text field (FR4.1)', () => {
  beforeEach(() => vi.resetAllMocks());

  it('has the limits of contributors only on their own page (US-0214 FR4.3)', async () => {
    const field = write('', 0);
    expect(field).not.toHaveAccessibleDescription(expect.stringContaining('Högst'));
    await press('Bild');
    expect(screen.getByTestId('image-file')).toHaveAccessibleDescription(
      'JPEG, PNG eller WebP, högst 10 MB.',
    );
  });

  it.each([
    ['Mellanrubrik', '## ord'],
    ['Citat', '> ord'],
    ['Fet', '**ord**'],
    ['Kursiv', '*ord*'],
    ['Punktlista', '- ord'],
    ['Numrerad lista', '1. ord'],
  ])('%s marks the selected text, and the field has focus again', async (button, expected) => {
    const field = write('ord', 0, 3);
    await press(button);
    expect(field).toHaveValue(expected);
    expect(field).toHaveFocus();
  });

  it.each([
    ['b', '**ord**'],
    ['i', '*ord*'],
  ])('Ctrl+%s does the same as the button', async (key, expected) => {
    const field = write('ord', 0, 3);
    await userEvent.keyboard(`{Control>}${key}{/Control}`);
    expect(field).toHaveValue(expected);
  });

  it('uses the command that the browser can undo, when there is one', async () => {
    const command = vi.fn(() => true);
    Object.defineProperty(document, 'execCommand', { value: command, configurable: true });
    write('ord', 0, 3);
    await press('Fet');
    expect(command).toHaveBeenCalledWith('insertText', false, '**ord**');
    Reflect.deleteProperty(document, 'execCommand');
  });

  it('inserts a link with the selected text, and refuses an unsafe address (FR4.3)', async () => {
    const field = write('Läs mer här', 4, 7);
    await press('Länk');
    const dialog = within(screen.getByRole('dialog', { name: 'Länk' }));
    expect(dialog.getByLabelText('Text')).toHaveValue('mer');
    await userEvent.type(dialog.getByLabelText('Adress'), 'javascript:alert(1)');
    await userEvent.click(dialog.getByTestId('link-insert'));
    expect(dialog.getByLabelText('Adress')).toHaveAccessibleDescription(/Skriv en webbadress/);
    await userEvent.clear(dialog.getByLabelText('Adress'));
    await userEvent.type(dialog.getByLabelText('Adress'), 'example.org{Enter}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(field).toHaveValue('Läs [mer](https://example.org) här');
    expect(field).toHaveFocus();
  });

  it('closes a dialog with Escape and gives the focus back', async () => {
    write('ord', 0);
    await press('Länk');
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Länk' })).toHaveFocus();
  });

  it('keeps the keyboard inside an open dialog (NFR3)', async () => {
    write('ord', 0);
    await press('Länk');
    const last = screen.getByTestId('link-insert');
    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(screen.getByTestId('link-label')).toHaveFocus();
    fireEvent.keyDown(screen.getByTestId('link-label'), { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();
  });

  describe('an image in the text (FR5)', () => {
    const file = new File(['x'], 'bild.png', { type: 'image/png' });
    const choose = () => userEvent.upload(screen.getByLabelText('Bildfil'), file);

    it('is prepared, uploaded and inserted with alt text, caption and credit', async () => {
      const prepared = new Blob(['y'], { type: 'image/webp' });
      prepareImage.mockImplementation(() => answered(prepared));
      uploadImage.mockImplementation(() => answered('https://example.org/x.webp'));
      const field = write('Ett.', 4);
      await press('Bild');
      await choose();
      expect(await screen.findByText('Bilden är uppladdad.')).toBeInTheDocument();
      expect(uploadImage).toHaveBeenCalledWith(prepared);

      // Alt text is needed.
      await userEvent.click(screen.getByTestId('image-insert'));
      expect(screen.getByLabelText('Alternativtext')).toHaveAccessibleDescription(
        /Skriv en alternativtext/,
      );
      await userEvent.type(screen.getByLabelText('Alternativtext'), 'En bild');
      await userEvent.type(screen.getByLabelText('Bildtext'), 'Text');
      await userEvent.type(screen.getByLabelText('Fotobyline'), 'Foto: X');
      await userEvent.click(screen.getByTestId('image-insert'));
      expect(field).toHaveValue('Ett.\n\n![En bild](https://example.org/x.webp) Text | Foto: X');
    });

    it.each([
      ['type', 'Filen är inte en JPEG-, PNG- eller WebP-bild.'],
      ['size', 'Filen är större än 10 MB.'],
      ['unreadable', 'Bilden kunde inte läsas.'],
    ])('is refused with a reason: %s (FR5.1)', async (error, message) => {
      prepareImage.mockImplementation(() => failed(error));
      write('', 0);
      await press('Bild');
      await choose();
      await waitFor(() =>
        expect(screen.getByLabelText('Bildfil')).toHaveAccessibleDescription(
          expect.stringContaining(message),
        ),
      );
      expect(uploadImage).not.toHaveBeenCalled();
    });

    it('goes where a contributor’s pictures are kept, and never comes from Commons (US2.3)', async () => {
      const store = vi.fn((_: Blob) => answered('/bilder/t-1/a.webp'));
      const prepared = new Blob(['y'], { type: 'image/webp' });
      prepareImage.mockImplementation(() => answered(prepared));
      const onChange = vi.fn();
      renderAsContributor(<BodyField value="" onChange={onChange} errors={[]} store={store} />);
      expect(screen.queryByRole('button', { name: /Commons/ })).not.toBeInTheDocument();
      await press('Bild');
      await choose();
      await userEvent.type(screen.getByLabelText('Alternativtext'), 'En bild');
      await userEvent.click(screen.getByTestId('image-insert'));
      expect(store).toHaveBeenCalledExactlyOnceWith(prepared);
      expect(uploadImage).not.toHaveBeenCalled();
      expect(onChange).toHaveBeenLastCalledWith('![En bild](/bilder/t-1/a.webp)');
    });

    it('can be tried again when the upload fails, and removed', async () => {
      prepareImage.mockImplementation(() => answered(new Blob(['y'])));
      uploadImage.mockImplementationOnce(() => failed('network'));
      uploadImage.mockImplementation(() => answered('/x.webp'));
      write('', 0);
      await press('Bild');
      await choose();
      expect(
        await screen.findByText('Bilden kunde inte laddas upp. Försök igen.'),
      ).toBeInTheDocument();
      await choose();
      await userEvent.click(await screen.findByTestId('image-file-remove'));
      expect(screen.queryByTestId('image-file-shown')).not.toBeInTheDocument();
    });
  });
});
