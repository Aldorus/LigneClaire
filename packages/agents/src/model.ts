import { anthropic } from '@ai-sdk/anthropic';

/**
 * Resolves the LLM model per "tier" of the agents layer, to control cost:
 * extraction/classification tasks (decomposition, matching, places) run on a
 * cheap model (Haiku) by default, synthesis — visible in the product — on a
 * more capable model (Sonnet).
 *
 * Per-tier precedence: `LLM_MODEL_<TIER>` > `LLM_MODEL` (global) > tier default.
 */
export type ModelTier = 'extract' | 'match' | 'synth';

const TIER_ENV: Record<ModelTier, string> = {
  extract: 'LLM_MODEL_EXTRACT',
  match: 'LLM_MODEL_MATCH',
  synth: 'LLM_MODEL_SYNTH',
};

const TIER_DEFAULT: Record<ModelTier, string> = {
  extract: 'claude-haiku-4-5-20251001',
  match: 'claude-haiku-4-5-20251001',
  synth: 'claude-sonnet-5',
};

/** Model id for a given tier. */
export function resolveModelId(tier: ModelTier): string {
  return process.env[TIER_ENV[tier]] ?? process.env.LLM_MODEL ?? TIER_DEFAULT[tier];
}

/** Anthropic AI SDK model for a given tier. */
export function tierModel(tier: ModelTier): ReturnType<typeof anthropic> {
  return anthropic(resolveModelId(tier));
}

/**
 * Provider options enabling Anthropic **prompt caching** (ephemeral cache) on
 * the static prefix — the system instructions, identical from one call to the
 * next, are read from cache (~10% of the price) instead of being billed at full
 * price for every item. Spread into the `generate` options.
 */
export const CACHE_PROVIDER_OPTIONS = {
  anthropic: { cacheControl: { type: 'ephemeral' } },
} as const;
