// What the function `mail` asks the database for. The service role may run these functions and nobody else may
// (supabase/migrations/20261231130000_after_the_decision.sql).
import type { DatabaseClient } from './feedRepository.ts';
import type { MailRepository } from './mailHandler.ts';
import type { TextMail } from './textMail.ts';

type Row = Pick<TextMail, 'id' | 'kind' | 'language' | 'recipient' | 'headline'> & {
  text_id: string;
  contributor_name: string | null;
  publish_at: string | null;
  article_address: string | null;
};

export function createMailRepository(client: DatabaseClient): MailRepository {
  const call = async (name: string, values?: Record<string, unknown>): Promise<unknown> => {
    const { data, error } = await client.rpc(name, values);
    // Only the code: the database's own message can hold a whole row.
    if (error) throw new Error(`database error ${error.code || 'without a code'}`);
    return data;
  };

  return {
    async next() {
      const row = (await call('mail_next')) as Row | null;
      return (
        row && {
          id: row.id,
          kind: row.kind,
          textId: row.text_id,
          language: row.language,
          recipient: row.recipient,
          headline: row.headline,
          contributorName: row.contributor_name,
          publishAt: row.publish_at,
          articleAddress: row.article_address,
        }
      );
    },
    async result(id, failure) {
      await call('mail_result', { p_id: id, p_failure: failure });
    },
    async waiting() {
      return (await call('mail_waiting')) === true;
    },
  };
}
