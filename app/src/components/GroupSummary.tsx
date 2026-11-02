import type { Group } from "../schema";
import { useStore } from "../store";
import { STATUS_KEYS, statusCountLabel, statusCounts } from "../lib/status";
import styles from "./GroupSummary.module.css";

/** Resumen compacto de estados de un grupo, con el mismo vocabulario que las tarjetas. */
export function GroupSummary({ group }: { group: Group }) {
  const services = useStore((s) => s.services);
  const health = useStore((s) => s.health);
  if (group.apps.length === 0) return null;

  const counts = statusCounts(group.apps, health, services);
  const items = STATUS_KEYS.filter((key) => counts[key] > 0);

  return (
    <div className={styles.summary} aria-label={`Estados de ${group.name}`}>
      {items.map((key) => (
        <span key={key} className={styles.item} data-status={key}>
          {statusCountLabel(key, counts[key])}
        </span>
      ))}
    </div>
  );
}
