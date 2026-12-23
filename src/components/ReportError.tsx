import { CONTACT_EMAIL } from '../app/contact';
import type { Article } from '../domain/article';
import { useT } from '../i18n/language';

/**
 * The way to say that something in an article is wrong: an e-mail with the article filled in
 * (corrections FR1.1, FR1.2). The address is also text, for readers without an e-mail program
 * (corrections FR1.3). Nothing about the reader is stored by the site (corrections NFR1).
 */
export function ReportError({ article }: { article: Pick<Article, 'headline' | 'slug'> }) {
  const t = useT();
  const { headline, slug } = article;
  const url = `${window.location.origin}/articles/${slug}`;
  const subject = t('report.subject', { headline });
  // Line breaks in a mailto address are CRLF (RFC 6068).
  const body = [t('report.article', { headline }), url, '', t('report.question'), ''].join('\r\n');
  return (
    <div className="mx-auto max-w-reading px-4 pb-10 md:px-0" data-testid="report-error">
      <p className="m-0 border-t-2 border-border-soft pt-6 text-base font-medium wrap-anywhere">
        {t('report.intro')}{' '}
        <a
          href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}
          className="font-extrabold underline decoration-accent decoration-2 underline-offset-3"
          data-testid="report-error-link"
        >
          {t('report.link')}
        </a>
        {'. '}
        {t('report.address', { email: CONTACT_EMAIL })}
      </p>
    </div>
  );
}
