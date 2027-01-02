import { StrictMode } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePublicPage } from '../hooks/usePublicPage';
import { LanguageProvider } from '../i18n/LanguageProvider';
import { LANGUAGE_STORAGE_KEY } from '../i18n/language';
import {
  QUESTION_VERSION,
  STATISTICS_STORAGE_KEY,
  readStatisticsChoice,
} from '../lib/statisticsChoice';
import { Layout } from './Layout';

// The approved words (refined-mockups/mockups.md), written out again so that a change is noticed.
const WORDS = {
  sv: {
    question: 'Får vi räkna ditt besök?',
    text: 'Med Google Analytics ser vi vad som läses på Torgny. Säger du ja får Google veta vilka sidor du öppnar, om du läser klart och vilka webbplatser du går vidare till, och kakor sparas i din webbläsare i högst 12 månader. Allt fungerar lika bra om du säger nej.',
    more: 'Läs mer i integritetspolicyn',
    buttons: ['Nej', 'Ja'],
    footer: 'Kakor och statistik',
  },
  en: {
    question: 'May we count your visit?',
    text: 'Google Analytics shows us what is read on Torgny. If you say yes, Google learns which pages you open, whether you read to the end and which websites you go on to, and cookies are kept in your browser for up to 12 months. Everything works just as well if you say no.',
    more: 'Read more in the privacy policy',
    buttons: ['No', 'Yes'],
    footer: 'Cookies and statistics',
  },
};

function Page() {
  usePublicPage({ title: 'EU – Torgny', canonicalUrl: 'https://torgny.example/eu' });
  return (
    <>
      <h1>EU</h1>
      <a href="https://news.example.org/a?b=c" onClick={(event) => event.preventDefault()}>
        Vidare
      </a>
      <Link to="/redaktion">Verktyget</Link>
    </>
  );
}

const renderSite = () =>
  render(
    <StrictMode>
      <LanguageProvider>
        <MemoryRouter initialEntries={['/eu']}>
          <Routes>
            <Route element={<Layout />}>
              <Route path="*" element={<Page />} />
            </Route>
            <Route path="/redaktion" element={<p>Verktyget är öppet</p>} />
          </Routes>
        </MemoryRouter>
      </LanguageProvider>
    </StrictMode>,
  );

const question = () => screen.queryByTestId('statistics-question');
const sentEvents = () =>
  (window.dataLayer ?? [])
    .map((entry) => [...(entry as IArguments)])
    .filter(([command]) => command === 'event')
    .map(([, name]) => name as string);
const save = (answer: 'yes' | 'no', date = '2027-01-02T12:00:00Z') =>
  window.localStorage.setItem(
    STATISTICS_STORAGE_KEY,
    JSON.stringify({ answer, date, version: QUESTION_VERSION }),
  );

