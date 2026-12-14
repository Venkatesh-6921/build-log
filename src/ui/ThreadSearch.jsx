import { useEffect, useRef } from "react";
import { Search, X } from "lucide-react";

// Search narrows the thread only. Press "/" anywhere to come here; Escape
// clears the words first, then leaves the field.
export function ThreadSearch({ query, found, onQuery }) {
  const inputRef = useRef(null);

  useEffect(() => {
    function onKey(event) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const active = document.activeElement;
      const typing =
        active &&
        (active.tagName === "INPUT" ||
          active.tagName === "TEXTAREA" ||
          active.isContentEditable);
      if (typing || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      inputRef.current?.focus();
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className={query ? "search is-active" : "search"}>
      <Search className="search__icon" size={16} strokeWidth={1.9} aria-hidden="true" />
      <label className="sr-only" htmlFor="thread-search">
        Search entries
      </label>
      <input
        id="thread-search"
        ref={inputRef}
        className="search__input"
        type="search"
        value={query}
        placeholder="Search the log"
        autoComplete="off"
        onChange={(event) => onQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          if (query) onQuery("");
          else event.currentTarget.blur();
        }}
      />
      {query.trim() ? (
        <span className="search__count" role="status">
          {found} found
        </span>
      ) : (
        <kbd className="search__key" aria-hidden="true">
          /
        </kbd>
      )}
      {query ? (
        <button
          className="search__clear"
          type="button"
          onClick={() => {
            onQuery("");
            inputRef.current?.focus();
          }}
          aria-label="Clear search"
          title="Clear search"
        >
          <X size={14} strokeWidth={2} />
        </button>
      ) : null}
    </div>
  );
}
