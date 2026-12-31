import { AsyncLocalStorage } from 'node:async_hooks';
import type { Agent } from '@mastra/core/agent';
import { Mastra } from '@mastra/core/mastra';
import { SpanType, type TracingOptions } from '@mastra/core/observability';
import { LangfuseExporter } from '@mastra/langfuse';
import { Observability, SamplingStrategyType } from '@mastra/observability';

/**
 * LLM traces → **Langfuse** (via the official Mastra exporter): every agent call
 * becomes a trace (prompt, output, model, tokens, cost, latency, error).
 * Inactive without `LANGFUSE_PUBLIC_KEY` + `LANGFUSE_SECRET_KEY`.
 *
 * Volume control (Langfuse bills every observation): only the agent run and its
 * model generation (prompt, output, tokens, cost) are exported, not the per-step,
 * per-inference and per-chunk spans. `LANGFUSE_SAMPLE_RATE` (0–1, default 1)
 * additionally keeps only a share of the traces.
 *
 * Traces carry the tags `agent:<id>` and `flux:<id>` (if the caller set the
 * pipeline context, see `withTraceContext`), plus that context as metadata.
 */

let mastra: Mastra | null = null;

/** Share of agent calls traced, from `LANGFUSE_SAMPLE_RATE` (0–1, default 1 = all). */
export function traceSampleRate(value = process.env.LANGFUSE_SAMPLE_RATE): number {
  const rate = Number(value);
  if (value == null || value.trim() === '' || Number.isNaN(rate)) return 1;
  return Math.min(Math.max(rate, 0), 1);
}

export function isTracingEnabled(): boolean {
  return Boolean(process.env.LANGFUSE_PUBLIC_KEY && process.env.LANGFUSE_SECRET_KEY);
}

/** Registers the agents in an observed Mastra instance (only once). */
export function registerTracing(agents: Record<string, Agent>): void {
  if (mastra || !isTracingEnabled()) return;
  mastra = new Mastra({
    agents,
    observability: new Observability({
      configs: {
        langfuse: {
          serviceName: 'ligne-claire-agents',
          sampling: { type: SamplingStrategyType.RATIO, probability: traceSampleRate() },
          // Granular spans multiply the observation count without adding anything
          // the admin shows: the generation span already carries tokens and cost.
          excludeSpanTypes: [SpanType.MODEL_STEP, SpanType.MODEL_INFERENCE, SpanType.MODEL_CHUNK],
          exporters: [
            new LangfuseExporter({
              baseUrl: process.env.LANGFUSE_BASE_URL, // default: cloud.langfuse.com (EU)
              environment: process.env.LANGFUSE_ENV ?? process.env.NODE_ENV ?? 'development',
            }),
          ],
        },
      },
    }),
  });
}

/** Flushes pending traces (short scripts, service shutdown). */
export async function flushTracing(): Promise<void> {
  await mastra?.shutdown();
}

type TraceContext = Record<string, string | number | boolean | null | undefined>;
const traceContext = new AsyncLocalStorage<TraceContext>();

/** Runs `fn`, attaching `context` (e.g. `{ fluxId }`) to the LLM traces emitted inside it. */
export function withTraceContext<T>(context: TraceContext, fn: () => Promise<T>): Promise<T> {
  return traceContext.run({ ...traceContext.getStore(), ...context }, fn);
}

/** Trace options for an agent call: `agent:<id>` tag + current context. */
export function traceOptions(agentId: string): { tracingOptions: TracingOptions } {
  const context = traceContext.getStore() ?? {};
  // Tags filterable from the admin: agent + originating flux.
  const tags = [`agent:${agentId}`];
  if (context.fluxId) tags.push(`flux:${String(context.fluxId)}`);
  return { tracingOptions: { tags, metadata: { agent: agentId, ...context } } };
}
