import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useStore } from "../store";
import { flattenApps } from "../schema";
import { agoOf, appCountLabel, clockOf, countLabel } from "../lib/format";
import { statusBreakdown, statusCounts } from "../lib/status";
import styles from "./GlobalStatus.module.css";

export function GlobalStatus() {
  const config = useStore((s) => s.config);
  const health = useStore((s) => s.health);
  const services = useStore((s) => s.services);
  const online = useStore((s) => s.online);
  const stale = useStore((s) => s.healthStale);
  const loadHealth = useStore((s) => s.loadHealth);
  const checkServices = useStore((s) => s.checkServices);
  const healthUpdatedAt = useStore((s) => s.healthUpdatedAt);
  const [refreshing, setRefreshing] = useState(false);
  const [, setTick] = useState(0);

  // «Actualizado hace…» debe envejecer sin esperar a la siguiente consulta.
  useEffect(() => {
    const timer = window.setInterval(() => setTick((value) => value + 1), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  if (!config) return null;
  const apps = flattenApps(config);
  const total = apps.length;
  const counts = statusCounts(apps, health, services);
  const hasHealth = Object.keys(health).length > 0;
  const summary = hasHealth
    ? `${countLabel(counts.available, "disponible", "disponibles")} de ${appCountLabel(total)}`
    : "Estados sin comprobar";
  const breakdown = statusBreakdown(counts);
  const refresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await checkServices();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <>
      {!online && <span className={styles.offline}>Sin conexión</span>}
      {stale && (
        <button
          type="button"
          className={styles.stale}
          onClick={() => void loadHealth()}
          title={`Última lectura: ${clockOf(healthUpdatedAt)}. Vuelve a leer el estado del servidor; no inicia una comprobación.`}
        >
          Datos desactualizados · Actualizar vista
        </button>
      )}
      <span
        className={styles.status}
        title={hasHealth ? `Resumen de estados: ${breakdown}` : summary}
      >
        <span className={styles.long}>{summary}</span>
        <span className={styles.short}>
          {counts.available}/{total}
        </span>
      </span>
      {healthUpdatedAt > 0 && (
        <span
          className={styles.checked}
          title="Momento en que la interfaz leyó el último estado del servidor. Actualizar la vista no inicia comprobaciones."
        >
          Vista {agoOf(healthUpdatedAt)}
        </span>
      )}
      <button
        type="button"
        className={`btn btn-ghost ${styles.refresh}`}
        aria-label={refreshing ? "Comprobando servicios" : "Comprobar servicios"}
        title="Pide al servidor que compruebe las URLs de las aplicaciones y después actualiza la vista"
        onClick={() => void refresh()}
        disabled={refreshing}
      >
        <RefreshCw size={14} strokeWidth={1.75} className={refreshing ? "spin" : undefined} />
        <span className="btn-text">{refreshing ? "Comprobando…" : "Comprobar servicios"}</span>
      </button>
    </>
  );
}
