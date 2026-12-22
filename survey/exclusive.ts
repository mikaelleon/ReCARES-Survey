export function toggleMulti(
  current: string[] | undefined,
  optionId: string,
  exclusiveId?: string | readonly string[],
  maxNonExclusive?: number,
): string[] {
  const selected = current ?? [];
  const exclusive = toList(exclusiveId);

  if (exclusive.includes(optionId)) {
    return selected.includes(optionId) ? [] : [optionId];
  }

  if (selected.some((id) => exclusive.includes(id))) return selected;

  if (selected.includes(optionId)) return selected.filter((id) => id !== optionId);
  if (maxNonExclusive != null && selected.length >= maxNonExclusive) return [...selected];
  return [...selected, optionId];
}

export function optionDisabled(
  selected: string[] | undefined,
  optionId: string,
  exclusiveId?: string | readonly string[],
  maxNonExclusive?: number,
): boolean {
  const current = selected ?? [];
  const exclusive = toList(exclusiveId);
  const on = current.find((id) => exclusive.includes(id));
  if (on !== undefined) return optionId !== on;
  if (exclusive.includes(optionId)) return current.length > 0;
  return maxNonExclusive != null && !current.includes(optionId) && current.length >= maxNonExclusive;
}

function toList(ids: string | readonly string[] | undefined): readonly string[] {
  if (ids == null) return [];
  return typeof ids === 'string' ? [ids] : ids;
}

/** Every choice of a question that clears the others. */
export function exclusiveIdsOf(q: { exclusiveId?: string; alsoExclusiveIds?: string[] }): string[] {
  return [...(q.exclusiveId ? [q.exclusiveId] : []), ...(q.alsoExclusiveIds ?? [])];
}
