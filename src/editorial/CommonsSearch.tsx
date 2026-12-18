// Finds an image on Wikimedia Commons, copies it into Torgny's storage and gives back its address,
// credit and Commons page (US-0614 FR1, FR2). Nothing in the article changes until the editor picks
// an image and saves (FR2.4).
import { type FormEvent, useEffect, useState } from 'react';
import type { Language } from '../domain/article';
import {
  pickCommonsImage,
  searchCommons,
  suggestCommonsWords,
  uploadImage,
} from '../resources/editorialResource';
import { Dialog } from './Dialog';
import { prepareImage } from './imageFile';
import type { CommonsFailure, CommonsResult, NoHelp } from './model';
import { useSession } from './sessionContext';
import { useTexts } from './texts';
import { Button, Field, Message, inputClass } from './ui';

/** A picked image, ready for the fields (FR2.2, FR2.3). */
export interface PickedImage {
  url: string;
  alt: string;
  credit: string;
  sourceUrl: string;
  /** Why the alt text is empty: the editor is told in one line (FR4.4). */
  noHelp?: NoHelp;
}

export interface CommonsSearchProps {
  /** The saved article that search words are suggested from (FR4.1). */
  articleId?: string;
  /** The alt text is written in it (FR4.2). */
  language: Language | '';
  onPick: (image: PickedImage) => void;
  onClose: () => void;
}

type Failure = CommonsFailure | 'network';

function pngBlob(base64: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let at = 0; at < binary.length; at += 1) bytes[at] = binary.charCodeAt(at);
  return new Blob([bytes], { type: 'image/png' });
}

