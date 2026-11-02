import { useEffect, useState } from "react";
import { HelpCircle, Pencil, Search, X } from "lucide-react";
import { Logo } from "./Logo";
import { ConfigIO } from "./ConfigIO";
import { useStore } from "../store";
import { SearchBar } from "./SearchBar";
import { ThemeButton } from "./ThemeButton";
import { ViewButton } from "./ViewButton";
import { MachineButton } from "./MachineButton";
import { GlobalStatus } from "./GlobalStatus";
import styles from "./Header.module.css";

export function Header() {
  const editing = useStore((s) => s.editing);
  const setEditing = useStore((s) => s.setEditing);
  const saveStatus = useStore((s) => s.saveStatus);
  const canUndo = useStore((s) => s.canUndo);
  const undo = useStore((s) => s.undo);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    if (!searchOpen) return;
    const frame = requestAnimationFrame(() => {
      document.querySelector<HTMLInputElement>("[data-search-input]")?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [searchOpen]);

  return (
    <header className={styles.header} data-search-open={searchOpen ? "true" : "false"}>
      <div className={styles.left}>
        <button
          type="button"
          className={`btn btn-icon btn-ghost ${styles.searchMobileBtn}`}
          aria-label={searchOpen ? "Cerrar búsqueda" : "Buscar"}
          aria-expanded={searchOpen}
          aria-controls="portal-search"
          onClick={() => setSearchOpen((open) => !open)}
        >
          {searchOpen ? (
            <X size={16} strokeWidth={1.75} />
          ) : (
            <Search size={16} strokeWidth={1.75} />
          )}
        </button>
        <span className={styles.brand}>
          <Logo />
          <h1>Tambo</h1>
        </span>
      </div>
      <div className={styles.search}>
        <SearchBar />
      </div>
      <div className={styles.right}>
        <GlobalStatus />
        <MachineButton />
        <ViewButton />
        <ThemeButton />
        <button
          type="button"
          className="btn btn-ghost theme-btn"
          aria-label="Ayuda"
          title="Ayuda y atajos de teclado"
          onClick={() =>
            window.dispatchEvent(new KeyboardEvent("keydown", { key: "?", bubbles: true }))
          }
        >
          <HelpCircle size={16} strokeWidth={1.75} />
          <span className="btn-text">Ayuda</span>
        </button>
        <button
          type="button"
          className={`btn btn-ghost edit-btn${editing ? " is-editing" : ""}`}
          aria-label={editing ? "Terminar edición" : "Editar accesos"}
          aria-pressed={editing}
          onClick={() => setEditing(!editing)}
        >
          <Pencil size={15} strokeWidth={1.75} />
          <span className="btn-text">{editing ? "Terminar edición" : "Editar accesos"}</span>
        </button>
        {editing && saveStatus !== "idle" && (
          <span
            className={`${styles.saveStatus}${saveStatus === "error" ? ` ${styles.saveError}` : ""}`}
            role="status"
          >
            {saveStatus === "saving" ? "Guardando…" : saveStatus === "saved" ? "Guardado" : "Error"}
          </span>
        )}
        {editing && <ConfigIO />}
        {editing && canUndo && (
          <button
            type="button"
            className="btn btn-ghost theme-btn"
            onClick={() => undo()}
            title="Deshacer último cambio (Ctrl+Z)"
          >
            Deshacer
          </button>
        )}
      </div>
    </header>
  );
}
