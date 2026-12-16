import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Usage, Writer, WriterAnswer } from './claudeWriter';
import {
  type DraftFailure,
  type DraftRepository,
  type DraftSurroundings,
  type Refusal,
  handleDraftRequest,
} from './draftHandler';
import { createDraftRepository } from './draftRepository';
import { TEST_ATTITUDES, TEST_LINE, testAnalysis, testAnswer } from './draftTestData';

const ANALYSIS = 'a1000000-0000-4000-8000-000000000001';
const VERSION = 'a'.repeat(16);
const KEY = 'NYCKELN';
const USAGE: Usage = {
  model: 'claude-opus-5-5',
  inputTokens: 10_000,
  outputTokens: 4_000,
  costUsd: 0.12,
};
const UNKNOWN: Usage = { model: null, inputTokens: null, outputTokens: null, costUsd: null };
/** Invented attitudes, as everywhere in the tests. */
const ATTITUDES = { version: 4, values: TEST_ATTITUDES };

let around: DraftSurroundings;
let repository: { [K in keyof DraftRepository]: ReturnType<typeof vi.fn<DraftRepository[K]>> };
let write: ReturnType<typeof vi.fn<Writer['write']>>;
let logged: string[];

const asking = (changes: { body?: string; token?: string | null; method?: string } = {}) => {
  const {
    body = JSON.stringify({ analysisId: ANALYSIS, version: VERSION, language: 'sv' }),
    token = 'anna',
    method = 'POST',
  } = changes;
  return new Request('https://torgny.example.org/write-draft', {
    method,
    ...(method === 'POST' && { body }),
    headers: token === null ? {} : { Authorization: `Bearer ${token}` },
  });
};
async function ask(request = asking()) {
  const answer = await handleDraftRequest(request, around);
  const body = (await answer.response.json()) as unknown;
  return { status: answer.response.status, body, work: answer.work };
}
/** Asks, and waits until the draft is written or has failed. */
async function askAndWait() {
  const { work } = await ask();
  expect(work).toBeDefined();
  await work?.();
}
const failure = (): [DraftFailure, string | undefined, Usage] | undefined => {
  const call = repository.fail.mock.calls[0];
  return call && [call[1], call[2], call[3]];
};

beforeEach(() => {
  logged = [];
  repository = {
    material: vi.fn<DraftRepository['material']>(async () => ({
      outcome: 'ready',
      sourceName: 'Testmonitorn',
      content: testAnalysis(),
      attitudes: ATTITUDES,
    })),
    start: vi.fn<DraftRepository['start']>(async () => ({ outcome: 'started', id: 'run-1' })),
    writing: vi.fn<DraftRepository['writing']>(async () => true),
    finish: vi.fn<DraftRepository['finish']>(async () => 'article-1'),
    fail: vi.fn<DraftRepository['fail']>(async () => undefined),
  };
  write = vi.fn<Writer['write']>(async () => ({ ok: true, content: testAnswer(), usage: USAGE }));
  around = {
    repository,
    signedIn: vi.fn(async (token: string) => (token === 'anna' ? 'anna-id' : null)),
    key: () => KEY,
    writer: () => ({ model: 'claude-opus-5-5', highestCost: () => 0.5, write }),
    line: TEST_LINE,
    log: { info: (message) => logged.push(message), error: (message) => logged.push(message) },
  };
});

