import groupStyles from "./GroupSection.module.css";
import cardStyles from "./AppCard.module.css";

/** Esqueleto de tarjeta para el estado de carga inicial. */
export function SkeletonCard() {
  return (
    <div className={`${cardStyles.card} skeleton-card`} aria-hidden="true">
      <div className="skeleton-cover" />
      <div className="skeleton-body">
        <div className="skeleton-line skeleton-line-title" />
        <div className="skeleton-line skeleton-line-desc" />
        <div className="skeleton-line skeleton-line-foot" />
      </div>
    </div>
  );
}

/** Tablero esqueleto mostrado mientras carga la configuración. */
export function SkeletonBoard() {
  return (
    <div className="main" data-view="grid">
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
