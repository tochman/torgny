import { useCallback, useState } from 'react';
import { type EditorialError, getClapsSetting, setClaps } from '../resources/editorialResource';
import { useSession } from './sessionContext';
import { useTexts } from './texts';
import { Button, Collapsible, LoadError, Loading, Message } from './ui';
import { useLoaded } from './useLoaded';

/**
 * Whether readers can clap for the article (US-0311 FR4.2). A change applies at once, beside the article:
 * what is written and its publication are not touched.
 */
export function ClapsSection({ articleId }: { articleId: string }) {
  const { text, moment } = useTexts();
  const { run } = useSession();
  const request = useCallback(() => getClapsSetting(articleId), [articleId]);
  const { data, error, reload, replace } = useLoaded(request);
  const [working, setWorking] = useState(false);
  const [failure, setFailure] = useState<EditorialError | null>(null);

  const change = async (on: boolean) => {
    // Not with `disabled`, which would take the keyboard's place from the button.
    if (working) return;
    setWorking(true);
    setFailure(null);
    const result = await run(setClaps(articleId, on));
    setWorking(false);
    if (result.ok) replace(result.data);
    else setFailure(result.error);
  };

  return (
    <Collapsible
      name="claps"
      title={text('section.claps')}
      summary={data ? text(data.on ? 'claps.on' : 'claps.off') : undefined}
      defaultOpen={false}
      testId="section-claps"
    >
      <div className="flex flex-col items-start gap-3">
        {error && <LoadError title="claps.failed" error={error} onRetry={reload} />}
        {!data && !error && <Loading />}
        {data && (
          <>
            {/* Read out when it changes. */}
            <div
              aria-live="polite"
              className="flex flex-col gap-3 text-base font-medium break-words"
              data-testid="claps-help"
            >
              {data.on ? (
                <>
                  <p className="m-0">{text('claps.helpOn')}</p>
                  <p className="m-0">
                    {text(data.otherVersion ? 'claps.atOnceBoth' : 'claps.atOnce')}{' '}
                    {text('claps.kept')}
                  </p>
                </>
              ) : (
                <p className="m-0">
                  {text('claps.helpOff')} {data.otherVersion && text('claps.offBoth')}
                </p>
              )}
              {data.turnedOff && (
                <p className="m-0">
                  {text('claps.turnedOff', {
                    name: data.turnedOff.by,
                    time: moment(data.turnedOff.at),
                  })}
                </p>
              )}
            </div>
            {failure && (
              <Message kind="error" testId="claps-message">
                {text(`error.${failure}`)}
              </Message>
            )}
            <Button
              aria-disabled={working}
              onClick={() => void change(!data.on)}
              testId="claps-switch"
            >
              {text(data.on ? 'claps.turnOff' : 'claps.turnOn')}
            </Button>
          </>
        )}
      </div>
    </Collapsible>
  );
}
