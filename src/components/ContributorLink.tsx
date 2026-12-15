import { Link } from 'react-router-dom';
import type { Contributor, ContributorSummary } from '../domain/article';
import { useT } from '../i18n/language';
import { CARD_HEADLINE_HOVER, cardMotion, useReducedMotion } from '../lib/motion';
import { articleCount } from '../lib/text';
import { TreatedImage } from './TreatedImage';

export interface ContributorLinkProps {
  /** The article count, and the language of the role, are shown and marked when known. */
  contributor: ContributorSummary & Partial<Pick<Contributor, 'language' | 'articleCount'>>;
  testId: string;
}

/** A link to a contributor's profile with portrait, name and role (FR9.2, FR1.4, FR2.3). */
export function ContributorLink({ contributor, testId }: ContributorLinkProps) {
  const t = useT();
  const reducedMotion = useReducedMotion();
  return (
    <Link
      to={`/skribenter/${contributor.slug}`}
      className={`${cardMotion(reducedMotion)} grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-4 no-underline`}
      data-testid={testId}
    >
      <span className="block h-24 w-24 bg-surface-muted">
        {contributor.portraitUrl && <TreatedImage src={contributor.portraitUrl} kind="portrait" />}
      </span>
      <span className="flex flex-col gap-1">
        <strong className={`text-3xl font-black ${CARD_HEADLINE_HOVER}`}>{contributor.name}</strong>
        <span lang={contributor.language} className="text-meta font-medium text-text-muted">
          {contributor.role}
        </span>
        {contributor.articleCount !== undefined && (
          <span className="text-meta font-semibold text-text-meta">
            {articleCount(t, contributor.articleCount)}
          </span>
        )}
      </span>
    </Link>
  );
}
