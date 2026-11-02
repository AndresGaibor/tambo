import { memo, useState, type CSSProperties, type MouseEvent } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Info, Loader2, MoreHorizontal } from "lucide-react";
import type { AppEntry, Group } from "../schema";
import { useStore, type ViewMode } from "../store";
import { appStatus } from "../lib/status";
import { agoOf, envLabel, envOf } from "../lib/format";
import { highlight } from "../lib/highlight";
import { Cover } from "./Cover";
import { AppIdentity } from "./AppIdentity";
import { StatusMark } from "./StatusMark";
import styles from "./AppCard.module.css";

export type MenuPoint = { x: number; y: number };

function AppCardImpl({
  app,
  group,
  view,
  onOpenMenu,
  onOpenDetails,
}: {
  app: AppEntry;
  group: Group;
  view: ViewMode;
  onOpenMenu: (app: AppEntry, point: MenuPoint) => void;
  onOpenDetails: (appId: string) => void;
}) {
  const health = useStore((s) => s.health[app.id]);
  const service = useStore((s) => (app.service ? s.services[app.id] : undefined));
  const query = useStore((s) => s.query);
  const powerAction = useStore((s) => s.powerAction);
  const [waking, setWaking] = useState(false);
  const editing = useStore((s) => s.editing);
  const selectedApps = useStore((s) => s.selectedApps);
  const toggleSelectApp = useStore((s) => s.toggleSelectApp);
  const openIn = useStore((s) => s.config?.settings.openIn ?? "newTab");
  const sortable = useSortable({
    id: app.id,
    data: { type: "app", groupId: group.id },
    disabled: !editing,
  });

  const stop = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const env = envOf(app);
  const envText = envLabel(env);
  const sablier = service?.sablier;
  const status = appStatus(app, health, service);

  const statusMeta = (
    <>
      <span
        className={styles.env}
        data-missing={envText ? undefined : "true"}
        title={
          envText ? `Entorno: ${envText}` : "La aplicación no declara un entorno en el catálogo"
        }
      >
        {envText ?? "Sin entorno"}
      </span>
      <span className={styles.metaSep} aria-hidden="true">
        ·
      </span>
      <span className={styles.statusInline} data-tone={status.key} title={status.detail}>
        <StatusMark status={status.key} size={12} />
        {status.label}
      </span>
      {status.checkedAt && (
        <>
          <span className={styles.metaSep} aria-hidden="true">
            ·
          </span>
          <span className={styles.metaAge} title={status.detail}>
            {agoOf(status.checkedAt)}
          </span>
        </>
      )}
    </>
  );

  // Botones hermanos del enlace, nunca anidados: la zona clicable grande la
  // da el ::after del enlace, y los botones viven por encima.
  const actions = (
    <div className={styles.actions}>
      {editing && (
        <button
          type="button"
          className={`card-action-btn${selectedApps.has(app.id) ? ` ${styles.selected}` : ""}`}
          aria-label={
            selectedApps.has(app.id) ? `Deseleccionar ${app.name}` : `Seleccionar ${app.name}`
          }
          aria-pressed={selectedApps.has(app.id)}
          onClick={(event) => {
            stop(event);
            toggleSelectApp(app.id);
          }}
        >
          <span className={styles.selectDot} />
        </button>
      )}
      <button
        type="button"
        className="card-action-btn"
        aria-label={`Detalles de ${app.name}`}
        title={`Detalles de ${app.name}`}
        onClick={(event) => {
          stop(event);
          onOpenDetails(app.id);
        }}
      >
        <Info size={16} strokeWidth={1.75} />
      </button>
      <button
        type="button"
        className="card-action-btn"
        aria-label={`Menú de ${app.name}`}
        onClick={(event) => {
          stop(event);
          const rect = event.currentTarget.getBoundingClientRect();
          onOpenMenu(app, { x: rect.left, y: rect.bottom + 6 });
        }}
      >
        <MoreHorizontal size={16} strokeWidth={1.75} />
      </button>
      {editing && (
        <button
          type="button"
          className="card-action-btn drag-handle"
          aria-label={`Arrastrar ${app.name}`}
          title="Arrastrar, o Espacio y flechas con teclado"
          onClick={stop}
          onContextMenu={stop}
          {...sortable.attributes}
          {...sortable.listeners}
        >
          <GripVertical size={16} strokeWidth={1.75} />
        </button>
      )}
    </div>
  );

  const onLinkClick = async (event: MouseEvent) => {
    // Si la app está suspendida por Sablier, la despertamos primero y luego
    // abrimos el enlace, para no mostrar una página caída.
    if (sablier && !sablier.sessionActive && app.service) {
      event.preventDefault();
      setWaking(true);
      const healthUrl = app.health?.url ?? "";
      const wakeUrl = `/wake.html?name=${encodeURIComponent(app.name)}&url=${encodeURIComponent(app.url)}&health=${encodeURIComponent(healthUrl)}`;
      // Abrir la pestaña de inmediato (sincrónico) para evitar que el
      // navegador bloquee la ventana emergente tras el await.
      const win = window.open(wakeUrl, "_blank", "noopener");
      try {
        await powerAction(app.id, "start");
        setWaking(false);
      } catch {
        setWaking(false);
        if (win) win.location.href = app.url;
      }
    }
  };

  const linkProps = {
    className: styles.link,
    href: app.url,
    target: openIn === "newTab" ? ("_blank" as const) : undefined,
    rel: "noopener",
    onClick: (event: MouseEvent) => void onLinkClick(event),
  };

  return (
    <div
      ref={sortable.setNodeRef}
      className={`${styles.card} ${view === "compact" ? styles.compact : styles.covers}${sortable.isDragging ? " is-dragging" : ""}`}
      style={
        {
          transform: CSS.Transform.toString(sortable.transform),
          transition: sortable.transition,
        } as CSSProperties
      }
      data-status={status.key}
      onContextMenu={(event) => {
        if ((event.target as HTMLElement).closest("a, button")) return;
        event.preventDefault();
        onOpenMenu(app, { x: event.clientX, y: event.clientY });
      }}
    >
      {view === "compact" ? (
        <a {...linkProps}>
          <span className={styles.head}>
            <AppIdentity app={app} size={40} radius={10} />
            <span className={styles.name}>{highlight(app.name, query)}</span>
          </span>
          {app.description && <span className="card-desc">{app.description}</span>}
          {/* Una sola fila de pie: entorno y estado. Los recursos siguen en el detalle. */}
          <span className={styles.foot}>{statusMeta}</span>
        </a>
      ) : (
        <a {...linkProps}>
          <span className={styles.cover}>
            <Cover app={app} />
          </span>
          <span className={styles.body}>
            <span className={styles.name}>{highlight(app.name, query)}</span>
            {app.description && <span className="card-desc">{app.description}</span>}
            <span className={styles.foot}>{statusMeta}</span>
          </span>
        </a>
      )}
      {waking && (
        <div className="wake-screen" role="status" aria-live="polite">
          <div className="wake-card">
            <AppIdentity app={app} size={56} radius={14} />
            <h2 className="wake-title">{app.name}</h2>
            <p className="wake-status">
              <Loader2 size={16} strokeWidth={1.75} className="spin" />
              Despertando la instancia…
            </p>
            <div className="wake-progress">
              <div className="wake-progress-bar" />
            </div>
            <p className="wake-hint">Se abrirá automáticamente cuando esté lista.</p>
          </div>
        </div>
      )}
      {actions}
    </div>
  );
}

export const AppCard = memo(AppCardImpl);
