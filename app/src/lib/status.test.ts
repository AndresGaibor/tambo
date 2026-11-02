import { describe, expect, it } from "vite-plus/test";
import type { AppEntry } from "../schema";
import type { HealthEntry } from "../../server/health";
import type { ServiceEntry } from "../schema";
import { appStatus, statusCountLabel, statusCounts } from "./status";

function app(id: string, opts: { tags?: string[]; health?: boolean } = {}): AppEntry {
  return {
    id,
    name: id,
    url: "https://example.test",
    tags: opts.tags ?? [],
    pinned: false,
    cover: { kind: "auto" },
    ...(opts.health === false ? {} : { health: { url: "http://127.0.0.1:1/health" } }),
  };
}

function service(state: string, sablier?: ServiceEntry["sablier"]): ServiceEntry {
  return { unit: `${state}.service`, state, ...(sablier ? { sablier } : {}) };
}

const checkedAt = "2026-11-01T12:00:00.000Z";
const now = Date.parse("2026-11-01T12:00:30.000Z");

describe("appStatus", () => {
  it("usa Disponible cuando la comprobación confirma respuesta, aunque sea lenta", () => {
    const status = appStatus(app("uno"), { status: "up", ms: 1_500, checkedAt }, undefined, now);
    expect(status.key).toBe("available");
    expect(status.label).toBe("Disponible");

    expect(status.detail).toContain("respuesta lenta (1.5 s)");
    expect(status.detail).toContain("Comprobado hace 30 s");
  });

  it("usa Sin respuesta cuando la comprobación falla sin servicio que lo contradiga", () => {
    const status = appStatus(app("uno"), { status: "down", checkedAt }, undefined, now);
    expect(status.key).toBe("unresponsive");
    expect(status.label).toBe("Sin respuesta");
  });

  it("prioriza una suspensión real de Sablier sobre la última salud", () => {
    const status = appStatus(
      app("uno"),
      { status: "up", ms: 20, checkedAt },
      service("inactive", {
        sessionActive: false,
        status: "stopped",
        groups: [],
        managed: true,
      }),
      now,
    );
    expect(status.key).toBe("suspended");
    expect(status.label).toBe("Suspendida");
    expect(status.detail).toContain("Suspendida por Sablier");
  });

  it("trata una unidad systemd detenida como suspensión, no como fallo", () => {
    const status = appStatus(app("uno"), { status: "down", checkedAt }, service("inactive"), now);
    expect(status.key).toBe("suspended");
    expect(status.detail).toContain("Servicio detenido");
  });

  it("distingue una unidad que falló del fallo del monitor", () => {
    const status = appStatus(app("uno"), { status: "unknown" }, service("failed"), now);
    expect(status.key).toBe("unresponsive");
    expect(status.detail).toContain("El servicio systemd falló");
  });

  it("no oculta un fallo de systemd detrás de un bloque Sablier detenido", () => {
    const status = appStatus(
      app("uno"),
      { status: "unknown" },
      service("failed", {
        sessionActive: false,
        status: "stopped",
        groups: [],
        managed: true,
      }),
      now,
    );
    expect(status.key).toBe("unresponsive");
    expect(status.detail).toContain("El servicio systemd falló");
  });

  it("deja Sin comprobar una app sin comprobación configurada", () => {
    const status = appStatus(app("uno", { health: false }), undefined, undefined, now);
    expect(status.key).toBe("unchecked");
    expect(status.detail).toBe("Sin comprobación de salud configurada");
  });

  it("deja Sin comprobar una app con health pero sin resultado todavía", () => {
    const status = appStatus(app("uno"), undefined, undefined, now);
    expect(status.key).toBe("unchecked");
    expect(status.detail).toBe("Sin comprobar todavía");
  });
});

describe("statusCounts y etiquetas", () => {
  it("cuenta con la misma regla que las tarjetas", () => {
    const apps = [app("a"), app("b"), app("c"), app("d", { health: false })];
    const health: Record<string, HealthEntry> = {
      a: { status: "up", checkedAt },
      b: { status: "down", checkedAt },
    };
    const services: Record<string, ServiceEntry> = {
      c: service("inactive"),
    };
    expect(statusCounts(apps, health, services, now)).toEqual({
      available: 1,
      unresponsive: 1,
      suspended: 1,
      unchecked: 1,
    });
  });

  it("concuerda en singular y plural", () => {
    expect(statusCountLabel("available", 1)).toBe("1 disponible");
    expect(statusCountLabel("available", 2)).toBe("2 disponibles");
    expect(statusCountLabel("suspended", 1)).toBe("1 suspendida");
    expect(statusCountLabel("suspended", 3)).toBe("3 suspendidas");
    expect(statusCountLabel("unresponsive", 1)).toBe("1 sin respuesta");
  });
});
