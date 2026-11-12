import { LangfuseClient } from '@langfuse/client';

/**
 * Reads the LLM traces from the public Langfuse API, for the admin.
 * The keys (`LANGFUSE_PUBLIC_KEY` / `LANGFUSE_SECRET_KEY`) stay server-side:
 * the admin only talks to the aggregator (OPERATOR-guarded resolvers).
 */

const BASE_URL = process.env.LANGFUSE_BASE_URL ?? 'https://cloud.langfuse.com';
/** Beyond this, inputs/outputs are truncated (prompts and payloads can be large). */
const MAX_PAYLOAD_CHARS = 20_000;
/** Read cap for the 24 h summary (pages of 100 traces). */
const USAGE_MAX_PAGES = 5;

let client: LangfuseClient | null = null;

export function isLangfuseConfigured(): boolean {
  return Boolean(process.env.LANGFUSE_PUBLIC_KEY && process.env.LANGFUSE_SECRET_KEY);
}

function getClient(): LangfuseClient {
  client ??= new LangfuseClient({
    publicKey: process.env.LANGFUSE_PUBLIC_KEY,
    secretKey: process.env.LANGFUSE_SECRET_KEY,
    baseUrl: BASE_URL,
  });
  return client;
}

export interface LlmTraceShape {
  id: string;
  agent: string | null;
  name: string | null;
  timestamp: Date;
  latency: number | null;
  totalCost: number | null;
  fluxId: string | null;
  url: string | null;
}

export interface LlmObservationShape {
  id: string;
  type: string;
  name: string | null;
  model: string | null;
  startTime: Date;
  latency: number | null;
  level: string;
  statusMessage: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  totalCost: number | null;
  input: unknown;
  output: unknown;
}

export interface LlmTraceDetailShape {
  trace: LlmTraceShape;
  input: unknown;
  output: unknown;
  observations: LlmObservationShape[];
}

/** Value of a `prefix:<value>` tag. */
function tagValue(tags: string[], prefix: string): string | null {
  const tag = tags.find((t) => t.startsWith(`${prefix}:`));
  return tag ? tag.slice(prefix.length + 1) : null;
}

/** Truncates a payload too large for the admin. */
function clip(value: unknown): unknown {
  if (value == null) return null;
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  if (text.length <= MAX_PAYLOAD_CHARS) return value;
  return { truncated: true, preview: text.slice(0, MAX_PAYLOAD_CHARS) };
}

interface RawTrace {
  id: string;
  name: string | null;
  timestamp: string;
  tags: string[];
  latency?: number | null;
  totalCost?: number | null;
  htmlPath?: string;
}

function toTrace(t: RawTrace): LlmTraceShape {
  return {
    id: t.id,
    agent: tagValue(t.tags, 'agent'),
    name: t.name,
    timestamp: new Date(t.timestamp),
    latency: t.latency ?? null,
    totalCost: t.totalCost ?? null,
    fluxId: tagValue(t.tags, 'flux'),
    url: t.htmlPath ? `${BASE_URL}${t.htmlPath}` : null,
  };
}

/** Most recent traces, filterable by agent and/or flux (via their tags). */
export async function listLlmTraces(opts: {
  agent?: string | null;
  fluxId?: string | null;
  offset: number;
  limit: number;
}): Promise<{ nodes: LlmTraceShape[]; totalCount: number }> {
  const tags = [
    ...(opts.agent ? [`agent:${opts.agent}`] : []),
    ...(opts.fluxId ? [`flux:${opts.fluxId}`] : []),
  ];
  const limit = Math.min(Math.max(opts.limit, 1), 100);
  const res = await getClient().api.trace.list({
    page: Math.floor(opts.offset / limit) + 1,
    limit,
    orderBy: 'timestamp.desc',
    ...(tags.length ? { tags } : {}),
  });
  return { nodes: res.data.map(toTrace), totalCount: res.meta.totalItems };
}

/** Trace details: steps (spans / generations) with model, tokens and cost. */
export async function getLlmTrace(id: string): Promise<LlmTraceDetailShape | null> {
  try {
    const t = await getClient().api.trace.get(id);
    const observations = [...t.observations]
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .map((o): LlmObservationShape => ({
        id: o.id,
        type: o.type,
        name: o.name,
        model: o.model,
        startTime: new Date(o.startTime),
        latency: o.latency,
        level: o.level,
        statusMessage: o.statusMessage,
        inputTokens: o.usageDetails?.input ?? o.usage?.input ?? null,
        outputTokens: o.usageDetails?.output ?? o.usage?.output ?? null,
        totalCost: o.calculatedTotalCost,
        input: clip(o.input),
        output: clip(o.output),
      }));
    return { trace: toTrace(t), input: clip(t.input), output: clip(t.output), observations };
  } catch (err) {
    if ((err as { statusCode?: number }).statusCode === 404) return null;
    throw err;
  }
}

/** LLM volume and cost over the last 24 h (cost capped at USAGE_MAX_PAGES pages). */
export async function getLlmUsage(): Promise<{
  tracesLast24h: number;
  costLast24h: number;
  costIsPartial: boolean;
}> {
  const fromTimestamp = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  let cost = 0;
  let total = 0;
  let read = 0;
  for (let page = 1; page <= USAGE_MAX_PAGES; page += 1) {
    const res = await getClient().api.trace.list({ page, limit: 100, fromTimestamp });
    total = res.meta.totalItems;
    for (const t of res.data) cost += t.totalCost ?? 0;
    read += res.data.length;
    if (read >= total || res.data.length === 0) break;
  }
  return { tracesLast24h: total, costLast24h: cost, costIsPartial: read < total };
}
