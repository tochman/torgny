// What the list of analyses, the reading page and an article's panel all show.
import { useLanguage } from '../i18n/language';
import type { AnalysisStatus, AnalysisSummary, Decision } from './analysisModel';
import { useTexts } from './texts';

const LOOK: Record<AnalysisStatus, string> = {
  new: 'border-ink bg-paper text-ink',
  corrected: 'border-ink bg-surface-muted text-ink',
  withdrawn: 'border-ink bg-ink text-paper',
};

export function StatusLabel({ status }: { status: AnalysisStatus }) {
  const { text } = useTexts();
  return (
    <span
      className={`border-2 px-2 py-0.5 text-meta font-extrabold ${LOOK[status]}`}
      data-testid="analysis-status"
    >
      {text(`analysisStatus.${status}`)}
    </span>
  );
}

/**
 * What Torgny has decided, apart from the source's own status (review FR2.1). It begins with
 * Torgny's name, so that the two are not told apart by their looks alone.
 */
export function DecisionLabel({ decision }: { decision: Decision | undefined }) {
  const { text } = useTexts();
  return (
    <span
      className={`rounded-full border-2 border-ink px-3 py-0.5 text-meta font-extrabold text-ink ${decision === 'selected' ? 'bg-accent' : 'bg-paper'}`}
      data-testid="analysis-decision"
    >
      {text('decision.label', { decision: text(`decision.${decision ?? 'undecided'}`) })}
    </span>
  );
}

/** Status, decision, type, source and date (FR4.1, review FR2.1). */
export function AnalysisFacts({ analysis }: { analysis: AnalysisSummary }) {
  const { text, analysisType } = useTexts();
  const { formatDate } = useLanguage();
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-meta font-semibold text-text-meta">
      <StatusLabel status={analysis.status} />
      <DecisionLabel decision={analysis.decision} />
      {analysis.published && (
        <strong className="font-extrabold text-ink" data-testid="analysis-is-published">
          {text('analyses.isPublished')}
        </strong>
      )}
      <span>{analysisType(analysis.type)}</span>
      <span>{analysis.sourceName}</span>
      <span>{text('analyses.publishedOn', { date: formatDate(analysis.publishedOn) })}</span>
    </div>
  );
}

/**
 * On an article that builds on a withdrawn analysis (FR6.3). `mayBeChanged`: the job wrote it, so it
 * may also be that the source has changed the analysis (drafts FR6.1).
 */
export function FlagLabel({
  testId,
  mayBeChanged = false,
}: {
  testId: string;
  mayBeChanged?: boolean;
}) {
  const { text } = useTexts();
  return (
    <span
      className="border-2 border-accent bg-accent px-2 py-0.5 text-meta font-extrabold text-ink"
      data-testid={testId}
    >
      {text(mayBeChanged ? 'flag.labelChanged' : 'flag.label')}
    </span>
  );
}

/** On an article that the job has written from an analysis, also after it is edited (drafts FR4.3). */
export function AiLabel({ testId }: { testId: string }) {
  const { text } = useTexts();
  return (
    <span
      className="border-2 border-ink bg-paper px-2 py-0.5 text-meta font-extrabold text-ink"
      data-testid={testId}
    >
      {text('draft.withAi')}
    </span>
  );
}
