import { Link } from 'react-router-dom';
import { useT } from '../i18n/language';
import type { Waiting } from './contributorModel';
import { submissionPath } from './paths';
import { useTexts } from './texts';
import { ListPage, LoadError, Loading } from './ui';
import type { Loaded } from './useLoaded';

/** The submitted texts that wait for a decision, the oldest first (US4.1). The menu shows their number. */
export function InboxPage({ waiting }: { waiting: Loaded<Waiting> }) {
  const t = useT();
  const { text, moment } = useTexts();
  const { data, error, reload } = waiting;
  return (
    <ListPage
      title={text('inbox.title')}
      count={
        data &&
        data.count > 0 && (
          <p className="m-0 text-base font-medium" data-testid="inbox-count">
            {text(data.count === 1 ? 'inbox.countOne' : 'inbox.countMany', { count: data.count })}
          </p>
        )
      }
    >
      {error && <LoadError title="inbox.failed" error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data?.texts.length === 0 && (
        <p className="m-0 text-md font-medium" data-testid="inbox-empty">
          {text('inbox.empty')}
        </p>
      )}
      {data && data.texts.length > 0 && (
        <ul className="m-0 list-none border border-border bg-paper px-4 py-0">
          {data.texts.map(({ id, contributorName, headline, language, submittedAt }) => (
            <li
              key={id}
              className="flex flex-col gap-1 border-b border-border-soft py-4 last:border-b-0"
              data-testid="inbox-row"
            >
              <Link
                to={submissionPath(id)}
                lang={language}
                className="self-start text-xl font-black wrap-anywhere"
                data-testid="inbox-row-link"
              >
                {headline}
              </Link>
              <span className="text-meta font-medium break-words text-text-muted">
                {[
                  contributorName,
                  t(`language.${language}`),
                  text('write.submittedAt', { time: moment(submittedAt) }),
                ].join(' · ')}
              </span>
            </li>
          ))}
        </ul>
      )}
    </ListPage>
  );
}
