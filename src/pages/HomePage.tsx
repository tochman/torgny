import { Link } from 'react-router-dom';
import { StatusMessage } from '../components/StatusMessage';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useArticleList } from '../resources/useArticle';

/** Minimal start page: a list of published articles (FR1.1, open question resolved as proposed). */
export function HomePage() {
  useDocumentMeta({
    title: 'Torgny – politik, idéer och debatt',
    lang: 'sv',
    description: 'Torgny – politik, idéer och debatt för Sverige och Europa.',
  });
  const resource = useArticleList();

  return (
    <div className="content">
      <h1 className="page-title">Senaste artiklarna</h1>
      {resource.state === 'loading' && (
        <StatusMessage kind="loading">Laddar artiklar…</StatusMessage>
      )}
      {resource.state === 'error' && (
        <StatusMessage kind="error">
          <p>Artiklarna kunde inte hämtas.</p>
          <button type="button" onClick={resource.reload} data-testid="retry-button">
            Försök igen
          </button>
        </StatusMessage>
      )}
      {resource.state === 'ready' &&
        (resource.data.length === 0 ? (
          <p>Inga publicerade artiklar ännu.</p>
        ) : (
          <ul className="article-list" data-testid="article-list">
            {resource.data.map((article) => (
              <li key={article.slug} className="article-list__item" lang={article.language}>
                <Link
                  className="article-list__link"
                  to={`/articles/${article.slug}`}
                  data-testid="article-list-link"
                >
                  {article.headline}
                </Link>
                {article.standfirst && (
                  <p className="article-list__standfirst">{article.standfirst}</p>
                )}
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
}
