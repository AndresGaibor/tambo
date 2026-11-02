import groupStyles from "./GroupSection.module.css";
import cardStyles from "./AppCard.module.css";
import appStyles from "../App.module.css";
import styles from "./SkeletonBoard.module.css";

/** Esqueleto de tarjeta para el estado de carga inicial. */
export function SkeletonCard() {
  return (
    <div className={`${cardStyles.card} ${styles.skeletonCard}`} aria-hidden="true">
      <div className={styles.cover} />
      <div className={styles.body}>
        <div className={`${styles.line} ${styles.title}`} />
        <div className={`${styles.line} ${styles.desc}`} />
        <div className={`${styles.line} ${styles.foot}`} />
      </div>
    </div>
  );
}

/** Tablero esqueleto mostrado mientras carga la configuración. */
export function SkeletonBoard() {
  return (
    <div className={appStyles.main} data-view="grid">
      <section className={groupStyles.group}>
        <header className={groupStyles.head}>
          <span className={groupStyles.bar} />
          <h2 className={groupStyles.name}>Cargando…</h2>
        </header>
        <div className={groupStyles.grid}>
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </section>
    </div>
  );
}