describe('the question about statistics', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_GA_MEASUREMENT_ID', 'G-TEST');
    vi.stubGlobal('scrollTo', vi.fn());
    vi.useFakeTimers({ now: new Date('2027-01-10T12:00:00Z'), toFake: ['Date'] });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    delete window.dataLayer;
  });

  it.each(['sv', 'en'] as const)(
    'has the approved words, a link to the policy and two equal buttons in %s (FR1.1, FR1.2)',
    (language) => {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
      renderSite();
      const words = WORDS[language];
      const region = screen.getByRole('region', { name: words.question });
      expect(region).toHaveTextContent(words.text);
      expect(within(region).getByRole('link', { name: words.more })).toHaveAttribute(
        'href',
        '/integritetspolicy',
      );
      const buttons = within(region).getAllByRole('button');
      expect(buttons.map((button) => button.textContent)).toEqual(words.buttons);
      expect(buttons[0]?.className).toBe(buttons[1]?.className);
      for (const button of buttons) expect(button).not.toHaveAttribute('aria-pressed');
      expect(screen.getByTestId('footer-statistics')).toHaveTextContent(words.footer);
      // Early in the page's order, but it takes no focus and stops nothing (FR1.3).
      expect(screen.getByTestId('skip-link').compareDocumentPosition(region)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
      expect(region.compareDocumentPosition(screen.getByRole('banner'))).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
      expect(document.body).toHaveFocus();
      expect(window.dataLayer).toBeUndefined();
    },
  );

  it('is told to a screen reader after a moment, without moving focus (NFR3)', () => {
    vi.useFakeTimers({ now: new Date('2027-01-10T12:00:00Z') });
    renderSite();
    const status = screen.getByTestId('statistics-status');
    expect(status).toBeEmptyDOMElement();
    act(() => vi.advanceTimersByTime(1000));
    expect(status).toHaveTextContent(WORDS.sv.question);
    expect(document.body).toHaveFocus();
  });

  it('saves a no, goes away, and nothing is measured (FR2.1, FR4.1)', async () => {
    renderSite();
    await userEvent.click(screen.getByRole('button', { name: 'Nej' }));
    expect(question()).not.toBeInTheDocument();
    expect(readStatisticsChoice()?.answer).toBe('no');
    expect(screen.getByTestId('statistics-status')).toHaveTextContent('Ditt besök räknas inte.');
    expect(screen.getByRole('main')).toHaveFocus();
    await userEvent.click(screen.getByText('Vidare'));
    expect(window.dataLayer).toBeUndefined();
  });

  it('counts the open page once after a yes, and links to other sites, until the tool is opened (FR3.1, FR3.3, FR4.3)', async () => {
    renderSite();
    await userEvent.click(screen.getByRole('button', { name: 'Ja' }));
    expect(screen.getByTestId('statistics-status')).toHaveTextContent('Ditt besök räknas.');
    expect(sentEvents()).toEqual(['page_view']);

    const link = screen.getByText('Vidare');
    await userEvent.click(link);
    fireEvent(link, new MouseEvent('auxclick', { bubbles: true, button: 1 }));
    // The right button opens a menu, and not the link.
    fireEvent(link, new MouseEvent('auxclick', { bubbles: true, button: 2 }));
    expect(sentEvents()).toEqual(['page_view', 'outbound_click', 'outbound_click']);

    await userEvent.click(screen.getByText('Verktyget'));
    expect(screen.getByText('Verktyget är öppet')).toBeInTheDocument();
    expect(question()).not.toBeInTheDocument();
    expect((window as unknown as Record<string, unknown>)['ga-disable-G-TEST']).toBe(true);
  });

  it('opens again from the footer with the choice, and closes without a change (FR2.2)', async () => {
    save('yes');
    renderSite();
    expect(question()).not.toBeInTheDocument();
    const footer = screen.getByTestId('footer-statistics');
    for (const close of [
      () => userEvent.click(screen.getByRole('button', { name: 'Stäng' })),
      () => userEvent.keyboard('{Escape}'),
    ]) {
      await userEvent.click(footer);
      expect(screen.getByRole('heading', { name: WORDS.sv.question })).toHaveFocus();
      expect(question()).toHaveTextContent(
        'Du sa ja den 2 januari 2027. Ändrar du till nej slutar vi räkna och tar bort kakorna. Det som redan har skickats finns kvar hos Google. Läs mer i integritetspolicyn',
      );
      expect(screen.getByRole('button', { name: 'Ja' })).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByRole('button', { name: 'Nej' })).toHaveAttribute('aria-pressed', 'false');
      expect(screen.getByTestId('statistics-yes')).toHaveTextContent('✓');
      await close();
      expect(question()).not.toBeInTheDocument();
      expect(footer).toHaveFocus();
      expect(readStatisticsChoice()?.answer).toBe('yes');
    }
  });

  it('changes a yes to a no with one press, and deletes the cookies (FR2.2, FR2.3)', async () => {
    save('yes');
    document.cookie = '_ga=GA1.1.1.1; path=/';
    renderSite();
    await userEvent.click(screen.getByTestId('footer-statistics'));
    expect(document.cookie).toContain('_ga=');
    await userEvent.click(screen.getByRole('button', { name: 'Nej' }));
    expect(question()).not.toBeInTheDocument();
    expect(screen.getByTestId('footer-statistics')).toHaveFocus();
    expect(document.cookie).toBe('');
    await userEvent.click(screen.getByTestId('footer-statistics'));
    expect(question()).toHaveTextContent(`Du sa nej den 10 januari 2027. ${WORDS.sv.text}`);
  });

  it('cannot be closed without an answer the first time', async () => {
    renderSite();
    await userEvent.click(screen.getByTestId('footer-statistics'));
    expect(screen.queryByTestId('statistics-close')).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(question()).toBeInTheDocument();
  });

  it('goes away, and stops measuring, when another tab answers (FR2.3)', () => {
    save('yes');
    renderSite();
    act(() => {
      save('no', '2027-01-09T12:00:00Z');
      window.dispatchEvent(new StorageEvent('storage', { key: STATISTICS_STORAGE_KEY }));
    });
    expect(question()).not.toBeInTheDocument();
    expect((window as unknown as Record<string, unknown>)['ga-disable-G-TEST']).toBe(true);
  });

  it('is not there, nor the link in the footer, in a build without an ID (NFR5)', () => {
    vi.stubEnv('VITE_GA_MEASUREMENT_ID', '');
    renderSite();
    expect(question()).not.toBeInTheDocument();
    expect(screen.queryByTestId('footer-statistics')).not.toBeInTheDocument();
  });
});
