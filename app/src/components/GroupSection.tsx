import { memo, type ComponentType, type CSSProperties } from "react";
import { SortableContext, rectSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronDown, GripVertical, Plus, icons } from "lucide-react";
import type { Group } from "../schema";
import { useStore, type ViewMode } from "../store";
import { appCountLabel } from "../lib/format";
import { AppCard, type MenuPoint } from "./AppCard";
import { GroupSummary } from "./GroupSummary";
import styles from "./GroupSection.module.css";

function GroupIcon({ icon }: { icon?: string }) {
  if (!icon) return null;
  if (icon.startsWith("lucide:")) {
    const name = icon
      .slice("lucide:".length)
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join("");
    const Cmp = (icons as Record<string, ComponentType<{ size?: number; strokeWidth?: number }>>)[
      name
    ];
    return Cmp ? <Cmp size={18} strokeWidth={1.75} /> : null;
  }
  return <span aria-hidden="true">{icon}</span>;
}

function GroupSectionImpl({
  group,
  view,
  total,
  filtersActive = false,
  onOpenMenu,
}: {
  group: Group;
  view: ViewMode;
  /** Apps del proyecto antes de filtrar; solo se usa en la cabecera. */
  total?: number;
  filtersActive?: boolean;
  onOpenMenu: (app: Group["apps"][number], point: MenuPoint) => void;
}) {
  const collapsed = useStore((s) => s.collapsed.includes(group.id));
  const editing = useStore((s) => s.editing);
  const toggleCollapse = useStore((s) => s.toggleCollapse);
  const openDetails = useStore((s) => s.openDetails);
  const openDrawer = useStore((s) => s.openDrawer);
  const sortable = useSortable({ id: group.id, data: { type: "group" }, disabled: !editing });
  const visible = group.apps.length;
  const projectTotal = total ?? visible;
  const countLabel =
    filtersActive && visible !== projectTotal
      ? `${visible} de ${appCountLabel(projectTotal)}`
      : appCountLabel(projectTotal);

  return (
    <SortableContext
      id={group.id}
      items={group.apps.map((app) => app.id)}
      strategy={rectSortingStrategy}
    >
      <section
        ref={sortable.setNodeRef}
        className={`${styles.group}${collapsed ? ` ${styles.collapsed}` : ""}${sortable.isDragging ? " is-dragging" : ""}`}
        style={
          {
            transform: CSS.Transform.toString(sortable.transform),
            transition: sortable.transition,
          } as CSSProperties
        }
      >
        <header className={styles.head}>
          {editing && (
            <button
              type="button"
              className="card-action-btn drag-handle"
              aria-label={`Arrastrar grupo ${group.name}`}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
              }}
              {...sortable.attributes}
              {...sortable.listeners}
            >
              <GripVertical size={16} strokeWidth={1.75} />
            </button>
          )}
          <div className={styles.title}>
            {group.icon ? (
              <span className={styles.icon} aria-hidden="true">
                <GroupIcon icon={group.icon} />
              </span>
            ) : (
              <span className={styles.bar} aria-hidden="true" />
            )}
            <h2 className={styles.name}>{group.name}</h2>
            <span className={styles.count}>{countLabel}</span>
          </div>
          <div className={styles.meta}>
            <GroupSummary group={group} />
            <button
              type="button"
              className={`btn btn-icon btn-ghost ${styles.collapse}`}
              data-collapsed={collapsed ? "true" : "false"}
              aria-expanded={!collapsed}
              aria-label={collapsed ? `Expandir ${group.name}` : `Colapsar ${group.name}`}
              onClick={() => toggleCollapse(group.id)}
            >
              <ChevronDown size={18} strokeWidth={1.75} />
            </button>
          </div>
        </header>
        <div className={styles.grid}>
          {group.apps.length === 0 && !editing && (
            <p className={styles.empty}>
              Sin aplicaciones en este grupo. Activa el modo edición para agregar.
            </p>
          )}
          {group.apps.map((app) => (
            <AppCard
              key={app.id}
              app={app}
              group={group}
              view={view}
              onOpenMenu={onOpenMenu}
              onOpenDetails={openDetails}
            />
          ))}
          {editing && (
            <button
              type="button"
              className={styles.addCard}
              onClick={() => openDrawer({ mode: "app", appId: null, groupId: group.id })}
            >
              <Plus size={16} strokeWidth={1.75} /> Agregar aplicación
            </button>
          )}
        </div>
      </section>
    </SortableContext>
  );
}

export const GroupSection = memo(GroupSectionImpl);
