"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { CloseIcon, SearchIcon } from "@/components/ui/icons";
import { addTerm, filterHits, MAX_TERMS, moveActive, removeTerm, type PickedTerm } from "@/lib/picker";
import { useTermSearch } from "@/lib/queries";
import type { TermHit } from "@/lib/types";
import { useDebounced } from "@/lib/use-debounced";

/**
 * HPO symptom picker: an ARIA combobox (type, arrow keys, Enter) with removable chips.
 * Only terms from the suggestion list can be added, so the API never receives free text.
 */
export function SymptomPicker({ selected, onChange }: { selected: PickedTerm[]; onChange: (next: PickedTerm[]) => void }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const inputId = useId();

  const search = useTermSearch(useDebounced(text, 200));
  const full = selected.length >= MAX_TERMS;
  const hits = filterHits(search.data ?? [], selected);
  const showList = open && text.trim().length >= 2 && !full;
  const optionId = (i: number) => `${listId}-opt-${i}`;

  function choose(hit: TermHit) {
    onChange(addTerm(selected, { id: hit.id, name: hit.name }));
    setText("");
    setActive(-1);
    setOpen(false);
    inputRef.current?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      setActive(moveActive(active, hits.length, e.key));
    } else if (e.key === "Enter" && showList && active >= 0 && hits[active]) {
      e.preventDefault();
      choose(hits[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
    }
  }

  return (
    <div>
      <label htmlFor={inputId} className="text-sm font-medium">
        Add a symptom
      </label>
      <div className="relative mt-1.5">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
          autoComplete="off"
          disabled={full}
          maxLength={64}
          value={text}
          placeholder={full ? `You can add up to ${MAX_TERMS} symptoms` : "Start typing, e.g. “seizure” or “cleft palate”"}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className="h-12 w-full rounded-xl border border-border bg-card pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground disabled:opacity-60"
        />
        {showList ? (
          <ul
            id={listId}
            role="listbox"
            aria-label="Matching symptoms"
            className="glass absolute z-30 mt-2 max-h-72 w-full overflow-auto rounded-xl p-1 shadow-lift"
          >
            {search.isError ? (
              <li role="presentation" className="px-3 py-2 text-sm text-muted-foreground">Could not search right now. Please try again.</li>
            ) : search.isPending || (search.isFetching && hits.length === 0) ? (
              <li role="presentation" className="px-3 py-2 text-sm text-muted-foreground">Searching…</li>
            ) : hits.length === 0 ? (
              <li role="presentation" className="px-3 py-2 text-sm text-muted-foreground">No matching symptom. Try a simpler word.</li>
            ) : (
              hits.map((h, i) => (
                <li
                  key={h.id}
                  id={optionId(i)}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => {
                    e.preventDefault(); // keep focus in the input so blur does not close the list first
                    choose(h);
                  }}
                  onMouseEnter={() => setActive(i)}
                  className={`cursor-pointer rounded-lg px-3 py-2 text-sm ${i === active ? "bg-primary/10 text-foreground" : "text-foreground"}`}
                >
                  <span className="font-medium">{h.name}</span>
                  {h.matched_synonym ? <span className="ml-2 text-xs text-muted-foreground">also called “{h.matched_synonym}”</span> : null}
                </li>
              ))
            )}
          </ul>
        ) : null}
      </div>
      <p role="status" className="sr-only">
        {showList && !search.isPending ? `${hits.length} suggestions` : ""}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {selected.length === 0 ? (
          <p className="text-sm text-muted-foreground">No symptoms added yet.</p>
        ) : (
          <ul aria-label="Your symptoms" className="flex flex-wrap gap-2">
            {selected.map((t) => (
              <li key={t.id} className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 py-1 pl-3 pr-1 text-sm text-primary">
                {t.name}
                <button
                  type="button"
                  aria-label={`Remove ${t.name}`}
                  onClick={() => onChange(removeTerm(selected, t.id))}
                  className="rounded-full p-1 hover:bg-primary/20"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {selected.length > 1 ? (
          <Button variant="ghost" size="sm" onClick={() => onChange([])}>
            Clear all
          </Button>
        ) : null}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {selected.length} of {MAX_TERMS} symptoms
      </p>
    </div>
  );
}
