import { Link } from 'react-router-dom';
import { useT } from '../i18n/language';
import { listOwnTexts } from '../resources/contributorResource';
import { NEW_ARTICLE, textPath } from './paths';
import { useTexts } from './texts';
import { ListPage, LoadError, Loading } from './ui';
import { useLoaded } from './useLoaded';
import { TextState } from './WritingParts';

/** A contributor's own texts, the last changed first (US2.1). */
export function MyTextsPage() {
  const t = useT();
  const { text, moment } = useTexts();
  const { data: texts, error, reload } = useLoaded(listOwnTexts);
  return (
    <ListPage title={text('write.title')}>
      {error && <LoadError title="write.failed" error={error} onRetry={reload} />}
      {!texts && !error && <Loading />}
      {texts?.length === 0 && (
        <div className="flex flex-col gap-3" data-testid="texts-empty">
          <p className="m-0 text-md font-medium">{text('write.empty')}</p>
          <Link
            to={textPath(NEW_ARTICLE)}
            className="self-start text-base font-bold"
            data-testid="first-text"
          >
            {text('write.first')}
          </Link>
        </div>
      )}
      {texts && texts.length > 0 && (
        <ul className="m-0 list-none border border-border bg-paper px-4 py-0">
          {texts.map(({ id, headline, language, state, savedAt }) => (
            <li
              key={id}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-border-soft py-4 last:border-b-0"
              data-testid="text-row"
            >
              <span className="flex min-w-0 flex-col gap-1">
                <Link
                  to={textPath(id)}
                  lang={(headline && language) || undefined}
                  className="text-xl font-black wrap-anywhere"
                  data-testid="text-row-link"
                >
                  {headline || text('write.noHeadline')}
                </Link>
                <span className="text-meta font-medium text-text-muted">
                  {[
                    language && t(`language.${language}`),
                    text(state === 'draft' ? 'write.savedAt' : 'write.submittedAt', {
                      time: moment(savedAt),
                    }),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              <TextState state={state} />
            </li>
          ))}
        </ul>
      )}
    </ListPage>
  );
}
