// Runs Anthropic's real library against a network of our own. Nothing here calls the AI service.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createClaudeWriter } from './claudeWriter';

const REQUEST = {
  instructions: 'Skriv.',
  material: '<material>{}</material>',
  form: { type: 'object', properties: {}, required: [], additionalProperties: false },
};
const KEY = 'a key that only exists in this test';

interface Streamed {
  text?: string;
  stopReason?: string;
  stopDetails?: unknown;
  /** The line is cut before the answer has ended. */
  cut?: boolean;
}

/** An answer in the form that the AI service streams it. */
function streamed({ text, stopReason = 'end_turn', stopDetails = null, cut }: Streamed): Response {
  const usage = {
    input_tokens: 10_000,
    cache_creation_input_tokens: 0,
    cache_read_input_tokens: 0,
    output_tokens: 1,
  };
  const block = (index: number, start: unknown, deltas: unknown[]) => [
    { type: 'content_block_start', index, content_block: start },
    ...deltas.map((delta) => ({ type: 'content_block_delta', index, delta })),
    { type: 'content_block_stop', index },
  ];
  const events = [
    {
      type: 'message_start',
      message: {
        id: 'msg_1',
        type: 'message',
        role: 'assistant',
        model: 'claude-opus-5-5',
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage,
      },
    },
    ...block(0, { type: 'thinking', thinking: '', signature: '' }, [
      { type: 'signature_delta', signature: 's' },
    ]),
    ...(text === undefined
      ? []
      : block(1, { type: 'text', text: '', citations: null }, [{ type: 'text_delta', text }])),
    ...(cut
      ? []
      : [
          {
            type: 'message_delta',
            delta: { stop_reason: stopReason, stop_sequence: null, stop_details: stopDetails },
            usage: { output_tokens: 4_000 },
          },
          { type: 'message_stop' },
        ]),
  ];
  const body = events
    .map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`)
    .join('');
  return new Response(body, { headers: { 'content-type': 'text/event-stream' } });
}

const refusal = (status: number, type: string) => () =>
  Promise.resolve(
    Response.json(
      { type: 'error', error: { type, message: 'HEMLIGT' } },
      { status, headers: { 'request-id': 'req_1', 'x-should-retry': 'false' } },
    ),
  );

const write = (network: typeof fetch, timeLimitMs?: number) =>
  createClaudeWriter(KEY, { fetch: network, ...(timeLimitMs && { timeLimitMs }) }).write(REQUEST);

// The library refuses to run in a browser, where a key could be read. The tests have a stand-in for
// one, which it recognises by `navigator`. The function `write-draft` runs on a server.
beforeAll(() => {
  vi.stubGlobal('navigator', undefined);
});
afterAll(() => {
  vi.unstubAllGlobals();
});

describe('the AI call', () => {
  it('FR7.1: gives the answer, with its model, tokens and cost', async () => {
    const network = vi.fn<typeof fetch>(async () => streamed({ text: '{"headline": "Hej"}' }));
    expect(await write(network)).toEqual({
      ok: true,
      content: { headline: 'Hej' },
      // 10,000 tokens at 4 dollars for a million, and 4,000 at 20.
      usage: { model: 'claude-opus-5-5', inputTokens: 10_000, outputTokens: 4_000, costUsd: 0.12 },
    });

    const [address, options] = network.mock.calls[0] ?? [];
    expect(String(address)).toBe('https://api.anthropic.com/v1/messages');
    expect([...new Headers(options?.headers).values()].join()).toContain(KEY);
    expect(JSON.parse(options?.body as string)).toEqual({
      model: 'claude-opus-5-5',
      max_tokens: 20_000,
      stream: true,
      system: 'Skriv.',
      messages: [{ role: 'user', content: '<material>{}</material>' }],
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: REQUEST.form } },
    });
  });

  it('FR7.3: knows the most that a request can cost, from its size in bytes', () => {
    const { highestCost } = createClaudeWriter(KEY);
    const base = { instructions: '', material: '', form: {} };
    // 2 bytes for the form and 2,000 tokens of margin at 4 dollars, and 20,000 at 20.
    expect(highestCost(base)).toBeCloseTo(0.408008, 6);
    expect(highestCost({ ...base, material: 'å'.repeat(1_000) })).toBeCloseTo(0.416008, 6);
  });

  it.each([
    [
      'refuses',
      {
        stopReason: 'refusal',
        stopDetails: { type: 'refusal', category: 'bio', explanation: null },
      },
      'ai_refused',
      'bio',
    ],
    [
      'runs out of room',
      { text: '{"headline": "He', stopReason: 'max_tokens' },
      'ai_incomplete',
      'max_tokens',
    ],
    ['answers with something else than JSON', { text: 'Hej!' }, 'invalid_answer', 'not JSON'],
    ['answers without any text', {}, 'invalid_answer', 'not JSON'],
  ])(
    'NFR4, FR7.1: a model that %s is a failure with a known cost',
    async (_name, given, failure, detail) => {
      expect(await write(async () => streamed(given))).toMatchObject({
        ok: false,
        failure,
        detail,
        usage: { inputTokens: 10_000, costUsd: 0.12 },
      });
    },
  );

  it.each([
    [401, 'authentication_error', 'ai_key'],
    [402, 'billing_error', 'ai_key'],
    [403, 'permission_error', 'ai_key'],
    [400, 'invalid_request_error', 'ai_unavailable'],
    [429, 'rate_limit_error', 'ai_unavailable'],
    [529, 'overloaded_error', 'ai_unavailable'],
  ])('NFR4: status %i is a failure that costs nothing', async (status, type, failure) => {
    const answer = await write(refusal(status, type));
    expect(answer).toMatchObject({
      ok: false,
      failure,
      detail: `${status} ${type} req_1`,
      usage: { costUsd: 0 },
    });
    expect(JSON.stringify(answer)).not.toContain('HEMLIGT');
  });

  it('FR7.3: the cost is unknown when the answer is cut off', async () => {
    expect(await write(async () => streamed({ text: '{"head', cut: true }))).toMatchObject({
      ok: false,
      failure: 'ai_incomplete',
      usage: { costUsd: null },
    });
  });

  it('FR7.3: and when a first try was lost, also if the next one was answered', async () => {
    const network = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError('connection lost'))
      .mockImplementation(async () => streamed({ text: '{}' }));
    expect(await write(network)).toMatchObject({
      ok: true,
      usage: { outputTokens: 4_000, costUsd: null },
    });
  });

  it('NFR4: an answer that does not come in time is a failure', async () => {
    const silent: typeof fetch = (_address, options) =>
      new Promise((_resolve, reject) => {
        options?.signal?.addEventListener('abort', () =>
          reject(new DOMException('aborted', 'AbortError')),
        );
      });
    expect(await write(silent, 20)).toEqual({
      ok: false,
      failure: 'ai_timeout',
      usage: { model: null, inputTokens: null, outputTokens: null, costUsd: null },
    });
  });
});
