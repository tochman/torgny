import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CONTRIBUTORS_PATH } from '../app/navigation';
import { useT } from '../i18n/language';
import { listOwnTexts } from '../resources/contributorResource';
import { NEW_ARTICLE, type PlaceState, textPath } from './paths';
import { useTexts } from './texts';
import { ListPage, LoadError, Loading, Message } from './ui';
import { useLoaded } from './useLoaded';
import { ChangeLabel, CopyLink, TextState, TextTime } from './WritingParts';

/** A contributor's own texts, the last changed first (US2.1). */
export function MyTextsPage() {
  const t = useT();
  const { text, moment } = useTexts();
  const { data: texts, error, reload } = useLoaded(listOwnTexts);
  const takenDown = texts?.filter(({ takeDownUnseen }) => takeDownUnseen) ?? [];
  // Set by the page for writing after a deletion.
  const deleted = (useLocation().state as PlaceState | null)?.deleted;
  const deletedMessage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (deleted) deletedMessage.current?.focus();
  }, [deleted]);
  return (
    <ListPage title={text('write.title')}>
      {deleted && (
        <div ref={deletedMessage} tabIndex={-1} className="focus:outline-none">
          <Message kind="info" testId="text-deleted">
            {text('write.deleted')}
          </Message>
        </div>
      )}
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
          <Link
            to={CONTRIBUTORS_PATH}
            target="_blank"
            className="self-start text-base font-bold"
            data-testid="first-guide"
          >
            {text('write.guideFirst')}
          </Link>
        </div>
      )}
      {/* Until the text is opened (after BR3.6). */}
      {takenDown.length > 0 && (
        <section
          aria-labelledby="taken-down-title"
          className="flex flex-col gap-2 border-2 border-ink bg-paper p-4.5"
          data-testid="taken-down"
        >
          <h2 id="taken-down-title" className="m-0 text-2xl font-black">
            {text('write.draftsAgain')}
          </h2>
          {takenDown.map(({ id, headline, language, record }) => (
            <p key={id} className="m-0 text-base font-medium wrap-anywhere">
              &quot;
              <Link
                to={textPath(id)}
                lang={(headline && language) || undefined}
                className="font-bold"
                data-testid="taken-down-link"
              >
                {headline || text('write.noHeadline')}
              </Link>
              &quot;{' '}
              {record?.kind === 'time_cancelled'
                ? text('write.notPublicAt', { time: moment(record.publishAt ?? '') })
                : text('write.notPublicNow')}
            </p>
          ))}
        </section>
      )}
      {texts && texts.length > 0 && (
        <ul className="m-0 list-none border border-border bg-paper px-4 py-0">
          {texts.map((own) => {
            const { id, headline, language, state, articleAddress, change } = own;
            return (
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
                    {language ? t(`language.${language}`) : text('write.noLanguage')}
                    {' · '}
                    <TextTime of={own} />
                    {change &&
                      ` · ${text(`change.last.${change.state}`, { time: moment(change.at) })}`}
                  </span>
                  {articleAddress && (
                    <Link
                      to={articleAddress}
                      className="self-start text-base font-bold"
                      data-testid="open-on-site"
                    >
                      {text('write.openOnSite')}
                      {/* So that the links are not all the same in a list of links. */}
                      <span className="sr-only">: {headline}</span>
                    </Link>
                  )}
                  {articleAddress && <CopyLink address={articleAddress} headline={headline} />}
                </span>
                <span className="flex flex-wrap gap-2">
                  <TextState state={state} />
                  {change && <ChangeLabel state={change.state} />}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </ListPage>
  );
}
