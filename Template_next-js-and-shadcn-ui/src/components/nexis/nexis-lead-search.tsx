"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import type { LeadSearchHit } from "@/lib/nexis/lead-search";
import { leadDetailPath, leadEmailDetailPath } from "@/lib/nexis/lead-routes";

export function NexisLeadSearch() {
  const router = useRouter();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<LeadSearchHit[]>([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const loadResults = useCallback(async (term: string) => {
    try {
      const res = await fetch(`/api/nexis/leads-search?q=${encodeURIComponent(term)}`, {
        credentials: "include",
      });
      if (!res.ok) {
        setResults([]);
        return;
      }
      const json = (await res.json()) as { results?: LeadSearchHit[] };
      setResults(json.results ?? []);
      setActiveIndex(0);
    } catch {
      setResults([]);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadResults(query);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [query, loadResults]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const goToHit = useCallback(
    (hit: LeadSearchHit) => {
      setOpen(false);
      setQuery("");
      setResults([]);

      if (hit.kind === "email" && hit.messageId) {
        router.push(leadEmailDetailPath(hit.leadId, hit.messageId, "contacts"));
        return;
      }

      router.push(leadDetailPath(hit.leadId, undefined, "contacts"));
    },
    [router],
  );

  const showResults = open && query.trim().length > 0;

  const onInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && results.length > 0) {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % results.length);
      return;
    }
    if (event.key === "ArrowUp" && results.length > 0) {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + results.length) % results.length);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const hit = results[activeIndex];
      if (hit) {
        goToHit(hit);
      }
      return;
    }
    if (event.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div className="search-wrap nexis-lead-search" ref={rootRef}>
      <div className="search nexis-lead-search__field">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4" />
        </svg>
        <input
          ref={inputRef}
          type="search"
          placeholder="Search Leads (Contacts), Email content or Subject"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onInputKeyDown}
          aria-label="Search leads, email subjects, and email content"
          aria-expanded={showResults}
          aria-controls={listId}
          aria-autocomplete="list"
          role="combobox"
          autoComplete="off"
        />
        <span className="kbd" aria-label="Keyboard shortcut Command K">
          ⌘
        </span>
      </div>

      {showResults ? (
        <div className="nexis-lead-search__panel card">
          {results.length > 0 ? (
            <ul id={listId} className="nexis-lead-search__results" role="listbox">
              {results.map((hit, index) => (
                <li key={hit.id} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={index === activeIndex}
                    className={`nexis-lead-search__option${index === activeIndex ? " nexis-lead-search__option--active" : ""}`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => goToHit(hit)}
                  >
                    {hit.kind === "email" ? (
                      <>
                        <span className="nexis-lead-search__name">{hit.subject ?? "(no subject)"}</span>
                        <span className="nexis-lead-search__email">
                          {hit.name} · {hit.preview || "Email"}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="nexis-lead-search__name">{hit.name}</span>
                        <span className="nexis-lead-search__email">{hit.email}</span>
                      </>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="nexis-lead-search__empty muted">No leads or emails match that search.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
