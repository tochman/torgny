import { type FormEvent, useId, useRef, useState } from 'react';
import {
  MAX_SEARCH_LENGTH,
  MIN_SEARCH_LENGTH,
  cleanSearchText,
  isSearchable,
} from '../domain/article';
import { useT } from '../i18n/language';

export interface SearchFormProps {
  /** The search text in the address; null when none has been searched for. */
  searched: string | null;
  onSearch: (text: string) => void;
}

/** The search field with its button, and a hint when the text is too short or too long (FR2.10). */
export function SearchForm({ searched, onSearch }: SearchFormProps) {
  const t = useT();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(searched ?? '');
  // The address is the source of truth: the back button puts the earlier text in the field.
  const [shownFor, setShownFor] = useState(searched);
  if (shownFor !== searched) {
    setShownFor(searched);
    setDraft(searched ?? '');
  }

  const text = cleanSearchText(searched ?? '');
  let hint = '';
  if (searched !== null && !isSearchable(text)) {
    hint =
      [...text].length < MIN_SEARCH_LENGTH
        ? t('search.tooShort', { min: MIN_SEARCH_LENGTH })
        : t('search.tooLong', { max: MAX_SEARCH_LENGTH });
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = cleanSearchText(draft);
    if (!isSearchable(next)) inputRef.current?.focus();
    onSearch(next);
  };

  return (
    <form
      role="search"
      onSubmit={submit}
      className="flex max-w-200 flex-col gap-1.5"
      data-testid="search-form"
    >
      <label htmlFor={id} className="text-sm font-extrabold tracking-wide uppercase">
        {t('search.label')}
      </label>
      <div className="flex gap-2.5">
        <input
          ref={inputRef}
          id={id}
          type="search"
          name="q"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          autoComplete="off"
          enterKeyHint="search"
          aria-describedby={`${id}-hint`}
          aria-invalid={hint !== ''}
          className="h-13 w-full min-w-0 grow border-2 border-ink bg-paper px-3 text-lg font-bold text-ink"
          data-testid="search-input"
        />
        <button
          type="submit"
          className="h-13 shrink-0 bg-ink px-4.5 text-base font-bold text-paper decoration-accent decoration-3 underline-offset-4 hover:underline"
          data-testid="search-submit"
        >
          {t('control.search')}
        </button>
      </div>
      {/* Always present, so that screen readers announce the hint when it appears. */}
      <p
        id={`${id}-hint`}
        role="status"
        className="m-0 text-base font-semibold text-status-note"
        data-testid="search-hint"
      >
        {hint}
      </p>
    </form>
  );
}
