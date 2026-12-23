import { Agent } from '@mastra/core/agent';
import type { ArticleSignals } from '@ligne-claire/domain';
import { traceOptions } from './observability.js';
import { tierModel, tierProviderOptions } from './model.js';
import { SIGNALS_GUIDANCE, signalsSchema } from './claim-extraction.js';

/**
 * Assessment of an article's reliability signals only (BR-012/013).
 *
 * Use: backfill of coverages ingested before claim extraction produced the
 * signals (`score:articles`). Same grid as `extractClaims`, without the
 * decomposition → short output, "extract" tier (Haiku) for minimal cost.
 */

export interface ArticleAssessmentInput {
  title: string;
  summary?: string | null;
  lang?: string | null;
  mediaType?: string;
}

export const articleAgent = new Agent({
  id: 'article-assessor',
  name: 'article-assessor',
  instructions: `You assess a news item (potentially in any language) to measure its
reliability signals, ${SIGNALS_GUIDANCE}`,
  model: tierModel('extract'),
});

/** Returns an article's signals (or null if the assessment fails). */
export async function assessArticle(input: ArticleAssessmentInput): Promise<ArticleSignals | null> {
  const prompt = [
    `Type: ${input.mediaType ?? 'ARTICLE'}`,
    `Title: ${input.title}`,
    input.summary ? `Summary/description: ${input.summary}` : null,
    `Language: ${input.lang ?? 'unknown'}`,
  ]
    .filter(Boolean)
    .join('\n');

  const result = await articleAgent.generate(prompt, {
    ...traceOptions('article-assessor'),
    structuredOutput: { schema: signalsSchema },
    providerOptions: tierProviderOptions('extract'),
  });
  return result.object ?? null;
}
