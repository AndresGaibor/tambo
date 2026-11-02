import type { HealthEntry } from "../../server/health";
import type { AppEntry, Group, ServiceEntry } from "../schema";
import { envOf } from "./format";
import { filterGroups } from "./search";
import { appStatus, type StatusKey } from "./status";

export type EnvFilter = "all" | "prod" | "dev" | "local";
export type StatusFilter = "all" | StatusKey;

export type FilterCounts = {
  env: Record<EnvFilter, number>;
  status: Record<StatusFilter, number>;
};

export type BoardGroup = { group: Group; total: number };

export type BoardResult = {
  groups: BoardGroup[];
  counts: FilterCounts;
  visible: number;
  total: number;
  active: boolean;
};

export function matchesEnv(app: AppEntry, env: EnvFilter): boolean {
  return env === "all" || envOf(app) === env;
}

/**
 * Aplica búsqueda, entorno y estado con AND y devuelve el tablero agrupado.
 *
 * Regla de las cantidades: cada opción muestra cuántas apps quedarían si se
 * eligiera, manteniendo fijas la búsqueda y la otra dimensión. Así «Todos»
 * en entorno cuenta las apps que pasan el estado activo, y «Todos» en estado
 * cuenta las que pasan el entorno activo. La cantidad nunca depende de la
 * propia opción.
 */
export function applyFilters({
  groups,
  query,
  env,
  status,
  health,
  services,
  now = Date.now(),
}: {
  groups: Group[];
  query: string;
  env: EnvFilter;
  status: StatusFilter;
  health: Record<string, HealthEntry>;
  services: Record<string, ServiceEntry>;
  now?: number;
}): BoardResult {
  const searched = filterGroups(groups, query);
  const totals = new Map(groups.map((group) => [group.id, group.apps.length]));
  const counts: FilterCounts = {
    env: { all: 0, prod: 0, dev: 0, local: 0 },
    status: { all: 0, available: 0, unresponsive: 0, suspended: 0, unchecked: 0 },
  };
  const result: BoardGroup[] = [];

  for (const group of searched) {
    const kept: AppEntry[] = [];
    for (const app of group.apps) {
      const envMatch = matchesEnv(app, env);
      const statusKey = appStatus(app, health[app.id], services[app.id], now).key;
      const statusMatch = status === "all" || statusKey === status;
      const envKey = envOf(app);

      if (statusMatch) {
        counts.env.all += 1;
        if (envKey === "prod" || envKey === "dev" || envKey === "local") {
          counts.env[envKey] += 1;
        }
      }
      if (envMatch) {
        counts.status.all += 1;
        counts.status[statusKey] += 1;
      }
      if (envMatch && statusMatch) kept.push(app);
    }
    if (kept.length > 0) {
      result.push({
        group: { ...group, apps: kept },
        total: totals.get(group.id) ?? kept.length,
      });
    }
  }

  return {
    groups: result,
    counts,
    visible: result.reduce((sum, entry) => sum + entry.group.apps.length, 0),
    total: groups.reduce((sum, group) => sum + group.apps.length, 0),
    active: query.trim().length > 0 || env !== "all" || status !== "all",
  };
}
