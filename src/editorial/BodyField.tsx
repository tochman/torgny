import { type FormEvent, type KeyboardEvent, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { isLinkAddress } from '../domain/articleBody';
import { Dialog } from './Dialog';
import {
  type ImageDetails,
  type InlineFormat,
  type LineFormat,
  type LinkAtSelection,
  type Selection,
  type TextEdit,
  completeAddress,
  insertImage,
  insertLink,
  linkAtSelection,
  toggleInline,
  toggleLines,
} from './formatting';
import { CommonsSearch } from './CommonsSearch';
import { ImageUpload, type StoreImage } from './ImageUpload';
import type { NoHelp } from './model';
import { useTexts } from './texts';
import { Button, Field, Message, inputClass, textareaClass } from './ui';

/**
 * Changes the text as if the editor had typed it, so that the browser's undo works. The old
 * command is the only way to do that; a browser without it gets the same text without undo.
 */
function typeEdit(field: HTMLTextAreaElement, edit: TextEdit) {
  field.focus();
  field.setSelectionRange(edit.from, edit.to);
  const nothingToDo = edit.from === edit.to && edit.insert === '';
  const typed =
    nothingToDo ||
    (typeof document.execCommand === 'function' &&
      (edit.insert === ''
        ? document.execCommand('delete')
        : document.execCommand('insertText', false, edit.insert)));
  if (!typed) {
    field.setRangeText(edit.insert, edit.from, edit.to);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  }
  field.setSelectionRange(edit.selection.start, edit.selection.end);
}

interface LinkDialogProps {
  link: LinkAtSelection;
  onInsert: (label: string, address: string) => void;
  onClose: () => void;
}

function LinkDialog({ link, onInsert, onClose }: LinkDialogProps) {
  const { text } = useTexts();
  const [label, setLabel] = useState(link.label);
  const [address, setAddress] = useState(link.address);
  const [checked, setChecked] = useState(false);
  const complete = completeAddress(address);
  const labelErrors = checked && label.trim() === '' ? [text('link.labelMissing')] : [];
  const addressErrors = checked && !isLinkAddress(complete) ? [text('link.invalid')] : [];

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setChecked(true);
    if (label.trim() !== '' && isLinkAddress(complete)) onInsert(label, complete);
  };

  return (
    <Dialog title={text('link.title')} onClose={onClose} testId="link-dialog">
      <form onSubmit={submit} noValidate className="flex flex-col gap-4.5">
        <Field label={text('link.label')} errors={labelErrors}>
          {(control) => (
            <input
              {...control}
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              className={inputClass}
              data-testid="link-label"
            />
          )}
        </Field>
        <Field label={text('link.address')} hint={text('link.hint')} errors={addressErrors}>
          {(control) => (
            <input
              {...control}
              inputMode="url"
              autoCapitalize="none"
              spellCheck={false}
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              className={inputClass}
              data-testid="link-address"
            />
          )}
        </Field>
        <div className="flex flex-wrap gap-3">
          <Button onClick={onClose} testId="link-cancel">
            {text('tool.cancel')}
          </Button>
          <Button type="submit" look="primary" testId="link-insert">
            {text('link.insert')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function ImageDialog({
  onInsert,
  onClose,
  articleId,
  language,
  store,
}: {
  onInsert: (image: ImageDetails) => void;
  onClose: () => void;
  articleId?: string;
  language?: string;
  store?: StoreImage;
}) {
  const { text } = useTexts();
  const [image, setImage] = useState<ImageDetails>({ url: '', alt: '', caption: '', credit: '' });
  const [checked, setChecked] = useState(false);
  const [searchingCommons, setSearchingCommons] = useState(false);
  const [altNote, setAltNote] = useState<NoHelp | undefined>();
  const change = (part: Partial<ImageDetails>) => setImage((now) => ({ ...now, ...part }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setChecked(true);
    if (image.url && image.alt.trim()) onInsert(image);
  };

  return (
    <Dialog title={text('image.title')} onClose={onClose} testId="image-dialog">
      <form onSubmit={submit} noValidate className="flex flex-col gap-4.5">
        <ImageUpload
          label={text('image.file')}
          store={store}
          url={image.url}
          // An uploaded file has no page on Commons (commons FR3.4).
          onChange={(url) => change({ url, sourceUrl: undefined })}
          errors={checked && !image.url ? [text('image.missing')] : []}
          testId="image-file"
        />
        {!store && (
          <Button
            onClick={() => setSearchingCommons(true)}
            testId="image-commons"
            className="self-start"
          >
            {text('commons.open')}
          </Button>
        )}
        <Field
          label={text('image.alt')}
          hint={text('edit.altHint')}
          errors={checked && !image.alt.trim() ? [text('image.altMissing')] : []}
        >
          {(control) => (
            <input
              {...control}
              value={image.alt}
              onChange={(event) => change({ alt: event.target.value })}
              className={inputClass}
              data-testid="image-alt"
            />
          )}
        </Field>
        {altNote && (
          <Message kind="info" testId="image-alt-note">
            {`${text(`commons.noHelp.${altNote}`)} ${text('commons.ownAlt')}`}
          </Message>
        )}
        <Field label={text('image.caption')}>
          {(control) => (
            <input
              {...control}
              value={image.caption}
              onChange={(event) => change({ caption: event.target.value })}
              className={inputClass}
              data-testid="image-caption"
            />
          )}
        </Field>
        <Field label={text('image.credit')} hint={text('edit.creditHint')}>
          {(control) => (
            <input
              {...control}
              value={image.credit}
              onChange={(event) => change({ credit: event.target.value })}
              className={inputClass}
              data-testid="image-credit"
            />
          )}
        </Field>
        <div className="flex flex-wrap gap-3">
          <Button onClick={onClose} testId="image-cancel">
            {text('tool.cancel')}
          </Button>
          <Button type="submit" look="primary" testId="image-insert">
            {text('image.insert')}
          </Button>
        </div>
      </form>
      {searchingCommons && (
        <CommonsSearch
          articleId={articleId}
          language={language === 'sv' || language === 'en' ? language : ''}
          onClose={() => setSearchingCommons(false)}
          onPick={({ url, alt, credit, sourceUrl, noHelp }) => {
            setSearchingCommons(false);
            setAltNote(noHelp);
            change({ url, alt, credit, sourceUrl });
          }}
        />
      )}
    </Dialog>
  );
}

type Tool =
  | { name: InlineFormat; kind: 'inline' }
  | { name: LineFormat; kind: 'lines' }
  | { name: 'link' | 'image'; kind: 'dialog' };

const TOOLS: Tool[] = [
  { name: 'heading', kind: 'lines' },
  { name: 'quote', kind: 'lines' },
  { name: 'bold', kind: 'inline' },
  { name: 'italic', kind: 'inline' },
  { name: 'link', kind: 'dialog' },
  { name: 'bullets', kind: 'lines' },
  { name: 'numbers', kind: 'lines' },
  { name: 'image', kind: 'dialog' },
];

type OpenDialog =
  { name: 'link'; link: LinkAtSelection } | { name: 'image'; selection: Selection } | null;

export interface BodyFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** The article's language, for the browser's spelling check. */
  language?: string;
  errors: string[];
  /** The saved article, which search words for images are suggested from (commons FR4.1). */
  articleId?: string;
  /** For a contributor's own text: where its pictures go. No pictures from Commons then (pictures BR1.5). */
  store?: StoreImage;
}

/** The article's text with its formatting buttons (FR4.1). */
export function BodyField({ value, onChange, language, errors, articleId, store }: BodyFieldProps) {
  const { text } = useTexts();
  const ref = useRef<HTMLTextAreaElement>(null);
  const [dialog, setDialog] = useState<OpenDialog>(null);

  const change = (makeEdit: (value: string, selection: Selection) => TextEdit) => {
    const field = ref.current;
    if (!field) return;
    typeEdit(
      field,
      makeEdit(field.value, { start: field.selectionStart, end: field.selectionEnd }),
    );
  };

  const apply = (tool: Tool) => {
    if (tool.kind === 'inline') return change((v, at) => toggleInline(v, at, tool.name));
    if (tool.kind === 'lines') return change((v, at) => toggleLines(v, at, tool.name));
    const field = ref.current;
    if (!field) return;
    const selection = { start: field.selectionStart, end: field.selectionEnd };
    if (tool.name === 'image') return setDialog({ name: 'image', selection });
    const link = linkAtSelection(field.value, selection) ?? {
      ...selection,
      label: field.value.slice(selection.start, selection.end),
      address: '',
    };
    setDialog({ name: 'link', link });
  };

  /** Closes the dialog first: nothing can be typed in the page behind an open one. */
  const insert = (edit: (value: string) => TextEdit) => {
    flushSync(() => setDialog(null));
    if (ref.current) typeEdit(ref.current, edit(ref.current.value));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key !== 'b' && key !== 'i') return;
    event.preventDefault();
    apply({ kind: 'inline', name: key === 'b' ? 'bold' : 'italic' });
  };

  return (
    <div className="flex flex-col gap-2.5">
      <Field
        label={text('edit.body')}
        name="body"
        // A contributor is told the limit before it is reached (US-0214 FR4.3).
        hint={store ? `${text('edit.bodyHint')} ${text('edit.bodyLimit')}` : text('edit.bodyHint')}
        errors={errors}
      >
        {(control) => (
          <>
            <div role="group" aria-label={text('format.group')} className="flex flex-wrap gap-1.5">
              {TOOLS.map((tool) => (
                <Button
                  key={tool.name}
                  onClick={() => apply(tool)}
                  aria-controls={control.id}
                  testId={`format-${tool.name}`}
                  className="px-3"
                >
                  {text(`format.${tool.name}`)}
                </Button>
              ))}
            </div>
            <textarea
              {...control}
              ref={ref}
              lang={language}
              rows={20}
              value={value}
              onChange={(event) => onChange(event.target.value)}
              onKeyDown={onKeyDown}
              className={`${textareaClass} font-serif text-lg leading-relaxed`}
              data-testid="edit-body"
            />
          </>
        )}
      </Field>
      {dialog?.name === 'link' && (
        <LinkDialog
          link={dialog.link}
          onClose={() => setDialog(null)}
          onInsert={(label, address) => insert(() => insertLink(dialog.link, label, address))}
        />
      )}
      {dialog?.name === 'image' && (
        <ImageDialog
          articleId={articleId}
          language={language}
          store={store}
          onClose={() => setDialog(null)}
          onInsert={(image) => insert((v) => insertImage(v, dialog.selection, image))}
        />
      )}
    </div>
  );
}
