import spriteMarkup from "../assets/apps-sprite.svg?raw";
import type { AppEntry } from "../schema";
import { initialOf } from "../lib/format";
import styles from "./AppIdentity.module.css";

/**
 * Sprite incrustado una sola vez en el documento: los <use> apuntan a
 * fragmentos del mismo documento, que funcionan en todos los navegadores
 * (la referencia externa a archivo no siempre renderiza).
 */
export function AppIconSprite() {
  return <span hidden dangerouslySetInnerHTML={{ __html: spriteMarkup }} />;
}

/**
 * Identidad visual de una app, con la misma prioridad en anclados y
 * tarjetas:
 * 1. Logo propio declarado con "brand:" (p. ej. Storybook).
 * 2. Icono configurado en apps.json:
 *    - "tambo:<glifo>" del sprite incluido en /icons/apps/sprite.svg
 *      (trazo 1.75, currentColor neutro),
 *    - "lucide:<nombre>" de la biblioteca,
 *    - un emoji literal.
 * 3. Inicial del nombre como respaldo.
 * La portada es una propiedad independiente: nunca se recorta dentro del
 * cuadrado del icono. No se descargan favicons.
 */
export function AppIdentity({
  app,
  size = 36,
  radius = 9,
}: {
  app: AppEntry;
  size?: number;
  radius?: number;
}) {
  const style = {
    width: size,
    height: size,
    borderRadius: radius,
  } as React.CSSProperties;
  const glyph = Math.round(size * 0.6);

  // Logo oficial de una app (p. ej. Storybook): su color propio, sin teñir
  // de dorado ni del color del grupo.
  if (app.icon?.startsWith("brand:")) {
    const file = app.icon.slice("brand:".length);
    if (/^[a-z0-9-]+\.svg$/.test(file)) {
      return (
        <span className={`${styles.identity} ${styles.brand}`} style={style} aria-hidden="true">
          <img src={`/assets/brand/${file}`} alt="" loading="lazy" />
        </span>
      );
    }
  }

  if (app.icon?.startsWith("tambo:")) {
    const glyphId = app.icon.slice("tambo:".length);
    if (/^[a-z0-9-]+$/.test(glyphId)) {
      return (
        <span className={`${styles.identity} ${styles.glyph}`} style={style} aria-hidden="true">
          <svg width={glyph} height={glyph} viewBox="0 0 24 24">
            <use href={`#tambo-${glyphId}`} />
          </svg>
        </span>
      );
    }
  }

  if (app.icon?.startsWith("lucide:")) {
    return (
      <span className={`${styles.identity} ${styles.glyph}`} style={style} aria-hidden="true">
        <TamboLucide name={app.icon.slice("lucide:".length)} glyph={glyph} />
      </span>
    );
  }

  if (app.icon) {
    return (
      <span className={styles.identity} style={style} aria-hidden="true">
        <span style={{ fontSize: Math.round(size * 0.52) }}>{app.icon}</span>
      </span>
    );
  }

  return (
    <span className={`${styles.identity} ${styles.icon}`} style={style} aria-hidden="true">
      <span style={{ fontSize: Math.round(size * 0.44) }}>{initialOf(app.name)}</span>
    </span>
  );
}

// lucide se resuelve por nombre con el mapa ya incluido en el bundle.
import { icons } from "lucide-react";
import type { ComponentType } from "react";

type LucideIcon = ComponentType<{ size?: number; strokeWidth?: number }>;

function TamboLucide({ name, glyph }: { name: string; glyph: number }) {
  const key = name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
  const Cmp = (icons as Record<string, LucideIcon>)[key];
  if (!Cmp) return null;
  return <Cmp size={glyph} strokeWidth={1.75} />;
}
