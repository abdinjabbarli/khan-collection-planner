import Anthropic from '@anthropic-ai/sdk';
import { HttpError } from './http';
import { LIMITS } from './limits';

/** Claude Code model alias (agent frontmatter) -> Claude API model ID (verified 2026-12-14). */
export const API_MODEL: Record<string, string> = {
  opus: 'claude-opus-5-5',
  sonnet: 'claude-sonnet-5-5',
  haiku: 'claude-haiku-5-5',
};

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface Llm {
  chat(args: { model: string; system: string; messages: ChatTurn[] }): Promise<string>;
  /** Returns the model's JSON object (unvalidated: callers MUST validate it). */
  structured(args: { model: string; system: string; prompt: string; schema: Record<string, unknown> }): Promise<unknown>;
}

const FALLBACK_BETA = 'server-side-fallback-2026-07-01';

export function anthropicLlm(apiKey: string): Llm {
  // maxRetries 0: a retry would exceed the function's time budget; the user can retry instead.
  const client = new Anthropic({ apiKey, timeout: LIMITS.anthropicTimeoutMs, maxRetries: 0 });
  const withFallback = (model: string) =>
    model === API_MODEL.haiku ? {} : { betas: [FALLBACK_BETA], fallbacks: 'default' as const };

  const run = async (params: Parameters<typeof client.beta.messages.create>[0]) => {
    let res;
    try {
      res = await client.beta.messages.create({ ...params, stream: false });
    } catch (err) {
      if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError)
        throw new HttpError(503, 'anthropic_unavailable', 'The Anthropic API key was rejected or lacks access.');
      if (err instanceof Anthropic.RateLimitError) throw new HttpError(429, 'anthropic_rate_limited', 'Anthropic rate limit reached. Try again shortly.');
      if (err instanceof Anthropic.APIConnectionTimeoutError) throw new HttpError(504, 'anthropic_timeout', 'The model took too long (a safety fallback may have re-run the request). Try a shorter request.');
      if (err instanceof Anthropic.BadRequestError) throw new HttpError(502, 'anthropic_bad_request', 'Anthropic rejected the request (billing, model access or parameters).');
      if (err instanceof Anthropic.APIError) throw new HttpError(502, 'anthropic_error', `Anthropic returned an error (${err.status ?? 'network'}).`);
      throw err;
    }
    if (res.stop_reason === 'refusal')
      throw new HttpError(422, 'refused', 'The model declined this request.', { category: res.stop_details?.category ?? null });
    if ((res.usage?.iterations ?? []).some((it) => it.type === 'fallback_message')) console.info('[agent-console] served by fallback model', res.model);
    const text = res.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('\n').trim();
    return { text, stopReason: res.stop_reason };
  };

  return {
    async chat({ model, system, messages }) {
      const { text, stopReason } = await run({
        model,
        max_tokens: LIMITS.chatMaxTokens,
        output_config: { effort: 'low' },
        system,
        messages,
        ...withFallback(model),
      });
      if (!text) throw new HttpError(502, 'empty_reply', 'The model returned no text.');
      return stopReason === 'max_tokens' ? `${text}\n\n[Reply truncated at the Console's length limit.]` : text;
    },
    async structured({ model, system, prompt, schema }) {
      const { text, stopReason } = await run({
        model,
        max_tokens: LIMITS.proposeMaxTokens,
        output_config: { effort: 'low', format: { type: 'json_schema', schema } },
        system,
        messages: [{ role: 'user', content: prompt }],
        ...withFallback(model),
      });
      if (stopReason === 'max_tokens') throw new HttpError(502, 'truncated', 'The proposal was cut off. Try a shorter instruction.');
      try {
        return JSON.parse(text);
      } catch {
        throw new HttpError(502, 'bad_model_output', 'The model did not return valid JSON.');
      }
    },
  };
}
