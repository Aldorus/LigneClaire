/**
 * Ligne Claire's agents layer (Mastra) — enrichment & generative tasks.
 * See "Technical architecture" §10. LLM provider: Anthropic Claude.
 *
 * Agents: claim extraction, matching, places, categories, synthesis, article
 * assessment. To come: comparison narratives, topic digests.
 */
import { articleAgent } from './article-assessment.js';
import { categoryAgent } from './category-classification.js';
import { claimAgent } from './claim-extraction.js';
import { matchAgent } from './match-event.js';
import { registerTracing } from './observability.js';
import { placeAgent } from './place-extraction.js';
import { synthAgent } from './synthesize-event.js';

export { extractPlaces, dedupePlaces } from './place-extraction.js';
export type { ExtractedPlace, PlaceExtractionInput } from './place-extraction.js';
export { matchEvent } from './match-event.js';
export type { MatchCandidate, MatchEventInput } from './match-event.js';
export { extractClaims } from './claim-extraction.js';
export type { ExtractedClaim, ClaimExtraction, ClaimExtractionInput } from './claim-extraction.js';
export { synthesizeEvent } from './synthesize-event.js';
export type { EventSynthesis, CoverageInput } from './synthesize-event.js';
export { assessArticle } from './article-assessment.js';
export type { ArticleAssessmentInput } from './article-assessment.js';
export { classifyCategory } from './category-classification.js';
export type { CategoryInput } from './category-classification.js';
export { resolveModelId, tierModel, CACHE_PROVIDER_OPTIONS } from './model.js';
export type { ModelTier } from './model.js';

// LLM traces (Langfuse): registers the agents in an observed Mastra instance.
registerTracing({ claimAgent, articleAgent, matchAgent, placeAgent, categoryAgent, synthAgent });

export { flushTracing, isTracingEnabled, withTraceContext } from './observability.js';
