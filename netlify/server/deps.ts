import agentsBundle from './agents.generated.json';
import { readConfig } from './config';
import { supabaseGate } from './gate';
import { githubRepo } from './github';
import type { AgentDef, Deps } from './handlers';
import { LIMITS } from './limits';
import { anthropicLlm } from './llm';
import { blobProposalStore } from './proposals';

/** Real dependencies, built per request from Netlify environment variables. Missing ones stay null (=> 503 "unavailable"). */
export function realDeps(): Deps {
  const config = readConfig(process.env);
  let store: Deps['store'] = null;
  try {
    store = blobProposalStore();
  } catch {
    store = null; // Blobs not available (e.g. plain local node); proposals are then unavailable
  }
  return {
    config,
    gate: supabaseGate(config),
    agents: agentsBundle as AgentDef[],
    llm: config.anthropicKey ? anthropicLlm(config.anthropicKey) : null,
    repo:
      config.githubToken && config.githubRepo && config.githubBranch
        ? githubRepo({ token: config.githubToken, repo: config.githubRepo, branch: config.githubBranch, timeoutMs: LIMITS.githubTimeoutMs })
        : null,
    store,
  };
}
