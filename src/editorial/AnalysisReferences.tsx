import { type ReactNode, useState } from 'react';
import { OutsideLink } from '../components/AnalysisText';
import { markReference } from '../resources/editorialResource';
import { type Analysis, referenceState, referencesOf } from './analysisModel';
import { useSession } from './sessionContext';
import { useTexts } from './texts';
import { Message } from './ui';

/** How many references there are, and how many that readers cannot follow (review FR2.3). */
export function ReferenceCount({ analysis }: { analysis: Analysis }) {
  const { text } = useTexts();
  const states = referencesOf(analysis).map(({ url }) => referenceState(url, analysis.marks));
  const count = (wanted: (typeof states)[number]) =>
    states.filter((state) => state === wanted).length;
  return (
    <dl
      className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-base font-medium"
      data-testid="reference-count"
    >
      {(
        [
          ['references.total', states.length],
          ['references.countMissing', count('missing')],
          ['references.countUnusable', count('unusable')],
          ['references.countUnavailable', count('unavailable')],
        ] as const
      ).map(([key, number]) => (
        <div key={key} className="contents">
          <dt>{text(key)}</dt>
          <dd className="m-0 font-extrabold">{number}</dd>
        </div>
      ))}
    </dl>
  );
}

export interface ReferenceProps {
  analysis: Analysis;
  /** What the source calls it. Empty when the source gave no name. */
  name: string;
  address: string | null;
  linkTestId: string;
  onChanged: (analysis: Analysis) => void;
  children?: ReactNode;
}

/**
 * One reference in one of four ways (review FR3.3), with the button that marks one that no longer
 * works (review FR3.4). Torgny never tries the address itself.
 */
export function Reference({
  analysis,
  name,
  address,
  linkTestId,
  onChanged,
  children,
}: ReferenceProps) {
  const { text, moment } = useTexts();
  const { run } = useSession();
  const [working, setWorking] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const state = referenceState(address, analysis.marks);
  const mark = analysis.marks.find((item) => item.address === address);
  const shown = name.trim() || text('references.unnamed');
  const canChange = state === 'available' || state === 'unavailable';

  const change = async (url: string) => {
    setHasFailed(false);
    setWorking(true);
    const result = await run(markReference(analysis.id, url, state === 'available'));
    setWorking(false);
    if (result.ok && result.data.outcome === 'done') onChanged(result.data.analysis);
    else setHasFailed(true);
  };

  return (
    <div className="flex flex-col items-start gap-1.5" data-testid="reference" data-state={state}>
      <p className="m-0 max-w-full break-words">
        {/* An editor can still open a marked one, to see whether it works again. */}
        <OutsideLink href={address} testId={linkTestId}>
          {shown}
        </OutsideLink>
        {children}
      </p>
      {state !== 'available' && (
        <p className="m-0 max-w-full text-meta font-bold break-words" data-testid="reference-state">
          {state === 'missing' && text('references.missing')}
          {state === 'unusable' && text('references.unusable', { address: address ?? '' })}
          {state === 'unavailable' &&
            mark &&
            text('references.unavailable', { name: mark.markedBy, time: moment(mark.markedAt) })}
        </p>
      )}
      {canChange && address && (
        <button
          type="button"
          aria-disabled={working}
          aria-label={text(
            state === 'available' ? 'references.markNamed' : 'references.unmarkNamed',
            { name: shown },
          )}
          onClick={() => {
            if (!working) void change(address);
          }}
          className="min-h-6 cursor-pointer bg-transparent p-0 text-meta font-bold underline underline-offset-3"
          data-testid="mark-reference"
        >
          {text(state === 'available' ? 'references.mark' : 'references.unmark')}
        </button>
      )}
      {hasFailed && (
        <Message kind="error" testId="reference-failed">
          {text('references.failed')}
        </Message>
      )}
    </div>
  );
}
