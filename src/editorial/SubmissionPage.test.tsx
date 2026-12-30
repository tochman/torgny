import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { answered, failed, renderAsEditor } from '../test/editorialRender';

const resource = vi.hoisted(() => ({ getSubmission: vi.fn() }));
vi.mock('../resources/accessResource', () => resource);
const { SubmissionPage } = await import('./SubmissionPage');

const submission = {
  contributorName: 'Nils Prov',
  submittedAt: '2026-12-29T09:12:00+00:00',
  language: 'en',
  headline: 'Why the village matters',
  standfirst: 'In short.',
  body: 'An **important** word.\n\n<script>alert(1)</script>',
  suggestedFormat: 'column',
  suggestedSection: 'eu',
};

describe('one submitted text (US4.1)', () => {
  beforeEach(() => vi.resetAllMocks());

  it('shows the whole text to read, in its own language, with nothing to change', async () => {
    resource.getSubmission.mockImplementation(() => answered(submission));
    renderAsEditor(<SubmissionPage id="t-1" />);
    const read = await screen.findByTestId('text-to-read');
    expect(read).toHaveAttribute('lang', 'en');
    expect(read).toHaveTextContent('Why the village matters');
    expect(read).toHaveTextContent('In short.');
    expect(screen.getByText('important').tagName).toBe('STRONG');
    expect(resource.getSubmission).toHaveBeenCalledWith('t-1');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows what somebody else wrote as text, never as code', async () => {
    resource.getSubmission.mockImplementation(() => answered(submission));
    renderAsEditor(<SubmissionPage id="t-1" />);
    const read = await screen.findByTestId('text-to-read');
    expect(read.querySelector('script')).toBeNull();
    expect(read).toHaveTextContent('<script>alert(1)</script>');
  });

  it('says who wrote it, and what they suggest', async () => {
    resource.getSubmission.mockImplementation(() => answered(submission));
    renderAsEditor(<SubmissionPage id="t-1" />);
    const about = await screen.findByTestId('submission-about');
    expect(about).toHaveTextContent('Nils Prov');
    expect(about).toHaveTextContent('Engelska');
    expect(about).toHaveTextContent(/Föreslaget format: \S+/);
    expect(about).toHaveTextContent('Föreslagen sektion: EU');
  });

  it('leaves out what was not suggested', async () => {
    resource.getSubmission.mockImplementation(() =>
      answered({ ...submission, suggestedFormat: '', suggestedSection: '' }),
    );
    renderAsEditor(<SubmissionPage id="t-1" />);
    expect(await screen.findByTestId('submission-about')).not.toHaveTextContent('Föresl');
  });

  it('says so when the text does not wait any more', async () => {
    resource.getSubmission.mockImplementation(() => answered(null));
    renderAsEditor(<SubmissionPage id="t-1" />);
    expect(await screen.findByTestId('submission-gone')).toHaveTextContent(
      'Texten väntar inte längre.',
    );
    expect(screen.getByTestId('to-inbox')).toHaveAttribute('href', '/redaktion/inkommet');
  });

  it('offers another try when it cannot be loaded', async () => {
    resource.getSubmission.mockImplementationOnce(() => failed('network'));
    resource.getSubmission.mockImplementation(() => answered(submission));
    renderAsEditor(<SubmissionPage id="t-1" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Försök igen' }));
    expect(await screen.findByTestId('text-to-read')).toBeInTheDocument();
  });
});
