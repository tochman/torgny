import { describe, expect, it, vi } from 'vitest';
import type { DatabaseClient } from './feedRepository';
import { createMailRepository } from './mailRepository';

function answering(data: unknown) {
  const rpc = vi.fn<DatabaseClient['rpc']>(async () => ({ data, error: null }));
  return { rpc, repository: createMailRepository({ rpc }) };
}

describe('mailRepository (US-0201)', () => {
  it('takes the next e-mail, or none', async () => {
    const { rpc, repository } = answering({
      id: 'id-1',
      kind: 'published',
      text_id: 'text-1',
      language: 'en',
      recipient: 'karin@example.org',
      headline: 'The village',
      contributor_name: null,
      publish_at: null,
      article_address: '/articles/the-village',
    });
    expect(await repository.next()).toEqual({
      id: 'id-1',
      kind: 'published',
      textId: 'text-1',
      language: 'en',
      recipient: 'karin@example.org',
      headline: 'The village',
      contributorName: null,
      publishAt: null,
      articleAddress: '/articles/the-village',
    });
    expect(rpc).toHaveBeenCalledExactlyOnceWith('mail_next', undefined);
    expect(await answering(null).repository.next()).toBeNull();
  });

  it('records how it went, and asks what waits', async () => {
    const { rpc, repository } = answering(null);
    await repository.result('id-1', 'http_500');
    await repository.result('id-2', null);
    expect(rpc.mock.calls).toEqual([
      ['mail_result', { p_id: 'id-1', p_failure: 'http_500' }],
      ['mail_result', { p_id: 'id-2', p_failure: null }],
    ]);
    expect(await answering(true).repository.waiting()).toBe(true);
    expect(await answering(false).repository.waiting()).toBe(false);
  });

  it('gives only the code of an error, never what the database says (NFR4.19)', async () => {
    const error = { code: '23514', message: 'Failing row contains (karin@example.org)' };
    const repository = createMailRepository({ rpc: async () => ({ data: null, error }) });
    await expect(repository.next()).rejects.toThrow(/^database error 23514$/);
  });
});
