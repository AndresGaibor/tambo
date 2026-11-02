import { describe, expect, it } from "vite-plus/test";
import type { HealthEntry } from "../../server/health";
import type { AppEntry, Group, ServiceEntry } from "../schema";
import type { EnvFilter, StatusFilter } from "./filters";
import { applyFilters, matchesEnv } from "./filters";

function app(id: string, tags: string[] = []): AppEntry {
  return {
    id,
    name: id,
    description: "",
    url: "https://example.test",
    tags,
    pinned: false,
    cover: { kind: "auto" },
    health: { url: "http://127.0.0.1:1/health" },
  };
}

const prodUp = app("prod-up", ["prod"]);
const prodSuspended = app("prod-suspended", ["prod"]);
const devUp = app("dev-up", ["dev"]);
const localDown = app("local-down", ["local"]);

const groups: Group[] = [
  { id: "uno", name: "Uno", color: "gold", apps: [prodUp, prodSuspended] },
  { id: "dos", name: "Dos", color: "teal", apps: [devUp, localDown] },
];

const checkedAt = "2026-11-01T12:00:00.000Z";
const health: Record<string, HealthEntry> = {
  "prod-up": { status: "up", checkedAt },
  "dev-up": { status: "up", checkedAt },
  "local-down": { status: "down", checkedAt },
};
const services: Record<string, ServiceEntry> = {
  "prod-suspended": { unit: "x.service", state: "inactive" },
};

function run(query: string, env: EnvFilter, status: StatusFilter) {
  return applyFilters({ groups, query, env, status, health, services });
}

describe("matchesEnv", () => {
  it("usa el primer tag de entorno, el mismo que se muestra", () => {
    expect(matchesEnv(app("multi", ["dev", "prod"]), "dev")).toBe(true);
    expect(matchesEnv(app("multi", ["dev", "prod"]), "prod")).toBe(false);
    expect(matchesEnv(app("local", ["local"]), "local")).toBe(true);
    expect(matchesEnv(app("local", ["local"]), "all")).toBe(true);
  });
});

describe("applyFilters", () => {
  it("combina entorno y estado con AND", () => {
    const result = run("", "prod", "suspended");
    expect(result.visible).toBe(1);
    expect(result.groups).toHaveLength(1);
    expect(result.groups[0].group.apps.map((entry) => entry.id)).toEqual(["prod-suspended"]);
    expect(result.groups[0].total).toBe(2);
    expect(result.active).toBe(true);
  });

  it("filtra el entorno Local sin sacarlo de Todos", () => {
    const local = run("", "local", "all");
    expect(local.visible).toBe(1);
    expect(local.groups[0].group.apps.map((entry) => entry.id)).toEqual(["local-down"]);
    expect(run("", "all", "all").counts.env.all).toBe(4);
  });

  it("combina la búsqueda con ambos filtros", () => {
    expect(run("dev", "dev", "available").visible).toBe(1);
    expect(run("prod", "dev", "available").visible).toBe(0);
    expect(run("prod", "prod", "available").visible).toBe(1);
  });

  it("cuenta cada opción con la otra dimensión fija", () => {
    const all = run("", "all", "all");
    expect(all.counts.env).toEqual({ all: 4, prod: 2, dev: 1, local: 1 });
    expect(all.counts.status).toEqual({
      all: 4,
      available: 2,
      unresponsive: 1,
      suspended: 1,
      unchecked: 0,
    });

    const byProd = run("", "prod", "all");
    expect(byProd.counts.status).toEqual({
      all: 2,
      available: 1,
      unresponsive: 0,
      suspended: 1,
      unchecked: 0,
    });
    // El entorno no se recalcula con su propia opción: sigue mostrando 4/2/1/1.
    expect(byProd.counts.env).toEqual({ all: 4, prod: 2, dev: 1, local: 1 });

    const byAvailable = run("", "all", "available");
    expect(byAvailable.counts.env).toEqual({ all: 2, prod: 1, dev: 1, local: 0 });
    expect(byAvailable.counts.status.all).toBe(4);
  });

  it("no confunde cero resultados con catálogo vacío", () => {
    const empty = run("", "prod", "unresponsive");
    expect(empty.visible).toBe(0);
    expect(empty.total).toBe(4);
    expect(empty.groups).toEqual([]);
    expect(empty.active).toBe(true);
  });

  it("marca filtros activos también con búsqueda sola", () => {
    expect(run("prod", "all", "all").active).toBe(true);
    expect(run("  ", "all", "all").active).toBe(false);
  });
});
