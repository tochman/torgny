import { Link } from 'react-router-dom';
import type { Contributor } from '../../domain/article';
import { useLanguage } from '../../i18n/language';
import { CARD_HEADLINE_HOVER } from '../../lib/motion';
import { articleCount } from '../../lib/text';
import { ComingSoonControl } from '../ComingSoonControl';
import { ContentLabel } from '../ContentLabel';
import { TreatedImage } from '../TreatedImage';

/**
 * The contributor card (FR6.1, FR6.2): the lead story's author with their article count.
 * The card links to the profile; the disabled "+ Följ" sits beside the link, not inside it.
 */
export function ContributorCard({ contributor }: { contributor: Contributor }) {
  const { t } = useLanguage();
  return (
    <div
      className="group relative mx-4 grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-3.5 py-1 md:mx-0 lg:block lg:min-h-78 lg:overflow-hidden lg:border-2 lg:border-border-soft lg:py-0"
      data-testid="contributor-card"
    >
      {contributor.portraitUrl && (
        <div className="h-30 w-30 lg:absolute lg:-right-6 lg:bottom-0 lg:h-[82%] lg:w-[64%]">
          <TreatedImage
            src={contributor.portraitUrl}
            alt={contributor.portraitAlt}
            kind="portrait"
          />
        </div>
      )}
      <div className="relative flex flex-col gap-1.5 lg:h-full lg:gap-2.5 lg:px-5.5 lg:pt-5.5 lg:pb-5">
        <ContentLabel>{t('label.contributor')}</ContentLabel>
        <Link
          to={`/skribenter/${contributor.slug}`}
          className="flex flex-col gap-0.5 self-start bg-paper/90 py-0 pr-2.5 no-underline after:absolute after:inset-0 after:content-[''] lg:mt-auto lg:py-2"
          data-testid="contributor-card-link"
        >
          <strong
            className={`text-2xl font-black tracking-tight lg:text-3xl ${CARD_HEADLINE_HOVER}`}
          >
            {contributor.name}
          </strong>
          <span className="text-meta font-medium lg:text-base">
            {contributor.role} · {articleCount(t, contributor.articleCount)}
          </span>
        </Link>
        <span className="relative z-10 self-start bg-paper/90 pr-2.5">
          <ComingSoonControl
            label={t('control.follow')}
            tone="light"
            caption="own"
            testId="follow-coming-soon"
          />
        </span>
      </div>
    </div>
  );
}
