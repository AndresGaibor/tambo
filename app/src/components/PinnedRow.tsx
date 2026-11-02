import { useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { useStore } from "../store";
import { appStatus } from "../lib/status";
import { AppIdentity } from "./AppIdentity";
import { StatusMark } from "./StatusMark";
import type { MenuPoint } from "./AppCard";
import type { AppEntry } from "../schema";
import styles from "./PinnedRow.module.css";

/** Fila de anclados: enlaces reales con acciones reales, nunca anidadas. */
export function PinnedRow({
  onOpenMenu,
}: {
  onOpenMenu: (app: AppEntry, point: MenuPoint) => void;
}) {
  const config = useStore((s) => s.config);
  const health = useStore((s) => s.health);
  const services = useStore((s) => s.services);
  const openIn = config?.settings.openIn ?? "newTab";
  const [menuFor, setMenuFor] = useState<string | null>(null);
  if (!config) return null;

  const pinned = config.groups
    .flatMap((group) => group.apps.map((app) => ({ app, group })))
    .filter(({ app }) => app.pinned)
    .slice(0, 9);
  if (pinned.length === 0) return null;

  return (
    <div className={styles.pinned}>
      <span className={styles.label}>Anclados</span>
      <div className={styles.row}>
        {pinned.map(({ app, group }) => {
          const status = appStatus(app, health[app.id], services[app.id]);
          return (
            <span key={app.id} className={styles.item}>
              <a
                className={styles.card}
                href={app.url}
                target={openIn === "newTab" ? "_blank" : undefined}
                rel="noopener"
                title={`${app.name} — ${group.name}. ${status.detail}`}
              >
                <AppIdentity app={app} size={32} radius={8} />
                <span className={styles.text}>
                  <span className={styles.name}>{app.name}</span>
                  <span className={styles.group}>{group.name}</span>
                </span>
                <span className={styles.status} data-tone={status.key} title={status.detail}>
                  <StatusMark status={status.key} size={12} />
                  {status.label}
                </span>
              </a>
              <button
                type="button"
                className={styles.menu}
                aria-label={`Menú de ${app.name}`}
                onClick={(event) => {
                  const rect = event.currentTarget.getBoundingClientRect();
                  onOpenMenu(app, { x: rect.left, y: rect.bottom + 6 });
                  setMenuFor(app.id);
                }}
                data-open={menuFor === app.id ? "true" : undefined}
              >
                <MoreHorizontal size={14} strokeWidth={1.75} />
              </button>
            </span>
          );
        })}
      </div>
    </div>
  );
}
