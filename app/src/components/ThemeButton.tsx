import { Monitor, Moon, Sun } from "lucide-react";
import { useStore } from "../store";

export function ThemeButton() {
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const label = theme === "system" ? "Sistema" : theme === "dark" ? "Oscuro" : "Claro";
  return (
    <button
      type="button"
      className="btn btn-ghost theme-btn"
      onClick={() => setTheme(theme === "system" ? "light" : theme === "light" ? "dark" : "system")}
      aria-label={`Tema: ${label}. Activar cambia al siguiente tema`}
      title={`Tema: ${label}`}
    >
      {theme === "system" ? (
        <Monitor size={16} strokeWidth={1.75} />
      ) : theme === "dark" ? (
        <Moon size={16} strokeWidth={1.75} />
      ) : (
        <Sun size={16} strokeWidth={1.75} />
      )}
      <span className="btn-text">{label}</span>
    </button>
  );
}
