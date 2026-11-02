import { Circle, CircleAlert, CircleCheck, CirclePause, type LucideIcon } from "lucide-react";
import type { StatusKey } from "../lib/status";
import styles from "./StatusMark.module.css";

const ICONS: Record<StatusKey, LucideIcon> = {
  available: CircleCheck,
  unresponsive: CircleAlert,
  suspended: CirclePause,
  unchecked: Circle,
};

/**
 * Señal visual del estado. El color lo hereda del contenedor con data-tone;
 * el texto siempre la acompaña. No depende solo del color.
 */
export function StatusMark({ status, size = 14 }: { status: StatusKey; size?: number }) {
  const Icon = ICONS[status];
  return (
    <Icon
      className={styles.mark}
      data-status={status}
      size={size}
      strokeWidth={2}
      aria-hidden="true"
    />
  );
}
