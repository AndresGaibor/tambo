import { useState } from "react";
import type { AppEntry } from "../schema";
import { generateCover } from "../lib/cover";
import { initialOf } from "../lib/format";
import styles from "./Cover.module.css";

/**
 * Portada de la vista "Portadas".
 * - shot, svg e image conservan su recurso; si la imagen falla, cae a la
 *   portada automática estable (nunca a un hueco).
 * - auto dibuja el patrón determinista con altura contenida: el patrón no
 *   es una captura del producto y no debe dominar la tarjeta.
 */
export function Cover({ app }: { app: AppEntry }) {
  const [failed, setFailed] = useState(false);
  const cover = app.cover;

  if ((cover.kind === "shot" || cover.kind === "svg" || cover.kind === "image") && !failed) {
    const src = cover.kind === "shot" ? `/shots/${app.id}.webp` : `/assets/${cover.src}`;
    // Las ilustraciones 3:1 del kit van como banda a su proporción exacta;
    // una captura real (16:10) se muestra completa.
    const band = cover.kind === "svg" && cover.src.startsWith("covers/");
    return (
      <img
        className={`${styles.img}${band ? ` ${styles.band}` : ""}`}
        data-band={band ? "true" : undefined}
        src={src}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
      />
    );
  }

  const label = cover.kind === "emoji" && !failed ? cover.value : initialOf(app.name);
  return (
    <span
      className={styles.auto}
      data-cover="auto"
      dangerouslySetInnerHTML={{ __html: generateCover({ id: app.id, label }) }}
    />
  );
}
