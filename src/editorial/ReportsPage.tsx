import { Link, useSearchParams } from 'react-router-dom';
import { listCorrections } from '../resources/editorialResource';
import { CorrectionFacts, ReportFacts } from './CorrectionsSection';
import type { CorrectedArticle } from './correctionsModel';
import { articlePath } from './paths';
import { useTexts } from './texts';
import { Field, ListPage, LoadError, Loading, inputClass } from './ui';
import { useLoaded } from './useLoaded';

const LIST_CLASS = 'm-0 list-none border border-border bg-paper px-4 py-0 empty:hidden';
const ROW_CLASS = 'flex flex-col items-start gap-2 border-b-2 border-border py-4';

/** The way to the article, or that it is deleted, with its headline and address (corrections FR5.3). */
function ArticleName({ article: { id, headline, slug, deleted } }: { article: CorrectedArticle }) {
  const { text } = useTexts();
  if (!deleted) {
    return (
      <Link
        to={articlePath(id)}
        className="max-w-full text-2xl font-black break-words underline decoration-accent decoration-2 underline-offset-4"
        data-testid="reported-article-link"
      >
        {headline}
      </Link>
    );
  }
  return (
    <div
      className="flex max-w-full flex-col gap-1 break-words"
      data-testid="reported-article-deleted"
    >
      <strong className="text-2xl font-black">{headline}</strong>
      <span className="text-meta font-semibold text-text-muted">
        {text('reports.deleted', { address: `/articles/${slug}` })}
      </span>
    </div>
  );
}

/** The reports and corrections of every article, the newest first (corrections FR5.2, FR5.3). */
export function ReportsPage() {
  const { text } = useTexts();
  const { data, error, reload } = useLoaded(listCorrections);
  // In the address, so that the choice is still there when the editor comes back from an article.
  const [params, setParams] = useSearchParams();
  const onlyOpen = params.get('status') === 'open';

  // ponytail: everything is loaded and shown at once. Add pages when there are several hundred.
  const reports = data?.reports ?? [];
  const open = reports.filter((report) => report.open);
  const shown = onlyOpen ? open : reports;

  return (
    <ListPage
      title={text('reports.title')}
      count={
        data && (
          <p
            role="status"
            className="m-0 text-meta font-semibold text-text-meta"
            data-testid="reports-count"
          >
            {shown.length > 0
              ? text('reports.count', { shown: shown.length, open: open.length })
              : text(onlyOpen ? 'reports.noneOpen' : 'reports.none')}
          </p>
        )
      }
      intro={<p className="m-0 max-w-reading text-md font-medium">{text('reports.text')}</p>}
      filters={
        data && (
          <Field label={text('reports.show')}>
            {(control) => (
              <select
                {...control}
                value={onlyOpen ? 'open' : ''}
                onChange={(event) =>
                  setParams(event.target.value ? { status: event.target.value } : {}, {
                    replace: true,
                  })
                }
                className={inputClass}
                data-testid="reports-show"
              >
                <option value="">{text('reports.all')}</option>
                <option value="open">{text('reports.onlyOpen')}</option>
              </select>
            )}
          </Field>
        )
      }
    >
      {error && <LoadError title="reports.failed" error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && (
        <>
          <ul className={LIST_CLASS}>
            {shown.map((report) => (
              <li key={report.id} className={ROW_CLASS} data-testid="report-row">
                <ArticleName article={report.article} />
                <ReportFacts report={report} />
              </li>
            ))}
          </ul>
          <section aria-labelledby="all-corrections-title" className="flex flex-col gap-4">
            <h2 id="all-corrections-title" className="m-0 text-3xl font-black">
              {text('corrections.title')}
            </h2>
            {data.corrections.length === 0 && (
              <p className="m-0 text-base font-medium">{text('corrections.none')}</p>
            )}
            <ul className={LIST_CLASS}>
              {data.corrections.map((correction) => (
                <li key={correction.id} className={ROW_CLASS} data-testid="correction-row">
                  <ArticleName article={correction.article} />
                  <CorrectionFacts
                    correction={correction}
                    report={reports.find(({ id }) => id === correction.reportId)}
                  />
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </ListPage>
  );
}
