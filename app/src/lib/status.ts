import type { HealthEntry } from "../../server/health";
import type { AppEntry, ServiceEntry } from "../schema";
import { agoOf, clockOf, countLabel } from "./format";

/**
 * Vocabulario único de disponibilidad. Lo usan tarjetas, anclados, resúmenes
 * y filtros, para que un mismo hecho nunca tenga dos nombres.
 *
 * - available: la comprobación de salud confirmó respuesta.
 * - unresponsive: la comprobación falló o el servicio systemd falló. El
 *   contrato actual no distingue «monitor caído» de «app caída», así que no
 *   se inventa esa diferencia.
 * - suspended: hay una parada real (Sablier a cero o unidad systemd
 *   detenida); no es un fallo.
 * - unchecked: aún no existe resultado, o la app no declara health.
 */
export const STATUS_KEYS = ["available", "unresponsive", "suspended", "unchecked"] as const;
export type StatusKey = (typeof STATUS_KEYS)[number];

export const STATUS_LABELS: Record<StatusKey, string> = {
  available: "Disponible",
  unresponsive: "Sin respuesta",
  suspended: "Suspendida",
  unchecked: "Sin comprobar",
};

const STATUS_ONE: Record<StatusKey, string> = {
  available: "disponible",
  unresponsive: "sin respuesta",
  suspended: "suspendida",
  unchecked: "sin comprobar",
};

const STATUS_MANY: Record<StatusKey, string> = {
  available: "disponibles",
  unresponsive: "sin respuesta",
  suspended: "suspendidas",
  unchecked: "sin comprobar",
};

export type AppStatus = {
  key: StatusKey;
  label: string;
  /** Explicación para tooltip y lectores de pantalla, con la hora propia. */
  detail: string;
  checkedAt?: number;
};

/** Milisegundos legibles para el detalle de una comprobación lenta. */
export function fmtMs(ms: number): string {
  if (ms < 1_000) return `${Math.round(ms)} ms`;
  return `${(ms / 1_000).toFixed(1)} s`;
}

function status(key: StatusKey, detail: string, checkedAt?: number): AppStatus {
  return {
    key,
    label: STATUS_LABELS[key],
    detail,
    ...(checkedAt ? { checkedAt } : {}),
  };
}

function checkedDetail(checkedAt: number | undefined, now: number): string | null {
  if (!checkedAt) return null;
  return `Comprobado ${agoOf(checkedAt, now)} (${clockOf(checkedAt)})`;
}

/**
 * Estado efectivo de una app. El estado del servicio manda sobre la última
 * comprobación: una unidad detenida no puede estar disponible aunque la
 * comprobación anterior fuera buena.
 */
export function appStatus(
  app: AppEntry,
  entry: HealthEntry | undefined,
  service: ServiceEntry | undefined,
  now = Date.now(),
): AppStatus {
  const checkedAt = entry?.checkedAt ? Date.parse(entry.checkedAt) : undefined;
  const checked = checkedDetail(checkedAt, now);
  const sablier = service?.sablier;

  // Una unidad que falló es un fallo real, no una suspensión intencional.
  if (service?.state === "failed") {
    return status(
      "unresponsive",
      ["El servicio systemd falló", checked].filter(Boolean).join(" · "),
      checkedAt,
    );
  }

  if (sablier && !sablier.sessionActive) {
    const waking = sablier.status === "starting" || sablier.status === "pending";
    return status(
      "suspended",
      [waking ? "Suspendida por Sablier · despertando" : "Suspendida por Sablier", checked]
        .filter(Boolean)
        .join(" · "),
      checkedAt,
    );
  }

  if (service?.state === "inactive") {
    return status(
      "suspended",
      ["Servicio detenido", checked].filter(Boolean).join(" · "),
      checkedAt,
    );
  }

  if (entry?.status === "up") {
    const slow = entry.ms !== undefined && entry.ms >= 1_000;
    const latency =
      entry.ms !== undefined
        ? slow
          ? `respuesta lenta (${fmtMs(entry.ms)})`
          : `${fmtMs(entry.ms)}`
        : null;
    return status(
      "available",
      [latency, checked].filter(Boolean).join(" · ") || "Comprobación correcta",
      checkedAt,
    );
  }

  if (entry?.status === "down") {
    return status("unresponsive", checked ?? "La comprobación no obtuvo respuesta", checkedAt);
  }

  const detail = app.health
    ? (checked ?? "Sin comprobar todavía")
    : "Sin comprobación de salud configurada";
  return status("unchecked", detail);
}

/** Conteo por estado de un conjunto de apps, con la misma regla que las tarjetas. */
export function statusCounts(
  apps: AppEntry[],
  health: Record<string, HealthEntry>,
  services: Record<string, ServiceEntry>,
  now = Date.now(),
): Record<StatusKey, number> {
  const counts: Record<StatusKey, number> = {
    available: 0,
    unresponsive: 0,
    suspended: 0,
    unchecked: 0,
  };
  for (const app of apps) {
    counts[appStatus(app, health[app.id], services[app.id], now).key] += 1;
  }
  return counts;
}

/** "1 disponible" / "3 suspendidas". */
export function statusCountLabel(key: StatusKey, n: number): string {
  return countLabel(n, STATUS_ONE[key], STATUS_MANY[key]);
}

/** Resumen accesible de un conjunto de estados, omitiendo los ceros. */
export function statusBreakdown(counts: Record<StatusKey, number>): string {
  return STATUS_KEYS.filter((key) => counts[key] > 0)
    .map((key) => statusCountLabel(key, counts[key]))
    .join(" · ");
}
