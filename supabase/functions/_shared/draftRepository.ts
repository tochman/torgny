// What the function `write-draft` asks the database for. The service role may run these functions and
// nobody else may (supabase/migrations/20261219090000_perspective_drafts.sql and
// 20261222090000_party_attitudes.sql).
import type { DraftRepository, Material, Refusal } from './draftHandler.ts';
import type { FeedAnalysis } from './feedFormat.ts';
import type { DatabaseClient } from './feedRepository.ts';

export function createDraftRepository(client: DatabaseClient): DraftRepository {
  const call = async (name: string, values: Record<string, unknown>): Promise<unknown> => {
    const { data, error } = await client.rpc(name, values);
    // Only the code: the database's own message can hold a whole text (NFR3).
    if (error) throw new Error(`database error ${error.code || 'without a code'}`);
    return data;
  };

  return {
    async material(editor, { analysisId, version, language }) {
      const row = (await call('draft_material', {
        p_editor: editor,
        p_analysis: analysisId,
        p_version: version,
        p_language: language,
      })) as
        | { outcome: Refusal }
        | {
            outcome: 'ready';
            source_name: string;
            content: FeedAnalysis;
            attitudes?: Material['attitudes'];
          };
      if (row.outcome !== 'ready') return row;
      const { source_name: sourceName, content, attitudes = null } = row;
      return { outcome: 'ready', sourceName, content, attitudes };
    },
    async start(editor, { analysisId, version, language }, terms) {
      const { lineVersion, attitudesVersion, model, maxCostUsd } = terms;
      return (await call('draft_start', {
        p_editor: editor,
        p_analysis: analysisId,
        p_version: version,
        p_language: language,
        p_line_version: lineVersion,
        p_model: model,
        p_max_cost: maxCostUsd,
        p_attitudes_version: attitudesVersion,
      })) as { outcome: Refusal } | { outcome: 'started'; id: string };
    },
    async writing(run) {
      return (await call('draft_writing', { p_run: run })) === true;
    },
    async finish(run, { slug, headline, standfirst, body, claims }, usage) {
      const { id } = (await call('draft_finish', {
        p_run: run,
        p_slug: slug,
        p_headline: headline,
        p_standfirst: standfirst,
        p_body: body,
        p_claims: claims,
        p_model: usage.model,
        p_input: usage.inputTokens,
        p_output: usage.outputTokens,
        p_cost: usage.costUsd,
      })) as { id?: string };
      return id ?? null;
    },
    async fail(run, failure, detail, usage) {
      await call('draft_fail', {
        p_run: run,
        p_failure: failure,
        p_detail: detail ?? null,
        p_model: usage.model,
        p_input: usage.inputTokens,
        p_output: usage.outputTokens,
        p_cost: usage.costUsd,
      });
    },
  };
}
