// What the function `contact` asks the database for. The service role may run these functions and
// nobody else may (supabase/migrations/20261230090000_contact_messages.sql).
import type { ContactRepository, SavedMessage } from './contactHandler.ts';
import type { ContactMessage } from './contactMessage.ts';
import type { DatabaseClient } from './feedRepository.ts';

type Row = ContactMessage & { id: string; received_at: string };

const toSaved = ({ received_at: receivedAt, ...message }: Row): SavedMessage => ({
  ...message,
  receivedAt,
});

export function createContactRepository(client: DatabaseClient): ContactRepository {
  const call = async (name: string, values?: Record<string, unknown>): Promise<unknown> => {
    const { data, error } = await client.rpc(name, values);
    // Only the code: the database's own message can hold a whole message (NFR2).
    if (error) throw new Error(`database error ${error.code || 'without a code'}`);
    return data;
  };

  return {
    async save({ reason, message, name, email, language }) {
      const row = (await call('contact_save', {
        p_reason: reason,
        p_message: message,
        p_name: name,
        p_email: email,
        p_language: language,
      })) as { outcome: 'saved'; message: Row } | { outcome: 'repeated' | 'limit' };
      return row.outcome === 'saved'
        ? { outcome: 'saved', message: toSaved(row.message) }
        : { outcome: row.outcome };
    },
    async due() {
      return ((await call('contact_due')) as Row[]).map(toSaved);
    },
    async result(id, failure) {
      await call('contact_result', { p_id: id, p_failure: failure });
    },
    async waiting() {
      return (await call('contact_waiting')) === true;
    },
  };
}
