import { anthropic } from '@ai-sdk/anthropic';

/**
 * Resolves the LLM model per "tier" of the agents layer, to control cost:
 * every tier runs on Claude Haiku 5.5 by default (extraction, matching, places and
 * synthesis are short, well-specified tasks). A tier can be moved to a more capable
 * model through its env variable if the quality requires it.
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
  extract: 'claude-haiku-5-5',
  match: 'claude-haiku-5-5',
  synth: 'claude-haiku-5-5',
};

/** Model id for a given tier. */
export function resolveModelId(tier: ModelTier): string {
  return process.env[TIER_ENV[tier]] ?? process.env.LLM_MODEL ?? TIER_DEFAULT[tier];
}

/** Anthropic AI SDK model for a given tier. */
export function tierModel(tier: ModelTier): ReturnType<typeof anthropic> {
  return anthropic(resolveModelId(tier));
}

type Effort = 'low' | 'medium' | 'high';

const EFFORTS: readonly Effort[] = ['low', 'medium', 'high'];

/**
 * Thinking effort (Claude 4.6+/5.x models run adaptive thinking by default, billed as
 * output tokens). Our tasks are simple extractions: `low` by default, so the model
 * thinks little or not at all. Override with `LLM_EFFORT`.
 */
function resolveEffort(): Effort {
  const value = process.env.LLM_EFFORT as Effort | undefined;
  return value && EFFORTS.includes(value) ? value : 'low';
}

/** Only recent models accept the `effort` parameter (older ones answer 400). */
function supportsEffort(modelId: string): boolean {
  return /^claude-(haiku|sonnet|opus|fable|mythos)-(5|4-[6-9])/.test(modelId);
}

/**
 * Anthropic provider options for a tier, spread into the `generate` options:
 * - **prompt caching** (ephemeral) of the static prefix: the system instructions,
 *   identical from one call to the next, are read from cache instead of being billed
 *   at full price (only above the model's minimum cacheable length);
 * - **thinking effort** (see `resolveEffort`), when the model supports it.
 */
export function tierProviderOptions(tier: ModelTier) {
  return {
    anthropic: {
      cacheControl: { type: 'ephemeral' as const },
      ...(supportsEffort(resolveModelId(tier)) ? { effort: resolveEffort() } : {}),
    },
  };
}
