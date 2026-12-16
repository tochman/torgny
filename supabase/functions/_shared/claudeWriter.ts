// Has Claude write a draft, through Anthropic's own library (US-0711, FR7, NFR4). Whatever goes wrong
// comes back as a failure, with what it cost when that is known.
import Anthropic from '@anthropic-ai/sdk';
import type { WritingRequest } from './draftPrompt.ts';

export const MODEL = 'claude-opus-5-5';
/**
 * Anthropic's prices for that model, in US dollars for a million tokens. Check them when MODEL
 * changes: https://platform.claude.com/docs/en/about-claude/pricing
 */
const PRICES = { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2 };

/** What the model may write in all, its own thinking included. An editorial takes a small part. */
const MAX_OUTPUT_TOKENS = 20_000;
/** Room for what the AI service itself adds around a request, such as the form of the answer. */
const MARGIN_TOKENS = 2_000;
/** For the whole call with new tries. Supabase stops a function after 400 seconds. */
const TIME_LIMIT_MS = 340_000;

/** Why there was no text. Shown to editors in their own language. */
export type WriterFailure =
  'ai_unavailable' | 'ai_key' | 'ai_refused' | 'ai_incomplete' | 'ai_timeout' | 'invalid_answer';

/** What an attempt used. Null is unknown: the highest possible cost then stays booked (FR7.3). */
export interface Usage {
  model: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  costUsd: number | null;
}

export type WriterAnswer =
  | { ok: true; content: unknown; usage: Usage }
  /** `detail` is a status, a type or a request's id, for whoever looks into it. Never a text. */
  | { ok: false; failure: WriterFailure; detail?: string; usage: Usage };

export interface Writer {
  readonly model: string;
  /** The most that a request can cost, in US dollars (FR7.3). */
  highestCost(request: WritingRequest): number;
  write(request: WritingRequest): Promise<WriterAnswer>;
}

/** Tests give a network and a time limit of their own. */
export interface WriterSettings {
  fetch?: typeof fetch;
  timeLimitMs?: number;
}

/** A request that the AI service never took on costs nothing. */
export const NO_USAGE: Usage = { model: null, inputTokens: 0, outputTokens: 0, costUsd: 0 };
export const UNKNOWN_USAGE: Usage = {
  model: null,
  inputTokens: null,
  outputTokens: null,
  costUsd: null,
};

/** In whole millionths of a dollar, which is also how the database stores it. */
const dollars = (millionths: number) => Math.ceil(millionths) / 1_000_000;
const byteLength = (text: string) => new TextEncoder().encode(text).byteLength;

/** A token is never shorter than a byte, so the number of bytes is a ceiling. */
function highestCost({ instructions, material, form }: WritingRequest): number {
  const bytes = [instructions, material, JSON.stringify(form)].reduce(
    (sum, part) => sum + byteLength(part),
    0,
  );
  return dollars((bytes + MARGIN_TOKENS) * PRICES.input + MAX_OUTPUT_TOKENS * PRICES.output);
}

function usageOf({ model, usage }: Anthropic.Message): Usage {
  const written = usage.cache_creation_input_tokens ?? 0;
  const read = usage.cache_read_input_tokens ?? 0;
  return {
    model,
    inputTokens: usage.input_tokens + written + read,
    outputTokens: usage.output_tokens,
    costUsd: dollars(
      usage.input_tokens * PRICES.input +
        written * PRICES.cacheWrite +
        read * PRICES.cacheRead +
        usage.output_tokens * PRICES.output,
    ),
  };
}

function toAnswer(message: Anthropic.Message): WriterAnswer {
  const usage = usageOf(message);
  // Before the content: a refusal or a cut-off answer can have any content, or none.
  if (message.stop_reason === 'refusal') {
    const category = message.stop_details?.category;
    return { ok: false, failure: 'ai_refused', ...(category && { detail: category }), usage };
  }
  if (message.stop_reason !== 'end_turn') {
    const detail = message.stop_reason ?? 'no reason to stop';
    return { ok: false, failure: 'ai_incomplete', detail, usage };
  }
  const answer = message.content.find((block) => block.type === 'text');
  try {
    if (answer) return { ok: true, content: JSON.parse(answer.text), usage };
  } catch {
    // Not JSON: the same as no answer.
  }
  return { ok: false, failure: 'invalid_answer', detail: 'not JSON', usage };
}

/** Only an error's own facts, never its message, which can hold a part of what was sent (NFR3). */
function toFailure(error: unknown): { failure: WriterFailure; detail: string; refused: boolean } {
  if (
    error instanceof Anthropic.AuthenticationError ||
    error instanceof Anthropic.PaymentRequiredError ||
    error instanceof Anthropic.PermissionDeniedError
  ) {
    return { failure: 'ai_key', detail: describe(error), refused: true };
  }
  if (error instanceof Anthropic.APIError) {
    // With a status, the service said no instead of answering. Without one, the line was cut or
    // the service gave up halfway.
    return {
      failure: 'ai_unavailable',
      detail: describe(error),
      refused: error.status !== undefined,
    };
  }
  return { failure: 'ai_incomplete', detail: 'the answer was cut off', refused: false };
}

const describe = ({ status, type, requestID, name }: InstanceType<typeof Anthropic.APIError>) =>
  [status ?? name, type, requestID].filter(Boolean).join(' ');

/** Writes with the given key, which is never logged or shown (NFR3). */
export function createClaudeWriter(key: string, settings: WriterSettings = {}): Writer {
  const { fetch: send = fetch, timeLimitMs = TIME_LIMIT_MS } = settings;

  return {
    model: MODEL,
    highestCost,
    async write({ instructions, material, form }) {
      // The library tries again by itself. A try whose answer never came may still have cost
      // something, so after one of those the cost is unknown.
      let lostTry = false;
      const client = new Anthropic({
        apiKey: key,
        authToken: null,
        baseURL: 'https://api.anthropic.com',
        logLevel: 'off',
        fetch: async (address, options) => {
          try {
            return await send(address, options);
          } catch (error) {
            lostTry = true;
            throw error;
          }
        },
      });
      const signal = AbortSignal.timeout(timeLimitMs);
      try {
        const message = await client.messages
          .stream(
            {
              model: MODEL,
              max_tokens: MAX_OUTPUT_TOKENS,
              system: instructions,
              messages: [{ role: 'user', content: material }],
              output_config: { effort: 'medium', format: { type: 'json_schema', schema: form } },
            },
            { signal },
          )
          .finalMessage();
        const answer = toAnswer(message);
        return lostTry ? { ...answer, usage: { ...answer.usage, costUsd: null } } : answer;
      } catch (error) {
        if (signal.aborted) return { ok: false, failure: 'ai_timeout', usage: UNKNOWN_USAGE };
        const { failure, detail, refused } = toFailure(error);
        const usage = refused && !lostTry ? NO_USAGE : UNKNOWN_USAGE;
        return { ok: false, failure, detail, usage };
      }
    },
  };
}
