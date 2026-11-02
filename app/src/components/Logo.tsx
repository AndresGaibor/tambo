import styles from "./Logo.module.css";

/** Módulo de la marca Tambo: cuatro copias rotadas dejan el centro abierto. */
export const TAMBO_MODULE_PATH =
  "M238 96H350C386 96 416 126 416 162V210H368V180C368 164 356 152 340 152H252C236 152 224 140 224 124V110C224 102 230 96 238 96Z";

const ROTATIONS = [0, 90, 180, 270] as const;

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg
      className={styles.logo}
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="var(--brand-jade)">
        {ROTATIONS.map((rotation) => (
          <path
            key={rotation}
            d={TAMBO_MODULE_PATH}
            transform={rotation === 0 ? undefined : `rotate(${rotation} 256 256)`}
          />
        ))}
      </g>
    </svg>
  );
}