describe('asking for a draft', () => {
  it('FR2.4: answers at once, and then writes and saves the draft', async () => {
    const { status, body, work } = await ask();
    expect([status, body]).toEqual([200, { outcome: 'started' }]);
    expect(write).not.toHaveBeenCalled();
    expect(repository.start).toHaveBeenCalledWith(
      'anna-id',
      { analysisId: ANALYSIS, version: VERSION, language: 'sv' },
      { lineVersion: 7, attitudesVersion: 4, model: 'claude-opus-5-5', maxCostUsd: 0.5 },
    );

    await work?.();
    expect(write.mock.calls[0]?.[0].instructions).toContain('Provpartiet: neutral');
    expect(write.mock.calls[0]?.[0].instructions).toContain('- Vänsterpartiet: neutral med');
    expect(repository.finish).toHaveBeenCalledTimes(1);
    const [run, draft, usage] = repository.finish.mock.calls[0] ?? [];
    expect([run, draft?.headline, usage]).toEqual(['run-1', 'Värmen är för dyr', USAGE]);
    expect(draft?.claims[0]?.supported).toBe(true);
    expect(repository.fail).not.toHaveBeenCalled();
  });

  it.each([
    ['without a sign-in', { token: null }, 401],
    ['with a sign-in that is not valid', { token: 'somebody' }, 401],
    ['with another method', { method: 'GET' }, 405],
    ['without an analysis', { body: '{}' }, 400],
    ['that is not JSON', { body: 'x' }, 400],
    [
      'in another language',
      { body: JSON.stringify({ analysisId: ANALYSIS, version: VERSION, language: 'de' }) },
      400,
    ],
    [
      'that is too large',
      {
        body: JSON.stringify({
          analysisId: ANALYSIS,
          version: VERSION,
          language: 'sv',
          x: 'x'.repeat(1_000),
        }),
      },
      400,
    ],
  ])('NFR1: refuses a call %s, without asking the database', async (_name, changes, status) => {
    const answer = await ask(asking(changes));
    expect(answer.status).toBe(status);
    expect(answer.work).toBeUndefined();
    expect(repository.material).not.toHaveBeenCalled();
  });

  it('NFR1: refuses somebody who is not an editor right now', async () => {
    repository.material.mockResolvedValue({ outcome: 'refused' });
    expect((await ask()).status).toBe(403);
    expect(repository.start).not.toHaveBeenCalled();
  });

  it.each<Refusal>(['not_found', 'new_version', 'withdrawn', 'not_selected', 'no_evidence'])(
    'FR2.1, FR3.2: says why a draft is not possible: %s',
    async (outcome) => {
      repository.material.mockResolvedValue({ outcome });
      expect((await ask()).body).toEqual({ outcome });
      expect(repository.start).not.toHaveBeenCalled();
    },
  );

  it.each<Refusal>(['running', 'budget'])(
    'FR2.6, FR7.3: and why it did not start: %s',
    async (outcome) => {
      repository.start.mockResolvedValue({ outcome });
      const { body, work } = await ask();
      expect(body).toEqual({ outcome });
      expect(work).toBeUndefined();
    },
  );

  it('NFR7: says that the writer is not set up when there is no key', async () => {
    around.key = () => ' ';
    expect((await ask()).body).toEqual({ outcome: 'not_set_up' });
    expect(repository.start).not.toHaveBeenCalled();
  });

  it('FR1.1: writes nothing before the editorial line is approved', async () => {
    around.line = { ...TEST_LINE, approvedOn: null };
    expect((await ask()).body).toEqual({ outcome: 'line_not_approved' });
    expect(repository.start).not.toHaveBeenCalled();
  });

  describe('the attitudes to the parties (US-0713)', () => {
    const material = (attitudes: typeof ATTITUDES | null) => ({
      outcome: 'ready' as const,
      sourceName: 'Testmonitorn',
      content: testAnalysis(),
      attitudes,
    });

    it('attitudes FR3.3: starts nothing before they are saved, and says so', async () => {
      repository.material.mockResolvedValue(material(null));
      const { status, body, work } = await ask();
      expect([status, body]).toEqual([200, { outcome: 'no_attitudes' }]);
      expect(work).toBeUndefined();
      expect(repository.start).not.toHaveBeenCalled();
      // What else is missing comes first, as before this work.
      around.line = { ...TEST_LINE, approvedOn: null };
      expect((await ask()).body).toEqual({ outcome: 'line_not_approved' });
      around.key = () => undefined;
      expect((await ask()).body).toEqual({ outcome: 'not_set_up' });
    });

    it('attitudes FR3.1, FR3.2: a change applies from the next draft, and not to one that is started', async () => {
      const first = await ask();
      repository.material.mockResolvedValue(
        material({ version: 5, values: { ...TEST_ATTITUDES, C: 'very_positive' } }),
      );
      await first.work?.();
      await askAndWait();
      expect(repository.start.mock.calls.map(([, , terms]) => terms.attitudesVersion)).toEqual([
        4, 5,
      ]);
      const centre = write.mock.calls.map(
        ([writing]) => /- Centerpartiet: (.*)/.exec(writing.instructions)?.[1],
      );
      expect(centre).toEqual(['neutral', 'mycket positiv']);
    });

    it('attitudes NFR2: are never logged', async () => {
      await askAndWait();
      expect(logged.length).toBeGreaterThan(1);
      expect(logged.join('\n')).not.toMatch(/partiet|demokraterna|positiv|neutral|negativ/i);
    });
  });

  it('FR7.3: does not send an analysis that is too large', async () => {
    const documents = [{ id: 'x'.repeat(200_000), title: null, url: null }];
    repository.material.mockResolvedValue({
      outcome: 'ready',
      sourceName: 'Testmonitorn',
      content: testAnalysis({ documents }),
      attitudes: ATTITUDES,
    });
    expect((await ask()).body).toEqual({ outcome: 'too_large' });
    expect(repository.start).not.toHaveBeenCalled();
  });

  it('answers that it failed when the database does not answer', async () => {
    repository.material.mockRejectedValue(new Error('database error 57014'));
    expect(await ask()).toMatchObject({ status: 500, body: { error: 'failed' } });
  });
});

