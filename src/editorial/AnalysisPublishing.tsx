import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LANGUAGES, type Language } from '../domain/article';
import { useT } from '../i18n/language';
import { prepareAnalysis } from '../resources/editorialResource';
import { FlagLabel } from './AnalysisParts';
import type { Analysis } from './analysisModel';
import { articlePath } from './paths';
import { useSession } from './sessionContext';
import { proposeSlug } from './slug';
import { type TextKey, useTexts } from './texts';
import { Button, Message } from './ui';

export interface AnalysisPublishingProps {
  analysis: Analysis;
  /** Loads the analysis again, when it is not as this page shows it. */
  onReload: () => void;
}

const REFUSED: Record<string, TextKey> = {
  new_version: 'publishing.newVersion',
  withdrawn: 'publishing.withdrawn',
  not_selected: 'publishing.notSelected',
  no_text: 'publishing.noText',
  not_found: 'analysis.notFound',
};

/**
 * Makes the article that publishes a selected analysis unchanged, one for each language, or leads to
 * the one that exists (review FR4.1, FR4.7). It is published on the article's own page.
 */
export function AnalysisPublishing({ analysis, onReload }: AnalysisPublishingProps) {
  const t = useT();
  const { text } = useTexts();
  const { run } = useSession();
  const navigate = useNavigate();
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<TextKey | null>(null);
  /** Chosen once, so that trying again after a lost answer cannot make two articles. */
  const [articleIds] = useState<Record<Language, string>>(() => ({
    sv: crypto.randomUUID(),
    en: crypto.randomUUID(),
  }));
  const canPrepare = analysis.decision === 'selected' && analysis.status !== 'withdrawn';

  const prepare = async (language: Language) => {
    setMessage(null);
    setWorking(true);
    const result = await run(
      prepareAnalysis({
        analysis,
        language,
        articleId: articleIds[language],
        slug: proposeSlug(analysis.languages[language]?.title ?? '', 'analys'),
      }),
    );
    setWorking(false);
    if (result.ok && result.data.outcome === 'done') {
      void navigate(articlePath(result.data.id));
      return;
    }
    setMessage((result.ok && REFUSED[result.data.outcome]) || 'publishing.failed');
    onReload();
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="m-0 text-base font-medium">{text('publishing.text')}</p>
      {!canPrepare && (
        <p className="m-0 text-base font-bold" data-testid="publishing-not-possible">
          {text(
            analysis.status === 'withdrawn' ? 'publishing.withdrawn' : 'publishing.notSelected',
          )}
        </p>
      )}
      {LANGUAGES.map((language) => {
        const article = analysis.articles.find((item) => item.language === language);
        const hasText = Boolean(analysis.languages[language]?.body);
        if (!article && !(hasText && canPrepare)) return null;
        const name = t(`language.${language}`);
        const isOlder = article !== undefined && article.version !== analysis.version;
        return (
          <div
            key={language}
            className="flex flex-col items-start gap-2 border-l-4 border-border pl-3.5"
            data-testid={`publishing-${language}`}
          >
            <h3 className="m-0 text-lg font-extrabold">{name}</h3>
            {article && (
              <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-base font-medium">
                <Link
                  to={articlePath(article.id)}
                  className="font-bold break-words"
                  data-testid="publishing-article"
                >
                  {text('publishing.open')} <span className="sr-only">({name})</span>
                </Link>
                <span className="text-meta">{text(`state.${article.state}`)}</span>
                {article.flagged && <FlagLabel testId="publishing-flag" />}
              </p>
            )}
            {isOlder && (
              <p className="m-0 text-base font-medium" data-testid="publishing-older">
                {text('publishing.older')}
              </p>
            )}
            {hasText && canPrepare && (!article || isOlder) && (
              <Button
                aria-disabled={working}
                onClick={() => {
                  if (!working) void prepare(language);
                }}
                testId={`prepare-${language}`}
              >
                {text(article ? 'publishing.move' : `publishing.prepare.${language}`)}
              </Button>
            )}
          </div>
        );
      })}
      {message && (
        <Message kind="error" testId="publishing-message">
          {text(message)}
        </Message>
      )}
    </div>
  );
}
