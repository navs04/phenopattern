/** Pure state helpers for the symptom picker (add/remove chips, keyboard navigation of the suggestion list). */

export interface PickedTerm {
  id: string;
  name: string;
}

/** The API accepts at most 20 terms per request. */
export const MAX_TERMS = 20;

export function canAdd(selected: PickedTerm[], term: { id: string }, max = MAX_TERMS): boolean {
  return selected.length < max && !selected.some((t) => t.id === term.id);
}

/** Returns a NEW array with the term appended, or the same array if it cannot be added (duplicate or full). */
export function addTerm(selected: PickedTerm[], term: PickedTerm, max = MAX_TERMS): PickedTerm[] {
  return canAdd(selected, term, max) ? [...selected, { id: term.id, name: term.name }] : selected;
}

export function removeTerm(selected: PickedTerm[], id: string): PickedTerm[] {
  return selected.filter((t) => t.id !== id);
}

/** Hide suggestions that are already chosen. */
export function filterHits<T extends { id: string }>(hits: readonly T[], selected: PickedTerm[]): T[] {
  const chosen = new Set(selected.map((t) => t.id));
  return hits.filter((h) => !chosen.has(h.id));
}

export type NavKey = "ArrowDown" | "ArrowUp" | "Home" | "End";

/** Next highlighted option. -1 means "none". ArrowDown/Up wrap around, as in the ARIA combobox pattern. */
export function moveActive(current: number, count: number, key: NavKey): number {
  if (count <= 0) return -1;
  switch (key) {
    case "ArrowDown":
      return current < 0 || current >= count - 1 ? 0 : current + 1;
    case "ArrowUp":
      return current <= 0 ? count - 1 : current - 1;
    case "Home":
      return 0;
    case "End":
      return count - 1;
  }
}

export function canSubmit(selected: PickedTerm[]): boolean {
  return selected.length >= 1 && selected.length <= MAX_TERMS;
}
