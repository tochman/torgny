import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeArticle } from '../test/factories';
import { ArticleView } from './ArticleView';

describe('ArticleView', () => {
  it('renders headline, standfirst, byline, date, topic and body (FR1.2)', () => {
    render(<ArticleView article={makeArticle()} />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Europa behöver en gemensam energipolitik',
    );
    expect(screen.getByTestId('article-standfirst')).toHaveTextContent(
      'När priserna skenar visar sig splittringen.',
    );
    expect(screen.getByTestId('article-byline')).toHaveTextContent('Av Torgnys redaktion');
    const date = screen.getByTestId('article-date');
    expect(date).toHaveAttribute('datetime', '2026-12-01T07:00:00Z');
    expect(date).toHaveTextContent('1 december 2026');
    expect(screen.getByTestId('article-topic')).toHaveTextContent('Europa');
    const body = screen.getByTestId('article-body');
    expect(body.querySelectorAll('p')).toHaveLength(2);
    expect(body).toHaveTextContent('Första stycket.');
    expect(screen.getByTestId('article-lead-image')).toHaveAttribute(
      'src',
      'https://example.org/europa.jpg',
    );
  });

  it('labels the article as editorial in the article language (FR1.3)', () => {
    const { rerender } = render(<ArticleView article={makeArticle()} />);
    expect(screen.getByTestId('origin-label')).toHaveTextContent('Ledare');
    expect(screen.getByTestId('origin-label')).toHaveAttribute('data-origin', 'editorial');

    rerender(<ArticleView article={makeArticle({ language: 'en' })} />);
    expect(screen.getByTestId('origin-label')).toHaveTextContent('Editorial');
  });

  it('omits standfirst, topic and lead image when they are absent (FR1.5)', () => {
    const article = makeArticle({ language: 'en' });
    delete article.standfirst;
    delete article.topic;
    delete article.leadImageUrl;

    const { container } = render(<ArticleView article={article} />);

    expect(screen.queryByTestId('article-standfirst')).not.toBeInTheDocument();
    expect(screen.queryByTestId('article-topic')).not.toBeInTheDocument();
    expect(screen.queryByTestId('article-lead-image')).not.toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
    // No empty placeholder elements anywhere in the article.
    const empty = [...container.querySelectorAll('article *')].filter(
      (element) => element.children.length === 0 && element.textContent?.trim() === '',
    );
    expect(empty).toEqual([]);
    expect(screen.getByTestId('article-byline')).toHaveTextContent('By Torgnys redaktion');
  });

  it('sets the lang attribute on the article element (FR1.4)', () => {
    render(<ArticleView article={makeArticle({ language: 'en' })} />);
    expect(screen.getByTestId('article')).toHaveAttribute('lang', 'en');
  });
});
