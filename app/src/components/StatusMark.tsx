import { Circle, CircleAlert, CircleCheck, CirclePause, type LucideIcon } from "lucide-react";
import type { StatusKey } from "../lib/status";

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
      className={`status-mark status-mark-${status}`}
      size={size}
      strokeWidth={2}
      aria-hidden="true"
    />
  );
}
