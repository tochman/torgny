import { type ReactNode, useCallback } from 'react';
import { ok } from '../domain/article';
import { getDeclinedText } from '../resources/accessResource';
import { useTexts } from './texts';
import { LoadError, Loading } from './ui';
import { useLoaded } from './useLoaded';
import { TextToRead } from './WritingParts';

/**
 * A declined text as it was declined, only to read (leaving BR4.3). One that was never accepted is not among the
 * editors' articles: then `children` is shown instead.
 */
export function DeclinedText({ id, children }: { id: string; children: ReactNode }) {
  const { text } = useTexts();
  const request = useCallback(async () => {
    const answer = await getDeclinedText(id);
    return answer.ok ? ok({ article: answer.data }) : answer;
  }, [id]);
  const { data, error, reload } = useLoaded(request);
  if (error) return <LoadError title="edit.failed" error={error} onRetry={reload} />;
  if (!data) return <Loading />;
  if (!data.article) return children;
  return (
    <div className="flex flex-col gap-6" data-testid="declined-text">
      <p className="m-0 text-base font-medium">{text('declined.readOnly')}</p>
      <TextToRead content={data.article.content} />
    </div>
  );
}
