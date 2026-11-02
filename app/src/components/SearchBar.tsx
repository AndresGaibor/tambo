import { useMemo } from "react";
import { Search, X } from "lucide-react";
import { useStore } from "../store";
import { filterGroups, firstMatch } from "../lib/search";
import { openApp } from "../lib/format";
import styles from "./SearchBar.module.css";

export function SearchBar() {
  const query = useStore((s) => s.query);
  const setQuery = useStore((s) => s.setQuery);
  const config = useStore((s) => s.config);
  const filtered = useMemo(() => filterGroups(config?.groups ?? [], query), [config, query]);
  const isMac = useMemo(
    () => /mac|iphone|ipad/i.test(navigator.platform ?? navigator.userAgent),
    [],
  );

  return (
    <div className={styles.search} id="portal-search">
      <span className={styles.icon}>
        <Search size={16} strokeWidth={1.75} />
      </span>
      <input
        data-search-input
        type="text"
        placeholder="Buscar aplicaciones…"
        aria-label="Buscar aplicaciones"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Enter") {
            const app = firstMatch(filtered);
            const openIn = useStore.getState().config?.settings.openIn ?? "newTab";
            if (app) openApp(app, openIn);
          }
          if (event.key === "Escape") {
            if (query) setQuery("");
            else event.currentTarget.blur();
          }
        }}
      />
      {query ? (
        <button
          type="button"
          className={styles.clear}
          aria-label="Limpiar búsqueda"
          onClick={() => setQuery("")}
        >
          <X size={14} strokeWidth={1.75} />
        </button>
      ) : (
        <kbd className={styles.hint} aria-hidden="true">
          {isMac ? "⌘K" : "Ctrl K"}
        </kbd>
      )}
    </div>
  );
}
