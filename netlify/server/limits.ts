/** Hard request/output bounds for the Agent Console (cost, latency and abuse control). */
export const LIMITS = {
  bodyBytes: 24_000,
  chatMessages: 12,
  chatMessageChars: 2_000,
  chatTotalChars: 10_000,
  instructionChars: 500,
  chatMaxTokens: 1_024,
  proposeMaxTokens: 600,
  knowledgeChars: 12_000,
  anthropicTimeoutMs: 22_000,
  githubTimeoutMs: 8_000,
  proposalTtlMs: 15 * 60 * 1000,
} as const;
