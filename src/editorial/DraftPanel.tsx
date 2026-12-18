import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { OutsideLink } from '../components/AnalysisText';
import { reviewDraft } from '../resources/editorialResource';
import { AiLabel } from './AnalysisParts';
import { fieldId } from './fieldProblems';
import type { Claim, ClaimPointer, EditorialArticle, WrittenDraft } from './model';
import { analysisPath } from './paths';
import { useSession } from './sessionContext';
import { type TextKey, useTexts } from './texts';
import { Button, Message } from './ui';

export interface DraftPanelProps {
  articleId: string;
  draft: WrittenDraft;
  /** The text's language, which the claims have too. */
  language: string | undefined;
  /** The article after it was marked. What is written on the page must not be replaced by it. */
  onReviewed: (article: EditorialArticle) => void;
  /** Gets how it is now, when it is not as this panel shows it. */
  onReload: () => void;
}

/** What a claim points to, in the source's own words (drafts FR3.3). */
function Pointer({ pointer }: { pointer: ClaimPointer }) {
  const { text } = useTexts();
  if (pointer.kind === 'document') {
    const { id, title, url } = pointer;
    return (
      <>
        {text('draft.document')}{' '}
        <OutsideLink href={url} testId="claim-link">
          {title && id ? `${title} (${id})` : (title ?? id ?? text('draft.unnamed'))}
        </OutsideLink>
      </>
    );
  }
  return (
    <>
      {text('draft.finding')} <span lang="en">{pointer.statement}</span>
      {pointer.sources.map((source, index) => (
        <span key={index}>
          {index === 0 ? ' (' : ', '}
          <OutsideLink href={source.url} testId="claim-link">
            {source.name}
          </OutsideLink>
          {index === pointer.sources.length - 1 && ')'}
        </span>
      ))}
    </>
  );
}

function ClaimRow({
  claim: { claim, supported, pointers },
  language,
}: {
  claim: Claim;
  language: string | undefined;
}) {
  const { text } = useTexts();
  return (
    <li
      className={`flex flex-col items-start gap-1.5 border-l-4 pl-3 text-base font-medium wrap-anywhere ${supported ? 'border-border' : 'border-status-note'}`}
      data-testid="claim"
    >
      {!supported && (
        <strong className="text-meta font-extrabold text-status-note" data-testid="claim-marked">
          {text('draft.claimMarked')}
        </strong>
      )}
      <span lang={language}>{claim}</span>
      {pointers.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-1 p-0 text-meta">
          {pointers.map((pointer, index) => (
            <li key={index}>
              <Pointer pointer={pointer} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/**
 * On an article that the job wrote: what it was written from, with which version of the attitudes to the
 * parties (attitudes FR4.2, FR4.3), whether the source has changed since then (drafts FR6.1, FR6.2), and
 * the claims with the marked ones first (drafts FR3.5).
 */
export function DraftPanel({ articleId, draft, language, onReviewed, onReload }: DraftPanelProps) {
  const { text, moment } = useTexts();
  const { run } = useSession();
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; key: TextKey } | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { analysis, attitudes, claims } = draft;
  const source = analysis.sourceName;
  const ordered = [
    ...claims.filter((claim) => !claim.supported),
    ...claims.filter((claim) => claim.supported),
  ];

  const review = async () => {
    setMessage(null);
    setWorking(true);
    const result = await run(reviewDraft(articleId, draft.newestVersion));
    setWorking(false);
    if (result.ok && result.data.outcome === 'done') {
      onReviewed(result.data.article);
      setMessage({ kind: 'info', key: 'draft.reviewed' });
    } else {
      const isNewer = result.ok && result.data.outcome === 'new_version';
      setMessage({ kind: 'error', key: isNewer ? 'draft.reviewNewer' : 'draft.reviewFailed' });
      onReload();
    }
    // The button that was used may be gone: keep the keyboard's place here.
    titleRef.current?.focus();
  };

  return (
    <section
      aria-labelledby={fieldId('analysis')}
      className="flex flex-col gap-4"
      data-testid="draft-panel"
    >
      {/* What stops a publication because of the analysis leads here. Inside the "AI draft" section. */}
      <h3 id={fieldId('analysis')} ref={titleRef} tabIndex={-1} className="m-0 text-lg font-black">
        {text('draft.panelTitle')}
      </h3>
      <div className="flex flex-col items-start gap-2 text-base font-medium">
        <AiLabel testId="draft-panel-ai" />
        <p className="m-0">{text('draft.panelText', { source })}</p>
        <p className="m-0" data-testid="draft-attitudes">
          {attitudes
            ? text('draft.attitudes', {
                time: moment(attitudes.savedAt),
                version: attitudes.version,
              })
            : text('draft.attitudesUnknown')}
        </p>
        <Link to={analysisPath(analysis.id)} className="font-bold" data-testid="draft-analysis">
          {text('draft.toAnalysis')}
        </Link>
      </div>
      {draft.flagged && (
        <div
          className="flex flex-col items-start gap-2.5 border-2 border-status-note p-3 text-base font-semibold"
          data-testid="draft-flag"
        >
          <p className="m-0">
            {text(analysis.withdrawn ? 'draft.isWithdrawn' : 'draft.changed', { source })}
          </p>
          <p className="m-0 text-meta wrap-anywhere" data-testid="draft-versions">
            {text('draft.versions', { from: draft.writtenFrom, newest: draft.newestVersion })}
          </p>
          <p className="m-0">{text('draft.checkText')}</p>
          <Button disabled={working} onClick={() => void review()} testId="draft-review">
            {text('draft.review')}
          </Button>
        </div>
      )}
      {message && (
        <Message kind={message.kind} testId="draft-review-message">
          {text(message.key)}
        </Message>
      )}
      <h4 className="m-0 text-lg font-extrabold">{text('draft.claims')}</h4>
      <p className="m-0 text-meta font-medium">{text('draft.claimsText')}</p>
      {ordered.length === 0 ? (
        <p className="m-0 text-base font-semibold">{text('draft.noClaims')}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-4 p-0">
          {ordered.map((claim, index) => (
            <ClaimRow key={index} claim={claim} language={language} />
          ))}
        </ul>
      )}
    </section>
  );
}
