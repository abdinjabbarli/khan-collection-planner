/**
 * The ONLY file the Agent Console may change, and its strict schema.
 * Shared by the app (to render it) and the Netlify Functions (to validate proposals and approvals).
 */
export const WELCOME_CONTENT_PATH = 'src/content/welcome.json';

export const WELCOME_LIMITS = { headline: 80, message: 280 } as const;
export const WELCOME_KEYS = ['headline', 'message'] as const;

export interface WelcomeContent {
  headline: string;
  message: string;
}

/** JSON Schema used for Anthropic structured output (mirrors validateWelcome). */
export const WELCOME_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['headline', 'message'],
  properties: {
    headline: { type: 'string', description: `Plain text, 1-${WELCOME_LIMITS.headline} characters.` },
    message: { type: 'string', description: `Plain text, 1-${WELCOME_LIMITS.message} characters.` },
  },
} as const;

// Plain text only: no markup characters, no control characters, no URLs or script-ish schemes.
const FORBIDDEN = new RegExp(
  [
    '[<>{}`\\\\]', // markup / template / escape characters
    '[\\p{Cc}\\u2028\\u2029]', // control (C0 and C1) and line-separator characters
    '(?:javascript|data|vbscript):', // script-ish URL schemes
    'https?://', // links
    '\\bwww\\.', // bare web addresses
    '\\b[a-z0-9-]+\\.(?:com|net|org|io|dev|app|co|xyz|ru|cn|info|biz|me|link|click|site|online)\\b', // domain-like tokens
    '[\\p{Cf}\\u00ad\\u115f\\u1160\\u3164\\uffa0]', // invisible format characters, soft hyphen, Hangul fillers
  ].join('|'),
  'iu',
);

export type WelcomeValidation = { ok: true; value: WelcomeContent } | { ok: false; error: string };

export function validateWelcome(input: unknown): WelcomeValidation {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return { ok: false, error: 'Content must be a JSON object.' };
  const keys = Object.keys(input);
  const extra = keys.filter((k) => !(WELCOME_KEYS as readonly string[]).includes(k));
  if (extra.length) return { ok: false, error: `Keys not allowed: ${extra.slice(0, 3).join(', ')}.` };
  const out: Record<string, string> = {};
  for (const key of WELCOME_KEYS) {
    const raw = (input as Record<string, unknown>)[key];
    if (typeof raw !== 'string') return { ok: false, error: `"${key}" must be a string.` };
    const value = raw.normalize('NFC').trim().replace(/ {2,}/g, ' ');
    if (!value) return { ok: false, error: `"${key}" must not be empty.` };
    if (value.length > WELCOME_LIMITS[key]) return { ok: false, error: `"${key}" is longer than ${WELCOME_LIMITS[key]} characters.` };
    if (FORBIDDEN.test(value)) return { ok: false, error: `"${key}" must be plain text (no markup, links or control characters).` };
    out[key] = value;
  }
  return { ok: true, value: { headline: out.headline, message: out.message } };
}

/** Canonical file text: stable key order, 2-space indent, trailing newline. */
export function serializeWelcome(value: WelcomeContent): string {
  return `${JSON.stringify({ headline: value.headline, message: value.message }, null, 2)}\n`;
}