describe('writing', () => {
  const answered = (answer: WriterAnswer) => write.mockResolvedValue(answer);

  it('NFR4, FR7.1: records why the AI service gave no text, and what it cost', async () => {
    answered({ ok: false, failure: 'ai_refused', detail: 'bio', usage: USAGE });
    await askAndWait();
    expect(failure()).toEqual(['ai_refused', 'bio', USAGE]);
    expect(repository.finish).not.toHaveBeenCalled();
  });

  it('NFR2: saves an answer that fails the check as a failed attempt', async () => {
    answered({ ok: true, content: testAnswer({ body: 'Kort.' }), usage: USAGE });
    await askAndWait();
    expect(failure()).toEqual(['invalid_answer', 'body: 1 words', USAGE]);
    expect(repository.finish).not.toHaveBeenCalled();
  });

  it('records that the article could not be saved', async () => {
    repository.finish.mockRejectedValue(new Error('database error 40001'));
    await askAndWait();
    expect(failure()).toEqual(['not_stored', 'database error 40001', USAGE]);
  });

  it('FR7.3: the cost is unknown when the writer breaks, and zero before it has begun', async () => {
    write.mockRejectedValue(new Error('broken'));
    await askAndWait();
    expect(failure()).toEqual(['not_stored', 'broken', UNKNOWN]);

    repository.fail.mockClear();
    repository.writing.mockRejectedValue(new Error('database error'));
    await askAndWait();
    expect(failure()?.[2].costUsd).toBe(0);
  });

  it('FR2.7: spends nothing on an attempt that has been given up', async () => {
    repository.writing.mockResolvedValue(false);
    await askAndWait();
    expect(write).not.toHaveBeenCalled();
    expect(repository.fail).not.toHaveBeenCalled();
  });

  it('never breaks, also when the failure cannot be recorded', async () => {
    repository.finish.mockRejectedValue(new Error('gone'));
    repository.fail.mockRejectedValue(new Error('gone too'));
    await askAndWait();
    expect(logged).toContain('run-1: the failure was not recorded: gone too');
  });

  it('NFR3: logs ids and reasons, and never a key, a sign-in or a text', async () => {
    await askAndWait();
    answered({ ok: true, content: testAnswer({ headline: '' }), usage: USAGE });
    await askAndWait();
    expect(logged.length).toBeGreaterThan(3);
    expect(logged.join('\n')).not.toMatch(/NYCKELN|anna|Värmen|värmen|Testmonitorn/);
  });
});

describe('the data access', () => {
  it('gives the attitudes with the analysis, and says which version a draft is started with (attitudes FR3.1, FR4.2)', async () => {
    const wanted = { analysisId: ANALYSIS, version: VERSION, language: 'sv' as const };
    const row = { outcome: 'ready', source_name: 'Testmonitorn', content: testAnalysis() };
    const rpc = vi.fn(async (_name: string, _values: Record<string, unknown>) => ({
      data: { ...row, attitudes: ATTITUDES } as unknown,
      error: null,
    }));
    const access = createDraftRepository({ rpc });
    expect(await access.material('anna-id', wanted)).toEqual({
      outcome: 'ready',
      sourceName: 'Testmonitorn',
      content: testAnalysis(),
      attitudes: ATTITUDES,
    });
    rpc.mockResolvedValueOnce({ data: row, error: null });
    expect(await access.material('anna-id', wanted)).toMatchObject({ attitudes: null });
    rpc.mockResolvedValueOnce({ data: { outcome: 'withdrawn' }, error: null });
    expect(await access.material('anna-id', wanted)).toEqual({ outcome: 'withdrawn' });

    rpc.mockResolvedValueOnce({ data: { outcome: 'started', id: 'run-1' }, error: null });
    await access.start('anna-id', wanted, {
      lineVersion: 7,
      attitudesVersion: 4,
      model: 'm',
      maxCostUsd: 0.5,
    });
    expect(rpc).toHaveBeenLastCalledWith('draft_start', {
      p_editor: 'anna-id',
      p_analysis: ANALYSIS,
      p_version: VERSION,
      p_language: 'sv',
      p_line_version: 7,
      p_model: 'm',
      p_max_cost: 0.5,
      p_attitudes_version: 4,
    });
  });

  it('calls the functions in the database, and never repeats what their errors say', async () => {
    const rpc = vi.fn(
      async (
        name: string,
      ): Promise<{ data: unknown; error: { code?: string; message?: string } | null }> => {
        if (name === 'draft_writing') return { data: true, error: null };
        if (name === 'draft_finish') return { data: { outcome: 'given_up' }, error: null };
        return { data: null, error: { code: '23514', message: 'HEMLIG TEXT' } };
      },
    );
    const access = createDraftRepository({ rpc });
    expect(await access.writing('run-1')).toBe(true);
    const draft = { slug: 's', headline: 'h', standfirst: 'i', body: 'b', claims: [] };
    expect(await access.finish('run-1', draft, USAGE)).toBeNull();
    expect(rpc).toHaveBeenLastCalledWith('draft_finish', {
      p_run: 'run-1',
      p_slug: 's',
      p_headline: 'h',
      p_standfirst: 'i',
      p_body: 'b',
      p_claims: [],
      p_model: 'claude-opus-5-5',
      p_input: 10_000,
      p_output: 4_000,
      p_cost: 0.12,
    });
    await expect(access.fail('run-1', 'ai_key', undefined, UNKNOWN)).rejects.toThrow(
      new Error('database error 23514'),
    );
  });
});
