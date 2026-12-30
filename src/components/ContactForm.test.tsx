import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LANGUAGE_STORAGE_KEY } from '../i18n/language';
import type { ContactResult, sendContactMessage } from '../resources/contactResource';
import { renderWithProviders } from '../test/render';
import { ContactForm } from './ContactForm';

const send = vi.hoisted(() => vi.fn());
vi.mock('../resources/contactResource', () => ({ sendContactMessage: send }));
const sent = send as ReturnType<typeof vi.fn<typeof sendContactMessage>>;

// The approved texts, written out again so that a change to them is noticed.
const APPROVED = {
  sv: {
    labels: ['Vad gäller det?', 'Meddelande', 'Namn (frivilligt)', 'E-postadress (frivilligt)'],
    noAnswer: 'Utan adress kan vi inte svara dig.',
    // Each reason, with the help text that some of them have.
    reasons: [
      ['Välj', ''],
      ['Allmän fråga', ''],
      ['Nyhetstips', ''],
      [
        'Fel i en artikel',
        'Det enklaste är länken under artikeln. Skriv annars vilken artikel det gäller.',
      ],
      ['Dina personuppgifter', ''],
      ['Klagomål', 'Om du är missnöjd med något vi har gjort eller beslutat.'],
      ['Olagligt innehåll', 'Skriv sidans adress och varför du anser att innehållet är olagligt.'],
    ],
    notice:
      'Vi kan inte lova källskydd eller anonymitet. Skicka inte känsliga uppgifter. Läs mer i vår integritetspolicy.',
    policy: 'integritetspolicy',
    send: 'Skicka',
    sending: 'Skickar …',
    done: 'Tack! Vi har fått ditt meddelande.',
    noReason: 'Välj vad det gäller.',
    noMessage: 'Skriv ett meddelande.',
    messageTooLong: 'Meddelandet får vara högst 5 000 tecken.',
    nameTooLong: 'Namnet får vara högst 100 tecken.',
    wrongEmail: 'Skriv en giltig e-postadress, eller lämna fältet tomt.',
    failed:
      'Det gick inte att skicka meddelandet. Försök igen, eller mejla torgny-magasin@auctum.se.',
    limit:
      'Vi har fått ovanligt många meddelanden och kan inte ta emot fler just nu. Mejla torgny-magasin@auctum.se i stället.',
  },
  en: {
    labels: ['What is it about?', 'Message', 'Name (optional)', 'E-mail address (optional)'],
    noAnswer: 'We cannot answer you without an address.',
    reasons: [
      ['Choose', ''],
      ['General question', ''],
      ['News tip', ''],
      [
        'Error in an article',
        'The easiest way is the link below the article. Otherwise, tell us which article it is.',
      ],
      ['Your personal data', ''],
      ['Complaint', 'If you are unhappy with something we have done or decided.'],
      ['Illegal content', "Tell us the page's address and why you believe the content is illegal."],
    ],
    notice:
      'We cannot promise source protection or anonymity. Please do not send sensitive details. Read more in our privacy policy.',
    policy: 'privacy policy',
    send: 'Send',
    sending: 'Sending …',
    done: 'Thank you! We have received your message.',
    noReason: 'Choose what it is about.',
    noMessage: 'Write a message.',
    messageTooLong: 'The message can be at most 5,000 characters.',
    nameTooLong: 'The name can be at most 100 characters.',
    wrongEmail: 'Enter a valid e-mail address, or leave the field empty.',
    failed: 'Your message could not be sent. Try again, or e-mail torgny-magasin@auctum.se.',
    limit:
      'We have received unusually many messages and cannot accept more right now. Please e-mail torgny-magasin@auctum.se instead.',
  },
};

const field = (name: string) => screen.getByTestId(`contact-${name}`);
const press = () => userEvent.click(field('submit'));
const hiddenField = () =>
  field('form').querySelector<HTMLInputElement>('input[name="website"]') as HTMLInputElement;
async function paste(name: string, text: string) {
  await userEvent.clear(field(name));
  await userEvent.click(field(name));
  await userEvent.paste(text);
}

afterEach(() => vi.restoreAllMocks());

