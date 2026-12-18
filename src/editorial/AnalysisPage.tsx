import { type ReactNode, useCallback, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { LANGUAGES, type Language, ok } from '../domain/article';
import { useLanguage } from '../i18n/language';
import { getAnalysis } from '../resources/editorialResource';
import { AnalysisText, OutsideLink } from '../components/AnalysisText';
import { AnalysisDecision } from './AnalysisDecision';
import { AnalysisDraft } from './AnalysisDraft';
import { AnalysisFacts, FlagLabel } from './AnalysisParts';
import { AnalysisPublishing } from './AnalysisPublishing';
import { Reference, ReferenceCount } from './AnalysisReferences';
import { type Analysis, type Specialist, other, titleIn } from './analysisModel';
import { ANALYSES_PATH, articlePath, lastListSearch } from './paths';
import { useTexts } from './texts';
import { Button, LoadError, Loading, Message, PageTitle } from './ui';
import { useLoaded } from './useLoaded';

function Section({
  title,
  testId,
  titleId,
  children,
}: {
  title: string;
  testId: string;
  /** For a section that a button leads to. */
  titleId?: string;
  children: ReactNode;
}) {
  const ownId = useId();
  const id = titleId ?? ownId;
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-3" data-testid={testId}>
      <h2
        id={id}
        tabIndex={titleId ? -1 : undefined}
        className="m-0 border-t-2 border-ink pt-3 text-2xl font-black"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

const DECISION_ID = 'decision-title';
const LIST_CLASS = 'm-0 flex list-none flex-col gap-2.5 p-0 text-base font-medium';

/** Chooses the text's language, where there are two. Says so when there is only one (FR5.3). */
function LanguageChoice({
  analysis,
  chosen,
  onChoose,
}: {
  analysis: Analysis;
  chosen: Language;
  onChoose: (language: Language) => void;
}) {
  const { text } = useTexts();
  if (!analysis.languages[other(chosen)]?.body) {
    return (
      <p className="m-0 text-base font-semibold" data-testid="language-missing">
        {text(`analysis.missing.${other(chosen)}`)}
      </p>
    );
  }
  return (
    <div role="group" aria-label={text('analysis.language')} className="flex gap-2.5">
      {LANGUAGES.map((language) => (
        <button
          key={language}
          type="button"
          aria-pressed={language === chosen}
          onClick={() => onChoose(language)}
          className={`min-h-11 cursor-pointer border-2 border-ink px-4 text-base font-bold ${language === chosen ? 'bg-ink text-paper' : 'bg-paper text-ink'}`}
          data-testid={`analysis-language-${language}`}
        >
          {text(`analysis.in.${language}`)}
        </button>
      ))}
    </div>
  );
}

/** What one of the source's specialists found. In the source's own words, which are English. */
function SpecialistNotes({
  specialist,
  analysis,
  onChanged,
}: {
  specialist: Specialist;
  analysis: Analysis;
  onChanged: (analysis: Analysis) => void;
}) {
  const { text } = useTexts();
  return (
    <div
      className="flex flex-col gap-2.5 border-b-2 border-border pb-5 text-base font-medium break-words"
      data-testid="specialist"
    >
      <h3 lang="en" className="m-0 text-xl font-extrabold">
        {specialist.role}
      </h3>
      <p className="m-0 text-meta font-bold">{text(`confidence.${specialist.confidence}`)}</p>
      {specialist.summary && (
        <p lang="en" className="m-0">
          {specialist.summary}
        </p>
      )}
      <ul className="m-0 flex list-disc flex-col gap-3 pl-6">
        {specialist.findings.map((finding, index) => (
          <li key={index} data-testid="finding">
            <span lang="en">{finding.statement}</span>{' '}
            <span className="text-meta font-bold">
              ({text(`confidence.${finding.confidence}`)})
            </span>
            {finding.evidence.length > 0 && (
              <ul className="m-0 mt-1.5 flex list-none flex-col gap-1.5 p-0 text-meta">
                {finding.evidence.map((item, place) => (
                  <li key={place} data-testid="finding-source">
                    <span className="sr-only">{text('analysis.source')} </span>
                    <Reference
                      analysis={analysis}
                      name={item.source}
                      address={item.url}
                      linkTestId="finding-link"
                      onChanged={onChanged}
                    >
                      {item.excerpt && <q className="ml-1.5">{item.excerpt}</q>}
                    </Reference>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
      {specialist.openQuestions.length > 0 && (
        <>
          <h4 className="m-0 text-base font-extrabold">{text('analysis.openQuestions')}</h4>
          <ul lang="en" className="m-0 flex list-disc flex-col gap-1.5 pl-6">
            {specialist.openQuestions.map((question, index) => (
              <li key={index} data-testid="open-question">
                {question}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function Facts({ analysis }: { analysis: Analysis }) {
  const { text, moment } = useTexts();
  const { formatDate } = useLanguage();
  const { covers } = analysis;
  const facts: [string, string][] = [
    [text('analysis.publishedOn'), formatDate(analysis.publishedOn)],
    [text('analysis.changedOn'), formatDate(analysis.changedOn)],
    [
      text('analysis.covers'),
      covers
        ? covers.start === covers.end
          ? formatDate(covers.start)
          : `${formatDate(covers.start)} – ${formatDate(covers.end)}`
        : text('analysis.notGiven'),
    ],
    [text('analysis.receivedAt'), moment(analysis.receivedAt)],
    [text('analysis.version'), analysis.version],
    [text('analysis.id'), analysis.externalId],
  ];
  return (
    <dl
      className="m-0 grid gap-x-5 gap-y-1.5 text-base font-medium sm:grid-cols-[auto_minmax(0,1fr)]"
      data-testid="analysis-facts"
    >
      {facts.map(([name, value]) => (
        <div key={name} className="contents">
          <dt className="font-extrabold">{name}</dt>
          <dd className="m-0 break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

interface AnalysisViewProps {
  analysis: Analysis;
  onChanged: (analysis: Analysis) => void;
  onReload: () => void;
}

function AnalysisView({ analysis, onChanged, onReload }: AnalysisViewProps) {
  const { text } = useTexts();
  const { language: interfaceLanguage, formatDate } = useLanguage();
  const [choice, setChoice] = useState<Language | null>(null);
  const wanted = choice ?? interfaceLanguage;
  const chosen = analysis.languages[wanted]?.body ? wanted : other(wanted);
  const shown = analysis.languages[chosen];
  const title = titleIn(analysis.title, chosen);
  // Those that publish the analysis itself are under "Publish on Torgny".
  const buildingOn = analysis.articles.filter((article) => !article.language);
  const withdrawal = analysis.changes.filter((change) => change.kind === 'withdrawn').at(-1);

  return (
    <div className="flex max-w-reading flex-col gap-6">
      <PageTitle>
        <span lang={title.language} className="break-words" data-testid="analysis-title">
          {title.text}
        </span>
      </PageTitle>
      <AnalysisFacts analysis={analysis} />

      {analysis.status === 'withdrawn' && (
        <Message kind="error" testId="analysis-withdrawn">
          <p className="m-0 mb-1.5 text-lg font-black">
            {text('analysis.withdrawn', {
              source: analysis.sourceName,
              date: formatDate(withdrawal?.on ?? analysis.withdrawnAt ?? analysis.changedOn),
            })}
          </p>
          <p className="m-0">
            {withdrawal && (
              <>
                {text('analysis.reason')} {withdrawal.reason}{' '}
              </>
            )}
            {text('analysis.lastText')}
          </p>
        </Message>
      )}

      <div className="flex flex-col gap-2 bg-surface-muted p-4.5" data-testid="analysis-origin">
        <p className="m-0 text-md font-bold">
          {text('analysis.madeWithAi', { source: analysis.sourceName })}
          {/* Said only while it is true (review FR2.4). */}
          {analysis.decision !== 'selected' && !analysis.published && (
            <span data-testid="analysis-not-approved"> {text('analysis.notApproved')}</span>
          )}
        </p>
        {shown && (
          <p className="m-0 text-base font-bold">
            <OutsideLink href={shown.pageUrl} testId="analysis-page-link">
              {text('analysis.readAt', { source: analysis.sourceName })}
            </OutsideLink>
          </p>
        )}
      </div>

      <Button
        onClick={() => document.getElementById(DECISION_ID)?.focus()}
        testId="to-decision"
        className="self-start"
      >
        {text('decision.goTo')}
      </Button>

      <Section title={text('references.title')} testId="analysis-quality">
        <p className="m-0 text-base font-medium">{text('references.text')}</p>
        <ReferenceCount analysis={analysis} />
      </Section>

      <LanguageChoice analysis={analysis} chosen={chosen} onChoose={setChoice} />

      <Section title={text('analysis.text')} testId="analysis-body">
        <div lang={chosen} className="flex min-w-0 flex-col gap-4">
          {shown?.summary && <p className="m-0 text-ingress font-medium">{shown.summary}</p>}
          {shown?.body && <AnalysisText body={shown.body} headingLevel={3} />}
        </div>
      </Section>

      {analysis.changes.length > 0 && (
        <Section title={text('analysis.changes')} testId="analysis-changes">
          <ul className={LIST_CLASS}>
            {analysis.changes.map((change, index) => (
              <li key={index} className="break-words">
                <strong className="font-extrabold">
                  {text(`analysis.${change.kind}On`, { date: formatDate(change.on) })}
                </strong>{' '}
                {change.reason}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={text('analysis.articles')} testId="analysis-articles">
        {buildingOn.length === 0 ? (
          <p className="m-0 text-base font-medium">{text('analysis.noArticles')}</p>
        ) : (
          <ul className={LIST_CLASS}>
            {buildingOn.map((article) => (
              <li key={article.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Link
                  to={articlePath(article.id)}
                  className="font-bold break-words"
                  data-testid="analysis-article-link"
                >
                  {article.headline}
                </Link>
                <span className="text-meta">{text(`state.${article.state}`)}</span>
                {article.flagged && (
                  <FlagLabel
                    testId="analysis-article-flag"
                    mayBeChanged={analysis.status !== 'withdrawn'}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={text('analysis.documents')} testId="analysis-documents">
        {analysis.documents.length === 0 ? (
          <p className="m-0 text-base font-medium">{text('analysis.noDocuments')}</p>
        ) : (
          <ul className={LIST_CLASS}>
            {analysis.documents.map((document, index) => (
              <li key={index}>
                <Reference
                  analysis={analysis}
                  name={
                    document.title && document.id
                      ? `${document.title} (${document.id})`
                      : (document.title ?? document.id)
                  }
                  address={document.url}
                  linkTestId="document-link"
                  onChanged={onChanged}
                />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={text('analysis.evidence')} testId="analysis-evidence">
        <p className="m-0 text-base font-medium">
          {text(analysis.specialists ? 'analysis.evidenceText' : 'analysis.noEvidence', {
            source: analysis.sourceName,
          })}
        </p>
        {analysis.specialists?.map((specialist, index) => (
          <SpecialistNotes
            key={index}
            specialist={specialist}
            analysis={analysis}
            onChanged={onChanged}
          />
        ))}
      </Section>

      <Section title={text('decision.title')} testId="analysis-decide" titleId={DECISION_ID}>
        <AnalysisDecision analysis={analysis} onChanged={onChanged} onReload={onReload} />
      </Section>

      <Section title={text('draft.title')} testId="analysis-draft">
        <AnalysisDraft analysis={analysis} onReload={onReload} />
      </Section>

      <Section title={text('publishing.title')} testId="analysis-publishing">
        <AnalysisPublishing analysis={analysis} onReload={onReload} />
      </Section>

      <Section title={text('analysis.about')} testId="analysis-about">
        <Facts analysis={analysis} />
      </Section>
    </div>
  );
}

/** One analysis from another site, to read and judge (FR5). */
export function AnalysisPage({ id }: { id: string }) {
  const { text } = useTexts();
  const request = useCallback(async () => {
    const result = await getAnalysis(id);
    return result.ok ? ok(result.data ?? ('not_found' as const)) : result;
  }, [id]);
  const { data: loaded, error, reload } = useLoaded(request);
  /** What the last change answered. It is newer than `after`, but not than what is loaded later. */
  const [changed, setChanged] = useState<{ after: typeof loaded; analysis: Analysis } | null>(null);
  const data = changed && changed.after === loaded ? changed.analysis : loaded;
  return (
    <div className="flex flex-col gap-5">
      {/* Back to the list as the editor left it, search and filters included (US-0613 FR1.4). */}
      <Link
        to={`${ANALYSES_PATH}${lastListSearch.analyses}`}
        className="self-start text-base font-bold"
        data-testid="to-analyses"
      >
        <span aria-hidden="true">←&nbsp;</span>
        {text('analysis.back')}
      </Link>
      {error && <LoadError title="analysis.failed" error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data === 'not_found' && (
        <Message kind="error" testId="analysis-not-found">
          {text('analysis.notFound')}
        </Message>
      )}
      {data && data !== 'not_found' && (
        <AnalysisView
          analysis={data}
          onChanged={(analysis) => setChanged({ after: loaded, analysis })}
          onReload={reload}
        />
      )}
    </div>
  );
}
