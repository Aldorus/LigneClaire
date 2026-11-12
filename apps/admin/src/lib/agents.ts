/** The pipeline's AI agents (Mastra ids = `agent:<id>` tag of the Langfuse traces). */
export const AGENTS = [
  { value: 'claim-extractor', label: 'Decomposition (claims)' },
  { value: 'event-matcher', label: 'Matching' },
  { value: 'event-synthesizer', label: 'Synthesis' },
  { value: 'place-extractor', label: 'Places' },
  { value: 'category-classifier', label: 'Section' },
] as const;

export function agentLabel(id?: string | null): string {
  return AGENTS.find((a) => a.value === id)?.label ?? id ?? '—';
}
