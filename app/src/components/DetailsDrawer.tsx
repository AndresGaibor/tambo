import { useEffect, useRef, useState, useMemo } from "react";
import { Copy, Loader2, Power, X, HardDrive, Cpu, Users, Calculator, Zap } from "lucide-react";
import { findApp } from "../schema";
import { sablierRemainingMs, sablierWord, useStore } from "../store";
import { clockOf, fmtBytes, fmtCpu } from "../lib/format";
import { appStatus } from "../lib/status";
import { AppIdentity } from "./AppIdentity";
import { StatusMark } from "./StatusMark";
import styles from "./DetailsDrawer.module.css";

/**
 * Panel de detalles técnicos: URL completa, unidad systemd, recursos y
 * estado con su última comprobación. Los recursos de una unidad compartida
 * no se atribuyen a cada app: se explica qué abarcan.
 */
export function DetailsDrawer() {
  const details = useStore((s) => s.details);
  const config = useStore((s) => s.config);
  const health = useStore((s) => s.health);
  const services = useStore((s) => s.services);
  const close = useStore((s) => s.openDetails);
  const powerAction = useStore((s) => s.powerAction);
  const closeDrawer = useStore((s) => s.closeDrawer);
  const ref = useRef<HTMLElement>(null);
  const openerRef = useRef<Element | null>(null);
  const [copied, setCopied] = useState(false);
  const [powering, setPowering] = useState(false);
  const [powerError, setPowerError] = useState(false);
  const [now, setNow] = useState(Date.now());
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!details.appId) return;
    openerRef.current = document.activeElement;
    requestAnimationFrame(() => ref.current?.focus());
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.isComposing) {
        close(null);
        (openerRef.current as HTMLElement | null)?.focus?.();
        return;
      }
      // Trampa de foco: Tab y Shift+Tab no salen del panel.
      if (event.key === "Tab" && ref.current) {
        const focusable = ref.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [details.appId, close]);

  if (!details.appId) return null;
  const found = config ? findApp(config, details.appId) : null;
  if (!found) return null;
  const { app, group } = found;
  const entry = health[app.id];
  const service = services[app.id];
  const status = appStatus(app, entry, service, now);
  const hasOwnMetrics = !!service && service.memoryBytes != null && !service.shared;
  const sablier = service?.sablier;

  const onPower = async () => {
    if (powering) return;
    const action = service?.state === "active" ? "stop" : "start";
    if (action === "stop" && service?.shared && service.shared > 1) {
      const otherApps =
        config?.groups
          .flatMap((entry) => entry.apps)
          .filter((entry) => entry.id !== app.id && entry.service === app.service)
          .map((entry) => entry.name)
          .join(", ") || `${service.shared - 1} aplicaciones más`;
      if (
        !window.confirm(
          `Suspender «${app.name}» también detendrá ${otherApps}, porque comparten el mismo servicio. ¿Continuar?`,
        )
      ) {
        return;
      }
    }
    setPowering(true);
    setPowerError(false);
    try {
      await powerAction(app.id, action);
      if (action === "start") {
        const refresh = () => {
          void useStore.getState().loadServices();
          void useStore.getState().loadHealth();
        };
        refresh();
        [3000, 6000, 10000].forEach((delay) => window.setTimeout(refresh, delay));
      }
    } catch {
      setPowerError(true);
      window.setTimeout(() => setPowerError(false), 4000);
    } finally {
      setPowering(false);
    }
  };

  // La vigencia y la sesión de Sablier envejecen mientras el panel está abierto.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(app.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1_500);
    } catch {
      // sin permiso de portapapeles no hay nada más que hacer
    }
  };

  // Calcular desglose estimado para unidades compartidas
  const sharedBreakdown = useMemo(() => {
    if (!service?.shared || service.shared <= 1 || !service.memoryBytes) return null;
    const count = service.shared;
    const memPerApp = Math.round(service.memoryBytes / count);
    const cpuPerApp = service.cpuPercent ? service.cpuPercent / count : 0;
    // Buscar qué apps comparten esta unidad
    const sharedApps =
      config?.groups.flatMap((g) => g.apps).filter((a) => a.service === app.service) ?? [];
    return {
      count,
      totalMem: service.memoryBytes,
      totalCpu: service.cpuPercent ?? 0,
      memPerApp,
      cpuPerApp,
      sharedApps: sharedApps.map((a) => a.name),
    };
  }, [service, config]);

  return (
    <>
      <div
        className="drawer-backdrop"
        onClick={() => {
          close(null);
          (openerRef.current as HTMLElement | null)?.focus?.();
        }}
        aria-hidden="true"
      />
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label={`Detalles de ${app.name}`}
        tabIndex={-1}
        ref={ref}
        onTouchStart={(e) => {
          const t = e.touches[0];
          touchStart.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          if (!touchStart.current) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - touchStart.current.x;
          const dy = t.clientY - touchStart.current.y;
          touchStart.current = null;
          // Swipe hacia la derecha para cerrar (en móvil, el drawer entra desde la derecha).
          if (dx > 60 && Math.abs(dy) < 40) {
            close(null);
            (openerRef.current as HTMLElement | null)?.focus?.();
          }
        }}
      >
        <header className="drawer-head">
          <AppIdentity app={app} size={40} radius={10} />
          <h2 className="drawer-title">{app.name}</h2>
          <button
            type="button"
            className="btn btn-icon btn-ghost"
            aria-label="Cerrar detalles"
            onClick={() => {
              close(null);
              (openerRef.current as HTMLElement | null)?.focus?.();
            }}
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </header>
        <div className="drawer-body">
          <p className={styles.status} data-tone={status.key}>
            <StatusMark status={status.key} size={16} />
            {status.label}
          </p>
          <p className={styles.note}>{status.detail}</p>

          <div className="field">
            <label htmlFor="d-url">URL</label>
            <div className={styles.row}>
              <input id="d-url" readOnly value={app.url} className="details-mono" />
              <button
                type="button"
                className="btn btn-icon"
                aria-label="Copiar URL"
                onClick={() => void copy()}
              >
                <Copy size={15} strokeWidth={1.75} />
              </button>
            </div>
            {copied && (
              <span className="field-error" style={{ color: "var(--text-muted)" }}>
                Copiada
              </span>
            )}
          </div>

          <div className="field">
            <label>Grupo</label>
            <p className={styles.value}>{group.name}</p>
          </div>

          {app.service ? (
            <div className="field">
              <label>Unidad systemd</label>
              <p className={`${styles.value} ${styles.mono}`}>{app.service}</p>
              <p className={`${styles.value} ${styles.mono} ${styles.muted}`}>
                Estado: {service?.state ?? "desconocido"}
              </p>
            </div>
          ) : (
            <div className="field">
              <label>Recursos</label>
              <p className={`${styles.value} ${styles.muted}`}>
                No disponible: la app no declara unidad systemd.
              </p>
            </div>
          )}

          {sablier && (
            <div className="field" role="status" aria-live="polite">
              <label>Escala a cero (Sablier)</label>
              <p className={styles.value}>
                <span
                  className={styles.sablierState}
                  data-tone={sablier.sessionActive ? "on" : "off"}
                >
                  <Zap size={13} strokeWidth={1.75} aria-hidden="true" />
                  {sablier.sessionActive && sablierRemainingMs(sablier, now) > 0
                    ? `En sesión · ${Math.max(1, Math.ceil(sablierRemainingMs(sablier, now) / 60_000))} min`
                    : sablierWord(sablier)}
                </span>
              </p>
              {sablier.sessionActive &&
                sablier.expiresAt &&
                sablierRemainingMs(sablier, now) > 0 && (
                  <div className={styles.sablierProgress} aria-hidden="true">
                    <div
                      className={styles.sablierProgressBar}
                      style={{
                        width: `${Math.max(2, Math.round((sablierRemainingMs(sablier, now) / ((sablier.sessionMinutes ?? 30) * 60_000)) * 100))}%`,
                        background:
                          sablierRemainingMs(sablier, now) /
                            ((sablier.sessionMinutes ?? 30) * 60_000) >
                          0.5
                            ? "var(--ok)"
                            : sablierRemainingMs(sablier, now) /
                                  ((sablier.sessionMinutes ?? 30) * 60_000) >
                                0.1
                              ? "var(--warn)"
                              : "var(--down)",
                      }}
                    />
                  </div>
                )}
              <dl className="server-pop-grid">
                <dt>Grupo</dt>
                <dd>{sablier.groups.length > 0 ? sablier.groups.join(", ") : "—"}</dd>
                <dt>Sesión</dt>
                <dd>{sablier.sessionMinutes ?? 30} min sin tráfico</dd>
                {sablier.expiresAt && (
                  <>
                    <dt>Vence</dt>
                    <dd>
                      {sablier.sessionActive
                        ? `en ${Math.floor(sablierRemainingMs(sablier, now) / 60_000)} min ${Math.floor((sablierRemainingMs(sablier, now) % 60_000) / 1_000)} s`
                        : clockOf(sablier.expiresAt)}
                    </dd>
                  </>
                )}
              </dl>
              <p className={`${styles.value} ${styles.muted}`}>
                {sablier.sessionActive
                  ? "La instancia está en sesión: Sablier la detiene y la devuelve a cero cuando la sesión termina."
                  : "Está suspendida a cero. Al abrir la aplicación, Sablier la despierta y abre una sesión nueva de 30 min."}
              </p>
              {powerError && (
                <p className={styles.value} style={{ color: "var(--down)" }}>
                  No se pudo despertar. Reintenta en unos segundos.
                </p>
              )}
            </div>
          )}

          <div className="field">
            <label>Recursos (RAM y CPU)</label>
            {hasOwnMetrics && service ? (
              <dl className="server-pop-grid">
                <dt>RAM</dt>
                <dd>
                  <div className={styles.resourceRow}>
                    <HardDrive size={14} strokeWidth={1.75} />
                    <span>{fmtBytes(service.memoryBytes ?? 0)}</span>
                    <span className={styles.resourceHint}>memoria anónima del cgroup</span>
                  </div>
                </dd>
                <dt>CPU</dt>
                <dd>
                  <div className={styles.resourceRow}>
                    <Cpu size={14} strokeWidth={1.75} />
                    <span>{fmtCpu(service.cpuPercent)}%</span>
                    <span className={styles.resourceHint}>del total de la VM (4 núcleos)</span>
                  </div>
                </dd>
              </dl>
            ) : service?.shared ? (
              <>
                <p className={`${styles.value} ${styles.muted}`}>
                  No disponible por app: la unidad <code>{app.service}</code> sirve a{" "}
                  {service.shared} apps y sus contadores son del conjunto. El total aparece en
                  Servidor OCI, en el encabezado.
                </p>
                {sharedBreakdown && (
                  <details className={styles.sharedBreakdown} open>
                    <summary>
                      <Users size={14} strokeWidth={1.75} />
                      Desglose estimado por app ({sharedBreakdown.count} apps)
                      <Calculator size={13} strokeWidth={1.75} />
                    </summary>
                    <dl className={styles.sharedBreakdownGrid}>
                      <dt>Total unidad</dt>
                      <dd className={styles.totalRow}>
                        <span>
                          <HardDrive size={13} strokeWidth={1.5} />
                          {fmtBytes(sharedBreakdown.totalMem)}
                        </span>
                        <span>
                          <Cpu size={13} strokeWidth={1.5} />
                          {sharedBreakdown.totalCpu > 0
                            ? fmtCpu(sharedBreakdown.totalCpu) + "%"
                            : "—"}
                        </span>
                      </dd>
                      <dt>Por app (reparto equitativo estimado)</dt>
                      <dd className={styles.perAppRow}>
                        <span>
                          <HardDrive size={13} strokeWidth={1.5} />
                          {fmtBytes(sharedBreakdown.memPerApp)} c/u
                        </span>
                        <span>
                          <Cpu size={13} strokeWidth={1.5} />
                          {sharedBreakdown.cpuPerApp > 0
                            ? fmtCpu(sharedBreakdown.cpuPerApp) + "% c/u"
                            : "—"}
                        </span>
                      </dd>
                      <dt>Apps en esta unidad</dt>
                      <dd className={styles.appsList}>
                        {sharedBreakdown.sharedApps.map((name, i) => (
                          <span key={i} className={styles.appTag}>
                            {name}
                          </span>
                        ))}
                      </dd>
                    </dl>
                    <p className={styles.breakdownNote}>
                      <em>Nota:</em> Los cgroups no distinguen entre procesos de distintas apps en
                      la misma unidad. El reparto equitativo es una estimación; el consumo real
                      puede variar según la carga de cada app.
                    </p>
                  </details>
                )}
              </>
            ) : (
              <p className={`${styles.value} ${styles.muted}`}>No disponible.</p>
            )}
          </div>

          {app.service && (
            <button
              type="button"
              className="btn"
              disabled={powering}
              onClick={() => void onPower()}
            >
              {powering ? (
                <>
                  <Loader2 size={15} strokeWidth={1.75} className="spin" />
                  {service?.state === "active" ? "Suspendiendo…" : "Reanudando…"}
                </>
              ) : (
                <>
                  <Power size={15} strokeWidth={1.75} />
                  {service?.state === "active" ? "Suspender servicio" : "Reanudar servicio"}
                </>
              )}
              {powerError && (
                <span className={styles.cardError} role="alert">
                  {service?.state === "active" ? "No se pudo suspender" : "No se pudo reanudar"}
                </span>
              )}
            </button>
          )}
          <button type="button" className="btn" onClick={closeDrawer}>
            Cerrar
          </button>
        </div>
      </aside>
    </>
  );
}
