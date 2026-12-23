import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CONTACT_EMAIL } from '../app/contact';
import { LANGUAGE_STORAGE_KEY } from '../i18n/language';
import { renderWithProviders } from '../test/render';
import { ReportError } from './ReportError';

const article = { headline: 'Räntor & skatter: 100 % fel?', slug: 'rantor-skatter' };
const link = () => screen.getByTestId('report-error-link').getAttribute('href') ?? '';

describe('ReportError (corrections FR1)', () => {
  afterEach(() => window.localStorage.clear());

  it('opens an e-mail with the headline and address of the article, whatever signs they have (FR1.2)', () => {
    renderWithProviders(<ReportError article={article} />);
    expect(screen.getByRole('link', { name: 'Anmäl felet till redaktionen' })).toBeInTheDocument();
    // "&", "%", "?" and spaces in the headline must not end the subject or become "+".
    expect(link()).toMatch(/^mailto:[^?]+\?subject=[^&?+\s]+&body=[^&?+\s]+$/);
    const mail = new URL(link());
    expect(mail.pathname).toBe(CONTACT_EMAIL);
    expect(mail.searchParams.get('subject')).toBe('Fel i artikeln: Räntor & skatter: 100 % fel?');
    expect(mail.searchParams.get('body')).toBe(
      [
        'Artikel: Räntor & skatter: 100 % fel?',
        `${window.location.origin}/articles/rantor-skatter`,
        '',
        'Vad är fel?',
        '',
      ].join('\r\n'),
    );
  });

  it('is in the language of the site, with the address as text (FR1.1, FR1.3)', () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    renderWithProviders(<ReportError article={article} />);
    expect(screen.getByTestId('report-error')).toHaveTextContent(
      `Have you found an error in this article? Report it to the editors. The link opens an e-mail. You can also write to ${CONTACT_EMAIL}.`,
    );
    expect(new URL(link()).searchParams.get('subject')).toMatch(/^Error in the article: /);
  });
});
