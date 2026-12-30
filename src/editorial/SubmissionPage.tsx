import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ok } from '../domain/article';
import { useT } from '../i18n/language';
import { getSubmission } from '../resources/accessResource';
import { INBOX_PATH } from './paths';
import { useTexts } from './texts';
import { LoadError, Loading, Message, PageTitle } from './ui';
import { useLoaded } from './useLoaded';
import { TextState, TextToRead } from './WritingParts';

/** One submitted text, for an editor to read. It cannot be changed or decided about yet (US4.1). */
export function SubmissionPage({ id }: { id: string }) {
  const t = useT();
  const { text, moment } = useTexts();
  const request = useCallback(async () => {
    const answer = await getSubmission(id);
    // Null means "not loaded yet" to useLoaded.
    return answer.ok ? ok({ submission: answer.data }) : answer;
  }, [id]);
  const { data, error, reload } = useLoaded(request);
  const submission = data?.submission;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Link to={INBOX_PATH} className="self-start text-base font-bold" data-testid="to-inbox">
          <span aria-hidden="true">←&nbsp;</span>
          {text('inbox.back')}
        </Link>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <PageTitle>{text('inbox.text')}</PageTitle>
          {submission && <TextState state="waiting" />}
        </div>
      </div>
      {error && <LoadError title="write.oneFailed" error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {submission === null && (
        <Message kind="info" testId="submission-gone">
          {text('inbox.gone')}
        </Message>
      )}
      {submission && (
        <>
          <ul
            className="m-0 flex list-none flex-col gap-1 p-0 text-base font-medium break-words"
            data-testid="submission-about"
          >
            <li className="font-bold">{submission.contributorName}</li>
            <li>{t(`language.${submission.language}`)}</li>
            <li>{text('write.submittedAt', { time: moment(submission.submittedAt) })}</li>
            {submission.suggestedFormat && (
              <li>{text('inbox.format', { format: t(`format.${submission.suggestedFormat}`) })}</li>
            )}
            {submission.suggestedSection && (
              <li>
                {text('inbox.section', { section: t(`section.${submission.suggestedSection}`) })}
              </li>
            )}
          </ul>
          <TextToRead content={submission} />
        </>
      )}
    </div>
  );
}