/** The search dialog (FR1.1, NFR5). Focus goes back to where it was when it closes. */
export function CommonsSearch({ articleId, language, onPick, onClose }: CommonsSearchProps) {
  const { text } = useTexts();
  const { run } = useSession();
  const [words, setWords] = useState('');
  const [searched, setSearched] = useState('');
  const [results, setResults] = useState<CommonsResult[] | null>(null);
  const [next, setNext] = useState<number | null>(null);
  const [chosen, setChosen] = useState('');
  const [status, setStatus] = useState<'idle' | 'searching' | 'picking'>('idle');
  const [failure, setFailure] = useState<{ reason: Failure; retry: () => void } | null>(null);
  const [checked, setChecked] = useState(false);
  const [suggestions, setSuggestions] = useState<string[] | 'waiting' | NoHelp | null>(
    articleId ? 'waiting' : null,
  );

  useEffect(() => {
    if (!articleId) return;
    let current = true;
    void run(suggestCommonsWords(articleId)).then((answer) => {
      if (!current) return;
      if (!answer.ok) return setSuggestions('ai_failed');
      setSuggestions(answer.data.outcome === 'suggested' ? answer.data.words : answer.data.reason);
    });
    return () => {
      current = false;
    };
  }, [articleId, run]);

  const search = async (query: string, offset: number) => {
    setStatus('searching');
    setFailure(null);
    const answer = await run(searchCommons(query, offset));
    setStatus('idle');
    const fail = (reason: Failure) =>
      setFailure({ reason, retry: () => void search(query, offset) });
    if (!answer.ok) return fail('network');
    if (answer.data.outcome !== 'found') return fail(answer.data.outcome);
    const found = answer.data.results;
    setSearched(query);
    setResults((now) => (offset > 0 && now ? [...now, ...found] : found));
    setNext(answer.data.next);
    if (offset === 0) setChosen('');
  };

  const pick = async (title: string) => {
    setStatus('picking');
    setFailure(null);
    const fail = (reason: Failure) => {
      setStatus('idle');
      setFailure({ reason, retry: () => void pick(title) });
    };
    const answer = await run(pickCommonsImage(title, language || 'sv'));
    if (!answer.ok) return fail('network');
    const picked = answer.data;
    if (picked.outcome !== 'picked') return fail(picked.outcome);
    let url = picked.url;
    if (picked.png) {
      // Drawn again as WebP or JPEG, as an uploaded file (FR2.1).
      const prepared = await prepareImage(pngBlob(picked.png));
      const stored = prepared.ok ? await run(uploadImage(prepared.data)) : null;
      if (!stored?.ok) return fail('not_stored');
      url = stored.data;
    }
    if (!url) return fail('not_stored');
    setStatus('idle');
    onPick({
      url,
      alt: picked.alt ?? '',
      credit: picked.credit,
      sourceUrl: picked.sourceUrl,
      noHelp: picked.noHelp,
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (words.trim()) void search(words.trim(), 0);
  };

  const use = () => {
    setChecked(true);
    if (chosen) void pick(chosen);
  };

  const busy = status !== 'idle';

  return (
    <Dialog title={text('commons.open')} onClose={onClose} testId="commons-dialog">
      <form onSubmit={submit} noValidate className="flex flex-col gap-3">
        <Field label={text('commons.words')}>
          {(control) => (
            <input
              {...control}
              type="search"
              value={words}
              maxLength={200}
              onChange={(event) => setWords(event.target.value)}
              className={inputClass}
              data-testid="commons-words"
            />
          )}
        </Field>
        <Button
          type="submit"
          look="primary"
          disabled={busy}
          testId="commons-search"
          className="self-start"
        >
          {text('commons.search')}
        </Button>
      </form>

      {suggestions === 'waiting' && (
        <Message kind="info" testId="commons-suggesting">
          {text('commons.suggesting')}
        </Message>
      )}
      {Array.isArray(suggestions) && (
        <div role="group" aria-label={text('commons.suggested')} className="flex flex-wrap gap-1.5">
          {suggestions.map((suggestion) => (
            <Button
              key={suggestion}
              onClick={() => {
                setWords(suggestion);
                void search(suggestion, 0);
              }}
              disabled={busy}
              testId="commons-suggestion"
              className="px-3"
            >
              {suggestion}
            </Button>
          ))}
        </div>
      )}
      {typeof suggestions === 'string' && suggestions !== 'waiting' && (
        <Message kind="info" testId="commons-no-help">
          {`${text(`commons.noHelp.${suggestions}`)} ${text('commons.ownWords')}`}
        </Message>
      )}

      {status !== 'idle' && (
        <Message kind="info" testId="commons-status">
          {text(status === 'searching' ? 'commons.searching' : 'commons.picking')}
        </Message>
      )}
      {failure && (
        <div className="flex flex-col gap-2.5">
          <Message kind="error" testId="commons-failed">
            {text(`commons.failed.${failure.reason}`)}
          </Message>
          <Button onClick={failure.retry} testId="commons-retry" className="self-start">
            {text('commons.retry')}
          </Button>
        </div>
      )}

      {results && results.length === 0 && (
        <Message kind="info" testId="commons-none">
          {text('commons.none')}
        </Message>
      )}
      {results && results.length > 0 && (
        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0" data-testid="commons-results">
          <legend className="mb-1.5 p-0 text-base font-extrabold">
            {`${text('commons.results')}: ${searched}`}
          </legend>
          {results.map((result) => (
            <label
              key={result.title}
              className={`flex items-center gap-3 border-2 p-2 text-base font-medium ${chosen === result.title ? 'border-ink' : 'border-border-soft'} ${result.available ? 'cursor-pointer' : 'text-text-muted'}`}
            >
              <input
                type="radio"
                name="commons-result"
                value={result.title}
                checked={chosen === result.title}
                disabled={!result.available || busy}
                onChange={() => setChosen(result.title)}
                className="h-5 w-5 shrink-0 accent-ink"
                data-testid="commons-result"
              />
              <img
                src={result.thumbUrl}
                alt=""
                loading="lazy"
                className="h-16 w-24 shrink-0 bg-surface-muted object-cover"
              />
              <span className="flex min-w-0 flex-col">
                <span className="font-bold break-words">{result.title}</span>{' '}
                <span className="text-meta">
                  {result.available
                    ? `${result.author}, ${result.licence}`
                    : text('commons.unavailable')}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
      {checked && !chosen && (
        <Message kind="error" testId="commons-choose">
          {text('commons.chooseFirst')}
        </Message>
      )}

      <div className="flex flex-wrap gap-3">
        {next !== null && (
          <Button onClick={() => void search(searched, next)} disabled={busy} testId="commons-more">
            {text('commons.more')}
          </Button>
        )}
        <Button onClick={onClose} testId="commons-cancel">
          {text('tool.cancel')}
        </Button>
        <Button look="primary" onClick={use} disabled={busy} testId="commons-use">
          {text('commons.use')}
        </Button>
      </div>
    </Dialog>
  );
}
