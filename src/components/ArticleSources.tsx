import type { ReactNode } from 'react';
import type {
  AnalysisProvenance,
  Article,
  BuiltOnAnalysis,
  ContentOrigin,
  Reference,
} from '../domain/article';
import { useLanguage } from '../i18n/language';
import { OutsideLink } from './AnalysisText';

const BOX_CLASS = 'flex min-w-0 flex-col gap-4 bg-surface-muted p-5 font-sans text-base md:p-7';
const HEADING_CLASS = 'm-0 text-2xl font-black';
const LIST_CLASS = 'm-0 flex list-none flex-col gap-2 p-0 font-medium';

/** Says, before the text, who wrote an external analysis and who chose it (review FR5.1). */
export function AnalysisStatement({ analysis }: { analysis: AnalysisProvenance }) {
  const { t, language } = useLanguage();
  const { source, pageUrl } = analysis;
  return (
    <aside
      lang={language}
      aria-label={t('sources.statementLabel')}
      className="flex flex-col gap-2 border-l-6 border-accent bg-surface-muted p-5 font-sans text-base font-medium"
      data-testid="analysis-statement"
    >
      <p className="m-0">{t('sources.statement', { source })}</p>
      {pageUrl && (
        <p className="m-0 font-bold">
          <OutsideLink href={pageUrl} testId="analysis-statement-link">
            {t('sources.readAt', { source })}
          </OutsideLink>
        </p>
      )}
    </aside>
  );
}

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-meta font-extrabold">{name}</dt>
      <dd className="m-0 font-medium break-words">{children}</dd>
    </div>
  );
}

/** One reference in one of four ways (review FR3.3). What the source left out is said, not filled in. */
function ReferenceItem({
  reference,
  language,
}: {
  reference: Reference;
  language: Article['language'] | undefined;
}) {
  const { t } = useLanguage();
  const { name, title, url, state } = reference;
  const label = title && name ? `${title} (${name})` : (title ?? name);
  return (
    <li className="break-words" data-testid="source-reference" data-state={state}>
      <OutsideLink href={url} testId="source-reference-link">
        {label ? <span lang={language}>{label}</span> : t('sources.unnamed')}
      </OutsideLink>
      {state !== 'available' && (
        <span className="text-text-muted">
          {' – '}
          {t(`sources.state.${state}`)}
        </span>
      )}
    </li>
  );
}

function References({
  title,
  references,
  language,
  testId,
}: {
  title: string;
  references: Reference[];
  language: Article['language'] | undefined;
  testId: string;
}) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col gap-2" data-testid={testId}>
      <h3 className="m-0 text-lg font-extrabold">{title}</h3>
      {references.length === 0 ? (
        <p className="m-0 font-medium">{t('sources.none')}</p>
      ) : (
        <ul className={LIST_CLASS}>
          {references.map((reference, index) => (
            <ReferenceItem key={index} reference={reference} language={language} />
          ))}
        </ul>
      )}
    </div>
  );
}

export interface AnalysisSourcesProps {
  analysis: AnalysisProvenance;
  /** The language of the analysis, for the titles. */
  language: Article['language'] | undefined;
}

/** Where an external analysis comes from and what it rests on (review FR5.2, FR5.3). */
export function AnalysisSources({ analysis, language }: AnalysisSourcesProps) {
  const { t, language: interfaceLanguage, formatDate } = useLanguage();
  const { source, pageUrl, publishedOn, changedOn, covers, version } = analysis;
  return (
    <section
      lang={interfaceLanguage}
      aria-labelledby="sources-title"
      className={BOX_CLASS}
      data-testid="analysis-sources"
    >
      <h2 id="sources-title" className={HEADING_CLASS}>
        {t('sources.title')}
      </h2>
      <dl className="m-0 grid gap-x-8 gap-y-3 sm:grid-cols-2" data-testid="analysis-facts">
        <Fact name={t('sources.source')}>
          <OutsideLink href={pageUrl} testId="analysis-source-link">
            {source}
          </OutsideLink>
        </Fact>
        {publishedOn && <Fact name={t('sources.publishedOn')}>{formatDate(publishedOn)}</Fact>}
        {changedOn && <Fact name={t('sources.changedOn')}>{formatDate(changedOn)}</Fact>}
        {covers && (
          <Fact name={t('sources.covers')}>
            {t('sources.period', {
              start: formatDate(covers.start),
              end: formatDate(covers.end),
            })}
          </Fact>
        )}
        <Fact name={t('sources.version')}>{version}</Fact>
      </dl>
      <References
        title={t('sources.documents')}
        references={analysis.documents}
        language={language}
        testId="analysis-documents"
      />
      <References
        title={t('sources.findingSources')}
        references={analysis.findingSources}
        language={language}
        testId="analysis-finding-sources"
      />
    </section>
  );
}

/** The analyses that an article of Torgny's own builds on (review FR6.1). */
export function BuiltOnSources({
  analyses,
  origin,
}: {
  analyses: BuiltOnAnalysis[];
  origin: ContentOrigin;
}) {
  const { t, language } = useLanguage();
  return (
    <section
      lang={language}
      aria-labelledby="sources-title"
      className={BOX_CLASS}
      data-testid="built-on-sources"
    >
      <h2 id="sources-title" className={HEADING_CLASS}>
        {t('sources.builtOnTitle')}
      </h2>
      <p className="m-0 font-medium">
        {/* A sponsored article is not Torgny's own, and is never said to be. */}
        {t(origin === 'sponsored' ? 'sources.builtOnSponsored' : 'sources.builtOnText')}
      </p>
      <ul className={LIST_CLASS}>
        {analyses.map(({ id, title, language: titleLanguage, source, version, pageUrl }) => (
          <li key={id} className="break-words" data-testid="built-on-analysis">
            <OutsideLink href={pageUrl} testId="built-on-link">
              <span lang={titleLanguage}>{title}</span>
            </OutsideLink>
            <span className="block text-meta text-text-muted">
              {t('sources.builtOnSource', { source, version })}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
