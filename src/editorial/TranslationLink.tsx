import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { TRANSLATION_MARKS, type TranslationMark } from '../domain/article';
import { removeTranslation, setTranslation } from '../resources/editorialResource';
import { ConfirmDialog } from './Dialog';
import type { TranslationLink as LinkedVersion, TranslationOverview } from './model';
import { articlePath } from './paths';
import { useSession } from './sessionContext';
import { type TextKey, useTexts } from './texts';
import { Button, Field, LoadError, Loading, Message, StateBadge, inputClass } from './ui';
import type { Loaded } from './useLoaded';

/** How the translation was made. The editor chooses it: nothing is chosen beforehand (translations FR2.1). */
function MarkField({
  value,
  onChoose,
}: {
  value: TranslationMark | '';
  onChoose: (mark: TranslationMark | '') => void;
}) {
  const { text } = useTexts();
  return (
    <Field label={text('translation.mark')} hint={text('translation.markHint')}>
      {(control) => (
        <select
          {...control}
          value={value}
          onChange={(event) =>
            onChoose(TRANSLATION_MARKS.find((mark) => mark === event.target.value) ?? '')
          }
          className={inputClass}
          data-testid="translation-mark"
        >
          <option value="">{text('translation.chooseMark')}</option>
          {TRANSLATION_MARKS.map((mark) => (
            <option key={mark} value={mark}>
              {text(`translation.mark.${mark}`)}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

/** The other article, how the translation was made, and what has changed since then. */
function LinkedArticle({ link }: { link: LinkedVersion }) {
  const { text, moment } = useTexts();
  const { other } = link;
  return (
    <>
      <div className="flex flex-col items-start gap-2 break-words" data-testid="translation-other">
        <p className="m-0 text-base font-semibold">
          {text(
            link.role === 'translation' ? 'translation.translationOf' : 'translation.originalOf',
          )}
        </p>
        <Link
          to={articlePath(other.id)}
          lang={other.language}
          className="max-w-full text-lg font-extrabold underline decoration-accent decoration-2 underline-offset-3"
          data-testid="translation-other-link"
        >
          {other.headline}
        </Link>
        <StateBadge
          state={other.archived ? 'archived' : other.state}
          testId="translation-other-state"
        />
      </div>
      <p className="m-0 text-meta font-semibold" data-testid="translation-marked">
        {text('translation.marked', {
          mark: text(`translation.mark.${link.mark}`),
          time: moment(link.markedAt),
          name: link.markedBy ?? text('edit.unknownPerson'),
        })}
      </p>
      {(link.translationChanged || link.originalChanged) && (
        <div
          className="flex flex-col gap-1.5 border-2 border-status-note p-3 text-base font-semibold"
          data-testid="translation-changed"
        >
          {link.translationChanged && (
            <p className="m-0">{text('translation.translationChanged')}</p>
          )}
          {link.originalChanged && <p className="m-0">{text('translation.originalChanged')}</p>}
          <p className="m-0">{text('translation.checkMark')}</p>
        </div>
      )}
    </>
  );
}

export interface TranslationLinkProps {
  articleId: string;
  /** Loaded by the page, which locks the language with it. */
  loaded: Loaded<TranslationOverview | null>;
  /** The article is archived: the link is shown, and cannot be changed (translations FR1.4). */
  locked: boolean;
}

/**
 * Which article this one is a translation of, or the original of (translations FR1, FR2). Every
 * change applies at once, beside the article: what is written and its publication are not touched.
 */
export function TranslationLink({
  articleId,
  loaded: { data, error, reload, replace },
  locked,
}: TranslationLinkProps) {
  const { text } = useTexts();
  const { run } = useSession();
  const [original, setOriginal] = useState('');
  /** Null until the editor has chosen: a linked translation then shows the mark that it has. */
  const [chosen, setChosen] = useState<TranslationMark | '' | null>(null);
  const [asking, setAsking] = useState(false);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; key: TextKey } | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  const link = data?.link;
  const originals = data?.originals ?? [];
  // Somebody else may have linked or archived it since it was chosen.
  const originalId = originals.some(({ id }) => id === original) ? original : '';
  const mark = chosen ?? link?.mark ?? '';

  const send = async (change: ReturnType<typeof setTranslation>, done: TextKey) => {
    setMessage(null);
    setWorking(true);
    const result = await run(change);
    setWorking(false);
    const answer = result.ok ? result.data : null;
    if (answer?.outcome === 'done') {
      replace(answer.overview);
      setOriginal('');
      setChosen(null);
      setMessage({ kind: 'info', key: done });
    } else {
      const key = answer ? (`translation.${answer.outcome}` as const) : 'translation.uncertain';
      setMessage({ kind: 'error', key });
      // It is not as it was shown, or the answer was lost but not the change. Show how it is.
      reload();
    }
    // The button that was used may be gone: keep the keyboard's place here.
    titleRef.current?.focus();
  };

  return (
    <section
      aria-labelledby="translation-title"
      className="flex flex-col gap-4"
      data-testid="translation-link"
    >
      {/* Inside the "Language versions" section. */}
      <h3 id="translation-title" ref={titleRef} tabIndex={-1} className="m-0 text-lg font-black">
        {text('translation.title')}
      </h3>
      {message && (
        <Message kind={message.kind} testId="translation-message">
          {text(message.key)}
        </Message>
      )}
      {error && <LoadError title="translation.loadFailed" error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {link && <LinkedArticle link={link} />}
      {data && !link && locked && (
        <p className="m-0 text-base font-semibold" data-testid="translation-none">
          {text('translation.none')}
        </p>
      )}
      {data && !link && !locked && (
        <>
          <p className="m-0 text-meta font-medium">{text('translation.text')}</p>
          {originals.length === 0 ? (
            <p className="m-0 text-base font-semibold" data-testid="translation-none">
              {text('translation.noOriginals')}
            </p>
          ) : (
            <>
              <Field label={text('translation.original')}>
                {(control) => (
                  <select
                    {...control}
                    value={originalId}
                    onChange={(event) => setOriginal(event.target.value)}
                    className={inputClass}
                    data-testid="translation-original"
                  >
                    <option value="">{text('translation.chooseOriginal')}</option>
                    {originals.map(({ id, headline, state }) => (
                      <option key={id} value={id}>
                        {`${headline} (${text(`state.${state}`)})`}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <MarkField value={mark} onChoose={setChosen} />
              <Button
                disabled={working || !originalId || !mark}
                onClick={() =>
                  mark &&
                  void send(setTranslation(articleId, originalId, mark), 'translation.doneLinked')
                }
                testId="translation-connect"
                className="self-start"
              >
                {text('translation.connect')}
              </Button>
            </>
          )}
        </>
      )}
      {link && !locked && (
        <>
          {link.role === 'translation' && (
            <>
              <MarkField value={mark} onChoose={setChosen} />
              <Button
                disabled={working || !mark}
                onClick={() =>
                  mark &&
                  void send(
                    setTranslation(articleId, link.other.id, mark),
                    'translation.doneMarked',
                  )
                }
                testId="translation-set-mark"
                className="self-start"
              >
                {text('translation.setMark')}
              </Button>
            </>
          )}
          <Button
            disabled={working}
            onClick={() => setAsking(true)}
            testId="translation-remove"
            className="self-start"
          >
            {text('translation.remove')}
          </Button>
        </>
      )}
      {asking && (
        <ConfirmDialog
          title={text('translation.removeTitle')}
          text={text('translation.removeText')}
          confirmLabel={text('translation.remove')}
          onCancel={() => setAsking(false)}
          onConfirm={() => {
            setAsking(false);
            void send(removeTranslation(articleId), 'translation.doneRemoved');
          }}
        />
      )}
    </section>
  );
}
