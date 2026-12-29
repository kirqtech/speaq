/**
 * Escapes SQL LIKE/ILIKE wildcard metacharacters (`\`, `%`, `_`) so caller
 * input is matched literally when paired with `ESCAPE '\'`.
 */
export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, "\\$&");
}
