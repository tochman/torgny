import { describe, expect, it, vi } from 'vitest';
import type { ContactMessage } from './contactMessage';
import { createContactRepository } from './contactRepository';
import type { DatabaseClient } from './feedRepository';

const MESSAGE: ContactMessage = {
  reason: 'tip',
  message: 'Hej',
  name: null,
  email: 'anna@example.se',
  language: 'sv',
};
// As editorial.contact_json gives it.
const ROW = { ...MESSAGE, id: 'id-1', received_at: '2026-12-30T10:00:00+00:00' };
const SAVED = { ...MESSAGE, id: 'id-1', receivedAt: '2026-12-30T10:00:00+00:00' };

function answering(data: unknown) {
  const rpc = vi.fn<DatabaseClient['rpc']>(async () => ({ data, error: null }));
  return { rpc, repository: createContactRepository({ rpc }) };
}

describe('contactRepository (US-1013)', () => {
  it('saves a message, and says when it was not saved (FR2.4, FR4.2)', async () => {
    const { rpc, repository } = answering({ outcome: 'saved', message: ROW });
    expect(await repository.save(MESSAGE)).toEqual({ outcome: 'saved', message: SAVED });
    expect(rpc).toHaveBeenCalledExactlyOnceWith('contact_save', {
      p_reason: 'tip',
      p_message: 'Hej',
      p_name: null,
      p_email: 'anna@example.se',
      p_language: 'sv',
    });
    for (const outcome of ['repeated', 'limit']) {
      expect(await answering({ outcome }).repository.save(MESSAGE)).toEqual({ outcome });
    }
  });

  it('takes what is due, records how it went, and asks what waits (FR3.4, FR3.5)', async () => {
    expect(await answering([ROW]).repository.due()).toEqual([SAVED]);
    const { rpc, repository } = answering(null);
    await repository.result('id-1', 'http_500');
    expect(rpc).toHaveBeenCalledExactlyOnceWith('contact_result', {
      p_id: 'id-1',
      p_failure: 'http_500',
    });
    expect(await answering(true).repository.waiting()).toBe(true);
    expect(await answering(false).repository.waiting()).toBe(false);
  });

  it('gives only the code of an error, never what the database says (NFR2)', async () => {
    const error = { code: '22023', message: 'Failing row contains (Hej)' };
    const repository = createContactRepository({ rpc: async () => ({ data: null, error }) });
    await expect(repository.save(MESSAGE)).rejects.toThrow(/^database error 22023$/);
  });
});
