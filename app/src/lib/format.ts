import type { AppEntry, Settings } from "../schema";

export function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

/** "1 aplicación" / "4 aplicaciones". Una sola regla para todos los conteos. */
export function countLabel(n: number, one: string, many: string): string {
  return `${n} ${plural(n, one, many)}`;
}

export function appCountLabel(n: number): string {
  return countLabel(n, "aplicación", "aplicaciones");
}

/** Inicial del nombre para portadas y anclados. */
export function initialOf(name: string): string {
  const [first] = Array.from(name.trim());
  return (first ?? "?").toUpperCase();
}

/** 3313725440 -> "3.1 GB"; 314572800 -> "300 MB" */
export function fmtBytes(bytes: number): string {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
  if (bytes >= 1024 ** 2) return `${Math.round(bytes / 1024 ** 2)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

/** Porcentaje de CPU legible; sin dato aún, guion. */
export function fmtCpu(percent: number | null | undefined): string {
  if (percent == null || Number.isNaN(percent)) return "—";
  return String(percent < 10 ? Math.round(percent * 10) / 10 : Math.round(percent));
}

/**
 * Entornos declarados en el catálogo. El primero presente en los tags es el
 * que se muestra y el que usan los filtros: un app nunca aparece con un
 * entorno distinto del que declara su etiqueta visible.
 */
export const ENV_TAGS = ["prod", "dev", "local", "pruebas", "personal"] as const;
export type EnvTag = (typeof ENV_TAGS)[number];

export const ENV_LABELS: Record<EnvTag, string> = {
  prod: "Producción",
  dev: "Desarrollo",
  local: "Local",
  pruebas: "Pruebas",
  personal: "Personal",
};

/** Primer tag de entorno declarado, si existe. */
export function envOf(app: { tags: string[] }): EnvTag | null {
  return (
    app.tags.find((tag): tag is EnvTag => (ENV_TAGS as readonly string[]).includes(tag)) ?? null
  );
}

/** Texto visible del entorno; null si la app no declara ninguno. */
export function envLabel(tag: EnvTag | null): string | null {
  return tag ? ENV_LABELS[tag] : null;
}

function relative(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.round(minutes / 60)} h`;
}

function timeOf(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
}

/** "hace 12 s" / "hace 3 min" a partir de un momento Date.now. */
export function agoOf(timestamp: number, now = Date.now()): string {
  if (!timestamp) return "nunca";
  return `hace ${relative(now - timestamp)}`;
}

/** Hora legible de la última actualización; "nunca" si no hubo. */
export function clockOf(timestamp: number): string {
  return timestamp ? timeOf(timestamp) : "nunca";
}

/** Abre una app según settings.openIn. Cmd o Ctrl con clic abre pestaña nueva. */
export function openApp(app: AppEntry, openIn: Settings["openIn"]): void {
  if (openIn === "sameWindow") {
    window.location.href = app.url;
  } else {
    window.open(app.url, "_blank", "noopener");
  }
}