describe.each(['sv', 'en'] as const)('ContactForm in %s (US-1013)', (language) => {
  const approved = APPROVED[language];
  const reasons = ['', 'question', 'tip', 'error', 'privacy', 'complaint', 'illegal'];

  beforeEach(() => {
    sent.mockReset().mockResolvedValue('received');
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    renderWithProviders(<ContactForm />);
  });

  it('has the approved fields, reasons and texts, with nothing chosen (FR1.1, FR1.2, FR1.3, FR1.5)', async () => {
    const form = field('form');
    expect([...form.querySelectorAll('label')].map((label) => label.textContent)).toEqual(
      approved.labels,
    );
    const [reason, message, name, email] = approved.labels.map((label) =>
      screen.getByLabelText(label),
    );
    expect(reason).toHaveValue('');
    expect(reason).toBeRequired();
    expect(message).toBeRequired();
    expect(name).not.toBeRequired();
    expect(name).toHaveAttribute('autocomplete', 'name');
    expect(email).not.toBeRequired();
    expect(email).toHaveAttribute('autocomplete', 'email');
    expect(email).toHaveAccessibleDescription(approved.noAnswer);

    expect(
      within(reason as HTMLElement)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(approved.reasons.map(([label]) => label));
    for (const [index, [, help]] of approved.reasons.entries()) {
      await userEvent.selectOptions(reason as HTMLElement, reasons[index] ?? '');
      expect(reason).toHaveAccessibleDescription(help);
    }

    expect([...form.querySelectorAll('p')].map((text) => text.textContent)).toEqual([
      approved.notice,
    ]);
    expect(screen.getByRole('link', { name: approved.policy })).toHaveAttribute(
      'href',
      '/integritetspolicy',
    );
    expect(screen.getByRole('button', { name: approved.send })).toBeEnabled();
  });

  it('explains each wrong field, and goes to the first of them (FR2.2)', async () => {
    await paste('name', 'x'.repeat(101));
    await paste('email', 'anna@');
    await press();
    expect(field('reason')).toHaveFocus();
    expect(field('reason')).toHaveAccessibleDescription(approved.noReason);
    expect(field('message')).toHaveAccessibleDescription(approved.noMessage);
    expect(field('name')).toHaveAccessibleDescription(approved.nameTooLong);
    expect(field('email')).toHaveAccessibleDescription(
      `${approved.wrongEmail} ${approved.noAnswer}`,
    );
    for (const name of ['reason', 'message', 'name', 'email']) expect(field(name)).toBeInvalid();

    await userEvent.selectOptions(field('reason'), 'tip');
    await paste('message', 'x'.repeat(5_001));
    await userEvent.clear(field('email'));
    await press();
    expect(field('message')).toHaveFocus();
    expect(field('message')).toHaveAccessibleDescription(approved.messageTooLong);
    expect(field('reason')).toBeValid();
    expect(field('email')).toBeValid();
    expect(sent).not.toHaveBeenCalled();
  });

  it('sends once, says so meanwhile, and then confirms it in place of the form (FR2.1, FR2.4)', async () => {
    let answer: (result: ContactResult) => void = () => undefined;
    sent.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    await userEvent.selectOptions(field('reason'), 'tip');
    await paste('message', ' Hej! ');
    await press();
    await press();
    expect(screen.getByRole('button', { name: approved.sending })).toHaveFocus();
    expect(screen.getByRole('button', { name: approved.sending })).toBeEnabled();
    expect(sent).toHaveBeenCalledExactlyOnceWith(
      { reason: 'tip', message: 'Hej!', name: null, email: null, language },
      { website: '', elapsed: expect.any(Number) as number },
    );

    await act(async () => answer('received'));
    expect(screen.getByRole('status')).toHaveTextContent(approved.done);
    expect(screen.getByRole('status')).toHaveFocus();
    expect(screen.queryByTestId('contact-form')).not.toBeInTheDocument();
  });

  it.each(['failed', 'limit'] as const)(
    'keeps what was written and says what to do: %s (FR2.3)',
    async (result) => {
      sent.mockResolvedValueOnce(result);
      await userEvent.selectOptions(field('reason'), 'complaint');
      await paste('message', 'Hej!');
      await paste('name', 'Anna Ek');
      await paste('email', 'anna@example.se');
      await press();
      expect(screen.getByRole('alert')).toHaveTextContent(approved[result]);
      expect(field('reason')).toHaveValue('complaint');
      expect(field('message')).toHaveValue('Hej!');
      expect(field('name')).toHaveValue('Anna Ek');
      expect(field('email')).toHaveValue('anna@example.se');
      expect(field('submit')).toHaveFocus();

      await press();
      expect(screen.getByRole('status')).toHaveTextContent(approved.done);
    },
  );
});

describe('ContactForm and robots (US-1013 FR4.1)', () => {
  beforeEach(() => {
    sent.mockReset().mockResolvedValue('received');
    renderWithProviders(<ContactForm />);
  });

  it('sends the time since it was shown, and what a robot wrote in the field that nobody reaches', async () => {
    const shown = performance.now();
    await userEvent.selectOptions(field('reason'), 'tip');
    await paste('message', 'Hej!');
    expect(hiddenField().closest('[aria-hidden="true"]')).toHaveClass('sr-only');
    expect(hiddenField()).toHaveAttribute('tabindex', '-1');
    expect(hiddenField()).toHaveAttribute('autocomplete', 'off');
    hiddenField().value = 'https://example.com';
    vi.spyOn(performance, 'now').mockReturnValue(shown + 60_000);
    sent.mockResolvedValueOnce('failed');
    await press();
    const [, check] = sent.mock.calls[0] ?? [];
    expect(check?.website).toBe('https://example.com');
    expect(check?.elapsed).toBeGreaterThanOrEqual(60_000);
    expect(check?.elapsed).toBeLessThan(65_000);

    // A person whose browser had filled it in gets through the next time.
    await press();
    expect(sent.mock.calls[1]?.[1].website).toBe('');
    expect(field('done')).toBeInTheDocument();
  });

  it('says how to reach Torgny when a text has characters that cannot be saved (FR2.3)', async () => {
    await userEvent.selectOptions(field('reason'), 'tip');
    await paste('message', 'He\u0001j');
    await press();
    expect(field('message')).toHaveAccessibleDescription(APPROVED.sv.failed);
    expect(sent).not.toHaveBeenCalled();
  });
});
