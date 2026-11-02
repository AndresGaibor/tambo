import { X } from "lucide-react";
import type { EnvFilter, FilterCounts, StatusFilter } from "../lib/filters";
import { ENV_LABELS, appCountLabel } from "../lib/format";
import { STATUS_KEYS, STATUS_LABELS } from "../lib/status";
import styles from "./Filters.module.css";

const ENV_OPTIONS: { value: EnvFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "prod", label: ENV_LABELS.prod },
  { value: "dev", label: ENV_LABELS.dev },
  { value: "local", label: ENV_LABELS.local },
];

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  ...STATUS_KEYS.map((key) => ({ value: key, label: STATUS_LABELS[key] })),
];

function FilterOption({
  label,
  count,
  active,
  onSelect,
}: {
  label: string;
  count: number;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      className={`${styles.filterOption}${active ? ` ${styles.active}` : ""}`}
      aria-pressed={active}
      onClick={onSelect}
    >
      {label}
      <span className={styles.filterCount} aria-hidden="true">
        {count}
      </span>
    </button>
  );
}

/**
 * Dos filtros independientes que se combinan con AND, más la búsqueda.
 * Las cantidades se calculan en applyFilters con la otra dimensión fija.
 */
export function Filters({
  env,
  status,
  counts,
  active,
  visible,
  total,
  onEnv,
  onStatus,
  onClear,
}: {
  env: EnvFilter;
  status: StatusFilter;
  counts: FilterCounts;
  active: boolean;
  visible: number;
  total: number;
  onEnv: (value: EnvFilter) => void;
  onStatus: (value: StatusFilter) => void;
  onClear: () => void;
}) {
  return (
    <div className={styles.filters} role="group" aria-label="Filtros del catálogo">
      <div className={styles.filterGroup}>
        <span className={styles.filterLabel} id="filter-env-label">
          Entorno
        </span>
        <div className={styles.filterOptions} role="group" aria-labelledby="filter-env-label">
          {ENV_OPTIONS.map((option) => (
            <FilterOption
              key={option.value}
              label={option.label}
              count={counts.env[option.value]}
              active={env === option.value}
              onSelect={() => onEnv(option.value)}
            />
          ))}
        </div>
      </div>
      <div className={styles.filterGroup}>
        <span className={styles.filterLabel} id="filter-status-label">
          Estado
        </span>
        <div className={styles.filterOptions} role="group" aria-labelledby="filter-status-label">
          {STATUS_OPTIONS.map((option) => (
            <FilterOption
              key={option.value}
              label={option.label}
              count={counts.status[option.value]}
              active={status === option.value}
              onSelect={() => onStatus(option.value)}
            />
          ))}
        </div>
      </div>
      {active && (
        <div className={styles.filterTail}>
          <span className={styles.filterVisible} role="status">
            {visible} de {appCountLabel(total)}
          </span>
          <button type="button" className={`btn btn-ghost ${styles.filterClear}`} onClick={onClear}>
            <X size={14} strokeWidth={1.75} />
            Limpiar filtros
          </button>
        </div>
      )}
    </div>
  );
}
