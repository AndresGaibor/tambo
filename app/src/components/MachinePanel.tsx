import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import {
  Activity,
  AlertTriangle,
  Cpu,
  Download,
  HardDrive,
  Maximize2,
  Minimize2,
  TrendingUp,
  Users,
  X,
  Zap,
} from "lucide-react";
import { sablierInstances, sablierWord, useStore } from "../store";
import { agoOf, clockOf, fmtBytes, fmtCpu } from "../lib/format";
import styles from "./MachinePanel.module.css";

export function MachinePanel({
  onClose,
  anchorRef,
}: {
  onClose: () => void;
  anchorRef: RefObject<HTMLButtonElement | null>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const machine = useStore((s) => s.machine);
  const services = useStore((s) => s.services);
  const healthUpdatedAt = useStore((s) => s.healthUpdatedAt);
  const history = useStore((s) => s.history);

  const [expandedServices, setExpandedServices] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [sablierOk, setSablierOk] = useState<boolean | null>(null);

  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      if (
        !ref.current?.contains(event.target as Node) &&
        !anchorRef.current?.contains(event.target as Node)
      ) {
        onClose();
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose, anchorRef]);

  // Comprobación periódica de Sablier: si no responde, las aplicaciones no escalarán
  // a cero automáticamente y hay que avisar.
  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      try {
        const res = await fetch("/api/sablier/health");
        const body = res.ok ? ((await res.json()) as { ok?: boolean }) : null;
        if (!cancelled) setSablierOk(body?.ok === true);
      } catch {
        if (!cancelled) setSablierOk(false);
      }
    };
    void check();
    const timer = window.setInterval(check, 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  // Origen real de las cifras: la VM oci (systemd y cgroups del host),
  // nunca el Mac del usuario.
  const unidades = Object.values(services).filter((entry) => entry.memoryBytes != null);
  const compartidas = unidades.filter((entry) => (entry.shared ?? 1) > 1).length;

  // Instancias que Sablier gestiona: unas están en sesión y otras suspendidas
  // a cero tras los 30 min sin tráfico.
  const sablier = sablierInstances(services);
  const sablierEnSesion = sablier.filter((entry) => entry.state.sessionActive).length;
  const sablierSinSesion = sablier.length - sablierEnSesion;
  // RAM que Sablier mantiene liberada al tener suspendidas las instancias.
  const sablierFreedBytes = sablier
    .filter((entry) => !entry.state.sessionActive)
    .reduce((sum, entry) => {
      const svc = Object.values(services).find((s) => s.unit === entry.unit);
      return sum + (svc?.memoryBytes ?? 0);
    }, 0);

  // Historial: minutos-app suspendidos en los últimos puntos disponibles.
  const historyPoints = history.slice(-60);
  const sleepingMinutes = Math.round(
    historyPoints.reduce((sum, point) => {
      const sablierUnits = Object.values(point.services ?? {}).filter(
        (s) => s.sablier && !s.sablier.sessionActive,
      );
      return sum + sablierUnits.length * (15 / 60);
    }, 0),
  );

  // Cálculo de porcentajes para barras de progreso
  const ramPercent = machine
    ? Math.min(100, Math.round((machine.memoryUsedBytes / machine.memoryTotalBytes) * 100))
    : 0;
  const cpuPercent = machine ? Math.min(100, Math.round(machine.cpuPercent ?? 0)) : 0;
  const loadPercent = machine
    ? Math.min(100, Math.round((machine.load1 / machine.cores) * 100))
    : 0;

  // Colores semánticos según uso
  const getUsageColor = (percent: number) => {
    if (percent >= 80) return "var(--down)";
    if (percent >= 60) return "var(--warn)";
    return "var(--ok)";
  };

  const ramColor = getUsageColor(ramPercent);
  const cpuColor = getUsageColor(cpuPercent);
  const loadColor = getUsageColor(loadPercent);

  // Preparar datos para sparklines (últimos 30 puntos)
  const sparklinePoints = useMemo(() => {
    return history.slice(-30).map((p, i) => ({
      x: i,
      cpu: p.cpuPercent ?? 0,
      ram: p.memoryTotalBytes > 0 ? Math.round((p.memoryUsedBytes / p.memoryTotalBytes) * 100) : 0,
      load:
        p.memoryTotalBytes > 0
          ? Math.min(100, Math.round((p.load1 / (p.memoryTotalBytes > 0 ? 4 : 4)) * 100))
          : 0,
    }));
  }, [history]);

  // Función para generar path SVG del sparkline
  const generateSparklinePath = (
    points: { x: number; cpu: number; ram: number; load: number }[],
    metric: "cpu" | "ram" | "load",
  ) => {
    if (points.length < 2) return "";
    const width = 120;
    const height = 30;
    const padding = 2;
    const xScale = (width - 2 * padding) / Math.max(1, points.length - 1);

    return points
      .map((p, i) => {
        const x = padding + i * xScale;
        const y = height - padding - (p[metric] / 100) * (height - 2 * padding);
        return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(" ");
  };

  const cpuPath = generateSparklinePath(sparklinePoints, "cpu");
  const ramPath = generateSparklinePath(sparklinePoints, "ram");
  const loadPath = generateSparklinePath(sparklinePoints, "load");

  // Total memory and CPU across all services
  const totalServiceMem = Object.values(services).reduce((sum, s) => sum + (s.memoryBytes ?? 0), 0);
  const totalServiceCpu = Object.values(services).reduce((sum, s) => sum + (s.cpuPercent ?? 0), 0);

  // Export CSV
  const handleExport = () => {
    setExporting(true);
    const rows = [
      [
        "timestamp",
        "cpu_percent",
        "ram_used_bytes",
        "ram_total_bytes",
        "load1",
        "unit",
        "memory_bytes",
        "cpu_percent",
      ],
      ...history.flatMap((p) =>
        Object.entries(p.services)
          .filter(([, s]) => s.memoryBytes != null)
          .map(([unit, s]) => [
            new Date(p.ts).toISOString(),
            p.cpuPercent ?? "",
            p.memoryUsedBytes,
            p.memoryTotalBytes,
            p.load1.toFixed(2),
            unit,
            s.memoryBytes ?? "",
            s.cpuPercent ?? "",
          ]),
      ),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tambo-resources-${new Date().toISOString().slice(0, 19).replace(/:/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setExporting(false);
  };

  return (
    <div
      className={`menu ${styles.panel}`}
      role="dialog"
      aria-label="Recursos del servidor"
      ref={ref}
    >
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <Activity size={18} strokeWidth={1.75} className={styles.icon} />
          <div>
            <p className={styles.title}>Recursos del servidor</p>
            <p className={styles.subtitle}>
              VM oci · {machine?.cores ?? 4} núcleos · {fmtBytes(machine?.memoryTotalBytes ?? 0)}{" "}
              totales
            </p>
          </div>
        </div>
        <div className="server-pop-header-actions">
          <button
            type="button"
            className="btn btn-icon btn-ghost server-pop-action"
            onClick={handleExport}
            aria-label="Exportar CSV"
            disabled={exporting}
            title="Exportar historial CSV"
          >
            <Download size={14} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            className={`btn btn-icon btn-ghost ${styles.close}`}
            onClick={onClose}
            aria-label="Cerrar"
          >
            <X size={14} strokeWidth={1.75} />
          </button>
        </div>
      </header>

      {machine ? (
        <>
          {sablierOk === false && (
            <div className={styles.banner} role="alert">
              <AlertTriangle size={14} strokeWidth={1.75} />
              Sablier no responde: las aplicaciones no escalarán a cero automáticamente.
            </div>
          )}
          <div className={styles.metrics}>
            {/* CPU Metric with Sparkline */}
            <div
              className={styles.metricCard}
              style={{ "--metric-color": cpuColor } as CSSProperties}
            >
              <div className={styles.metricHeader}>
                <div className={styles.metricLabel}>
                  <Cpu size={14} strokeWidth={1.75} />
                  <span>CPU</span>
                </div>
                <span className={styles.metricValue} style={{ color: cpuColor }}>
                  {fmtCpu(machine.cpuPercent)}%
                </span>
              </div>
              <div className="metric-sparkline">
                <svg width="120" height="30" viewBox="0 0 120 30" aria-hidden="true">
                  {cpuPath && (
                    <>
                      <path d={`${cpuPath} L 118 28 L 2 28 Z`} fill={cpuColor} fillOpacity="0.16" />
                      <path
                        d={cpuPath}
                        stroke={cpuColor}
                        strokeWidth="1.5"
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </>
                  )}
                </svg>
              </div>
              <div className={styles.metricBarTrack}>
                <div
                  className={styles.metricBar}
                  style={{
                    width: `${cpuPercent}%`,
                    backgroundColor: cpuColor,
                  }}
                />
              </div>
              <p className={styles.metricDetail}>
                {fmtCpu(machine.cpuPercent)}% de {machine.cores} núcleos · Carga:{" "}
                {machine.load1.toFixed(2)}
                {totalServiceCpu > 0 && <span> · Servicios: {fmtCpu(totalServiceCpu)}%</span>}
              </p>
            </div>

            {/* RAM Metric with Sparkline */}
            <div
              className={styles.metricCard}
              style={{ "--metric-color": ramColor } as CSSProperties}
            >
              <div className={styles.metricHeader}>
                <div className={styles.metricLabel}>
                  <HardDrive size={14} strokeWidth={1.75} />
                  <span>RAM</span>
                </div>
                <span className={styles.metricValue} style={{ color: ramColor }}>
                  {fmtBytes(machine.memoryUsedBytes)} / {fmtBytes(machine.memoryTotalBytes)}
                </span>
              </div>
              <div className="metric-sparkline">
                <svg width="120" height="30" viewBox="0 0 120 30" aria-hidden="true">
                  {ramPath && (
                    <>
                      <path d={`${ramPath} L 118 28 L 2 28 Z`} fill={ramColor} fillOpacity="0.16" />
                      <path
                        d={ramPath}
                        stroke={ramColor}
                        strokeWidth="1.5"
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </>
                  )}
                </svg>
              </div>
              <div className={styles.metricBarTrack}>
                <div
                  className={styles.metricBar}
                  style={{
                    width: `${ramPercent}%`,
                    backgroundColor: ramColor,
                  }}
                />
              </div>
              <p className={styles.metricDetail}>
                {fmtBytes(machine.memoryUsedBytes)} de {fmtBytes(machine.memoryTotalBytes)} (
                {ramPercent}%)
                {totalServiceMem > 0 && <span> · Servicios: {fmtBytes(totalServiceMem)}</span>}
              </p>
            </div>

            {/* Load Metric with Sparkline */}
            <div
              className={styles.metricCard}
              style={{ "--metric-color": loadColor } as CSSProperties}
            >
              <div className={styles.metricHeader}>
                <div className={styles.metricLabel}>
                  <Activity size={14} strokeWidth={1.75} />
                  <span>Carga</span>
                </div>
                <span className={styles.metricValue} style={{ color: loadColor }}>
                  {machine.load1.toFixed(2)}
                </span>
              </div>
              <div className="metric-sparkline">
                <svg width="120" height="30" viewBox="0 0 120 30" aria-hidden="true">
                  {loadPath && (
                    <>
                      <path
                        d={`${loadPath} L 118 28 L 2 28 Z`}
                        fill={loadColor}
                        fillOpacity="0.16"
                      />
                      <path
                        d={loadPath}
                        stroke={loadColor}
                        strokeWidth="1.5"
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </>
                  )}
                </svg>
              </div>
              <div className={styles.metricBarTrack}>
                <div
                  className={styles.metricBar}
                  style={{
                    width: `${loadPercent}%`,
                    backgroundColor: loadColor,
                  }}
                />
              </div>
              <p className={styles.metricDetail}>
                Load 1m: {machine.load1.toFixed(2)} de {machine.cores} ({loadPercent}%)
              </p>
            </div>
          </div>

          {/* Alertas de umbral */}
          {(cpuPercent >= 80 || ramPercent >= 80 || loadPercent >= 80) && (
            <div className="server-pop-alerts">
              {cpuPercent >= 80 && (
                <div className="alert alert-critical">
                  <Zap size={13} strokeWidth={1.75} />
                  <span>CPU crítica: {fmtCpu(machine.cpuPercent)}%</span>
                </div>
              )}
              {ramPercent >= 80 && (
                <div className="alert alert-critical">
                  <AlertTriangle size={13} strokeWidth={1.75} />
                  <span>RAM crítica: {ramPercent}%</span>
                </div>
              )}
              {loadPercent >= 80 && (
                <div className="alert alert-critical">
                  <TrendingUp size={13} strokeWidth={1.75} />
                  <span>Carga alta: {machine.load1.toFixed(2)}</span>
                </div>
              )}
              {cpuPercent >= 60 && cpuPercent < 80 && (
                <div className="alert alert-warning">
                  <Zap size={13} strokeWidth={1.75} />
                  <span>CPU alta: {fmtCpu(machine.cpuPercent)}%</span>
                </div>
              )}
              {ramPercent >= 60 && ramPercent < 80 && (
                <div className="alert alert-warning">
                  <AlertTriangle size={13} strokeWidth={1.75} />
                  <span>RAM alta: {ramPercent}%</span>
                </div>
              )}
            </div>
          )}

          {sablier.length > 0 && (
            <div className={styles.details}>
              <details className={styles.services} open={expandedServices}>
                <summary onClick={() => setExpandedServices(!expandedServices)}>
                  <span>
                    Sablier · {sablierSinSesion} sin sesión / {sablierEnSesion} en sesión
                  </span>
                  <span className="chevron">
                    {expandedServices ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
                  </span>
                </summary>
                <ul>
                  {sablier.map((entry) => (
                    <li key={entry.unit} className={styles.sablierRow}>
                      <code>{entry.unit.replace(/\.service$/, "")}</code>
                      <span className={styles.sablierGroup}>
                        {entry.state.groups.length > 0 ? entry.state.groups.join(", ") : "—"}
                      </span>
                      <span
                        className={styles.sablierStatus}
                        data-tone={entry.state.sessionActive ? "on" : "off"}
                      >
                        {sablierWord(entry.state)}
                      </span>
                    </li>
                  ))}
                </ul>
                {sablierSinSesion > 0 && sablierFreedBytes > 0 && (
                  <p className={styles.note}>
                    Sablier mantiene {sablierSinSesion} aplicaciones sin sesión, liberando ~
                    {fmtBytes(sablierFreedBytes)}.
                  </p>
                )}
                {sleepingMinutes > 0 && (
                  <p className={styles.note}>
                    Últimos 15 min: ~{sleepingMinutes} minutos de aplicación suspendidos (ahorro de
                    RAM).
                  </p>
                )}
                <p className={styles.note}>
                  <Zap size={13} strokeWidth={1.75} />
                  Escala a cero: tras 30 min sin tráfico Sablier detiene la instancia. Al abrir la
                  app, el portal pide a Sablier que la despierte y abra sesión.
                </p>
              </details>
            </div>
          )}

          <div className={styles.details}>
            <p className={styles.note}>
              <strong>Origen:</strong> contadores de systemd y cgroups del host de la VM (no el
              MacBook).
              <br />
              CPU: % del total de la máquina ({machine.cores} núcleos), delta entre muestreos de 15
              s. RAM: memoria usada del total.
              <br />
              Actualizado {agoOf(healthUpdatedAt)} ({clockOf(healthUpdatedAt)}).
            </p>
            {compartidas > 0 && (
              <p className={`${styles.note} ${styles.warning}`}>
                <AlertTriangle size={13} strokeWidth={1.75} />
                {compartidas} unidad(es) sirven a varias aplicaciones: su memoria y CPU son del
                conjunto y no se atribuyen a cada aplicación individual.
              </p>
            )}
            {Object.keys(services).length > 0 && (
              <details className={styles.services} open={expandedServices}>
                <summary onClick={() => setExpandedServices(!expandedServices)}>
                  <span>Unidades con métricas ({unidades.length})</span>
                  <span className="chevron">
                    {expandedServices ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
                  </span>
                </summary>
                <ul>
                  {Object.entries(services)
                    .filter(([, entry]) => entry.memoryBytes != null)
                    .sort(([, a], [, b]) => (b.memoryBytes ?? 0) - (a.memoryBytes ?? 0))
                    .map(([id, entry]) => {
                      const mem = entry.memoryBytes ?? 0;
                      const cpu = entry.cpuPercent ?? 0;
                      const memPct = machine?.memoryTotalBytes
                        ? Math.round((mem / machine.memoryTotalBytes) * 100)
                        : 0;
                      const cpuPct = machine?.cores ? Math.round((cpu / machine.cores) * 100) : 0;
                      const isShared = entry.shared && entry.shared > 1;
                      return (
                        <li key={id}>
                          <code>{id}</code>
                          <span className="mem-cell">
                            <HardDrive size={11} strokeWidth={1.5} />
                            {fmtBytes(mem)}
                            <span className="pct">({memPct}%)</span>
                          </span>
                          <span className="cpu-cell">
                            <Cpu size={11} strokeWidth={1.5} />
                            {fmtCpu(cpu)}%<span className="pct">({cpuPct}% total)</span>
                          </span>
                          {isShared && <span className={styles.sharedBadge}>×{entry.shared}</span>}
                          {isShared && (
                            <details className={styles.sharedUnit}>
                              <summary>
                                <Users size={11} strokeWidth={1.5} />
                                Desglose estimado ({entry.shared} aplicaciones)
                              </summary>
                              <dl className={styles.breakdownGrid}>
                                <dt>Total</dt>
                                <dd>
                                  <span>{fmtBytes(mem)}</span>
                                  <span>{cpu > 0 ? fmtCpu(cpu) + "%" : "—"}</span>
                                </dd>
                                <dt>Por aplicación (estimado)</dt>
                                <dd>
                                  <span>{fmtBytes(Math.round(mem / (entry.shared || 1)))} c/u</span>
                                  <span>
                                    {cpu > 0 ? fmtCpu(cpu / (entry.shared || 1)) + "% c/u" : "—"}
                                  </span>
                                </dd>
                              </dl>
                            </details>
                          )}
                        </li>
                      );
                    })}
                </ul>
              </details>
            )}
          </div>
        </>
      ) : (
        <div className={styles.empty}>
          <Activity size={32} strokeWidth={1.5} />
          <p>Sin datos del servidor todavía</p>
        </div>
      )}
    </div>
  );
}
