import { useEffect, useRef, useState } from "react";
import { ChevronDown, LayoutGrid, Rows3 } from "lucide-react";
import { useStore, type ViewMode } from "../store";
import styles from "./ViewButton.module.css";

export function ViewButton() {
  const view = useStore((s) => s.view);
  const setView = useStore((s) => s.setView);
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (
        !ref.current?.contains(event.target as Node) &&
        !anchorRef.current?.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.isComposing) {
        setOpen(false);
        anchorRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const pick = (mode: ViewMode) => {
    setView(mode);
    setOpen(false);
    anchorRef.current?.focus();
  };

  return (
    <>
      <button
        type="button"
        className="btn btn-ghost theme-btn"
        ref={anchorRef}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Vista: ${view === "compact" ? "Compacta" : "Portadas"}. Cambiar`}
        title="Cambiar la vista de las tarjetas"
        onClick={() => setOpen((value) => !value)}
      >
        {view === "compact" ? (
          <LayoutGrid size={16} strokeWidth={1.75} />
        ) : (
          <Rows3 size={16} strokeWidth={1.75} />
        )}
        <span className="btn-text">{view === "compact" ? "Compacta" : "Portadas"}</span>
        <ChevronDown size={14} strokeWidth={1.75} className="chevron" />
      </button>
      {open && (
        <div className={`menu ${styles.viewPop}`} role="menu" aria-label="Vista" ref={ref}>
          <button
            type="button"
            className="menu-item"
            role="menuitemradio"
            aria-checked={view === "compact"}
            onClick={() => pick("compact")}
          >
            <LayoutGrid size={15} strokeWidth={1.75} /> Compacta
            {view === "compact" && (
              <span className={styles.viewCheck} aria-hidden="true">
                ✓
              </span>
            )}
          </button>
          <button
            type="button"
            className="menu-item"
            role="menuitemradio"
            aria-checked={view === "covers"}
            onClick={() => pick("covers")}
          >
            <Rows3 size={15} strokeWidth={1.75} /> Portadas
            {view === "covers" && (
              <span className={styles.viewCheck} aria-hidden="true">
                ✓
              </span>
            )}
          </button>
        </div>
      )}
    </>
  );
}
