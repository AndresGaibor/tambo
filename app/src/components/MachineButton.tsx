import { useRef, useState } from "react";
import { Server } from "lucide-react";
import { MachinePanel } from "./MachinePanel";
import styles from "./MachineButton.module.css";

export function MachineButton() {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        type="button"
        className={`btn btn-ghost theme-btn ${styles.machineBtn}`}
        ref={anchorRef}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((value) => !value)}
        title="Recursos del servidor: CPU, RAM y unidades"
        aria-label="Recursos del servidor"
      >
        <Server size={16} strokeWidth={1.75} />
        <span className="btn-text">Recursos</span>
      </button>
      {open && <MachinePanel onClose={() => setOpen(false)} anchorRef={anchorRef} />}
    </>
  );
}
