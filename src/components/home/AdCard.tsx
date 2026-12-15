import type { Ad } from '../../domain/article';
import { useT } from '../../i18n/language';
import { ContentLabel } from '../ContentLabel';
import { TreatedImage } from '../TreatedImage';

/**
 * An advertisement, always labelled ANNONS with its sponsor (FR2.6). Content only:
 * no tracking, targeting or third-party scripts (NFR8).
 */
export function AdCard({ ad }: { ad: Ad }) {
  const t = useT();
  return (
    <aside
      aria-label={t('label.ad')}
      className="surface-dark relative mx-4 mt-1 grid grid-cols-[minmax(0,1fr)_6.5rem] overflow-hidden bg-ink text-paper md:mx-0 md:mt-0 lg:block lg:min-h-78"
      data-testid="ad-card"
    >
      {ad.imageUrl && (
        <div className="order-2 h-full w-26 opacity-85 lg:absolute lg:top-0 lg:right-0 lg:w-[40%]">
          <TreatedImage src={ad.imageUrl} alt={ad.imageAlt} />
        </div>
      )}
      <a
        href={ad.linkUrl}
        target="_blank"
        rel="sponsored noopener noreferrer"
        className="relative flex flex-col gap-2.5 p-4 text-paper no-underline lg:h-full lg:w-60 lg:gap-3 lg:px-5.5 lg:pt-5.5 lg:pb-5"
        data-testid="ad-link"
      >
        <ContentLabel variant="ad">{t('label.ad')}</ContentLabel>
        <strong className="text-2xl font-black lg:text-4xl decoration-accent decoration-3 underline-offset-4 hover:underline">
          {ad.headline}
        </strong>
        <span aria-hidden="true" className="hidden h-1.25 w-10 bg-accent lg:block" />
        <span className="text-meta font-bold lg:mt-auto lg:text-base" data-testid="ad-sponsor">
          {ad.sponsorName}
        </span>
      </a>
    </aside>
  );
}
