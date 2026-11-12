/**
 * "Same event" deduplication — MVP version without embeddings.
 *
 * BR-002 (PROPOSED): real matching will combine a time window AND a
 * multilingual embedding similarity (pgvector). Until the LLM model is
 * chosen (Architecture §11), it is approximated by a normalized title key +
 * a time window. Default values below, to be decided.
 */

/** Fast matching key derived from the title (normalized, no punctuation). */
export function computeDedupKey(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 12)
    .join(' ');
}
