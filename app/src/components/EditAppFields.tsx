import type { ChangeEvent } from "react";
import type { Cover, TamboConfig } from "../schema";
import styles from "./EditDrawer.module.css";

export type AppForm = {
  name: string;
  url: string;
  description: string;
  tags: string;
  pinned: boolean;
  coverKind: Cover["kind"];
  coverValue: string;
  coverSrc: string;
  healthUrl: string;
  healthExpect: string;
  service: string;
  sessionMinutes: string;
  icon: string;
};

export function EditAppFields({
  appForm,
  errors,
  config,
  groupId,
  setGroupId,
  isExisting,
  setApp,
  onUpload,
}: {
  appForm: AppForm;
  errors: Record<string, string>;
  config: TamboConfig | null;
  groupId: string;
  setGroupId: (id: string) => void;
  isExisting: boolean;
  setApp: (patch: Partial<AppForm>) => void;
  onUpload: (event: ChangeEvent<HTMLInputElement>) => Promise<void>;
}) {
  return (
    <>
      <div className="field">
        <label htmlFor="f-name">Nombre</label>
        <input
          id="f-name"
          value={appForm.name}
          onChange={(e) => setApp({ name: e.target.value })}
        />
        {errors.name && <span className="field-error">{errors.name}</span>}
      </div>
      <div className="field">
        <label htmlFor="f-url">URL</label>
        <input
          id="f-url"
          placeholder="https://"
          value={appForm.url}
          onChange={(e) => setApp({ url: e.target.value })}
        />
        {errors.url && <span className="field-error">{errors.url}</span>}
      </div>
      <div className="field">
        <label htmlFor="f-desc">Descripción (opcional)</label>
        <textarea
          id="f-desc"
          rows={2}
          maxLength={120}
          value={appForm.description}
          onChange={(e) => setApp({ description: e.target.value })}
        />
      </div>
      <div className="field">
        <label htmlFor="f-icon">Icono (opcional)</label>
        <input
          id="f-icon"
          placeholder="lucide:rocket o un emoji"
          value={appForm.icon}
          onChange={(e) => setApp({ icon: e.target.value })}
        />
        {errors.icon && <span className="field-error">{errors.icon}</span>}
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="f-group">{isExisting ? "Mover a grupo" : "Grupo"}</label>
          <select id="f-group" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
            {config?.groups.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="f-tags">Etiquetas (coma)</label>
          <input
            id="f-tags"
            placeholder="dev, prod"
            value={appForm.tags}
            onChange={(e) => setApp({ tags: e.target.value })}
          />
        </div>
      </div>
      <label className="field" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <input
          type="checkbox"
          checked={appForm.pinned}
          onChange={(e) => setApp({ pinned: e.target.checked })}
        />
        Anclada en la fila de anclados
      </label>
      <div className="field">
        <label>Portada</label>
        <div className={styles.kindRow}>
          {(["auto", "emoji", "upload", "shot"] as const).map((kind) => {
            const active =
              kind === "upload"
                ? appForm.coverKind === "svg" || appForm.coverKind === "image"
                : appForm.coverKind === kind;
            return (
              <button
                key={kind}
                type="button"
                className={styles.kindBtn}
                aria-pressed={active}
                onClick={() =>
                  setApp({
                    coverKind:
                      kind === "upload"
                        ? "image"
                        : kind === "emoji"
                          ? "emoji"
                          : kind === "shot"
                            ? "shot"
                            : "auto",
                  })
                }
              >
                {kind === "auto"
                  ? "Automática"
                  : kind === "emoji"
                    ? "Emoji"
                    : kind === "upload"
                      ? "SVG o imagen"
                      : "Captura"}
              </button>
            );
          })}
        </div>
        {appForm.coverKind === "emoji" && (
          <div className="field" style={{ marginTop: 8 }}>
            <input
              id="f-emoji"
              placeholder="🛠️"
              value={appForm.coverValue}
              onChange={(e) => setApp({ coverValue: e.target.value })}
            />
            {errors.coverValue && <span className="field-error">{errors.coverValue}</span>}
          </div>
        )}
        {(appForm.coverKind === "svg" || appForm.coverKind === "image") && (
          <div className="field" style={{ marginTop: 8 }}>
            <input
              id="f-upload"
              type="file"
              accept=".svg,.png,.webp"
              onChange={(e) => void onUpload(e)}
            />
            {appForm.coverSrc && (
              <span className="field-error" style={{ color: "var(--text-muted)" }}>
                {appForm.coverSrc}
              </span>
            )}
            {errors.coverSrc && <span className="field-error">{errors.coverSrc}</span>}
          </div>
        )}
      </div>
      <div className="field">
        <label htmlFor="f-health">URL de salud (opcional)</label>
        <input
          id="f-health"
          placeholder="http://127.0.0.1:3000"
          value={appForm.healthUrl}
          onChange={(e) => setApp({ healthUrl: e.target.value })}
        />
        {errors.health && <span className="field-error">{errors.health}</span>}
      </div>
      <div className="field">
        <label htmlFor="f-expect">Códigos esperados (opcional)</label>
        <input
          id="f-expect"
          placeholder="200-399 o 204"
          value={appForm.healthExpect}
          onChange={(e) => setApp({ healthExpect: e.target.value })}
        />
        {errors.healthExpect && <span className="field-error">{errors.healthExpect}</span>}
      </div>
      <div className="field">
        <label htmlFor="f-service">Unidad systemd (opcional)</label>
        <input
          id="f-service"
          placeholder="mi-app.service"
          value={appForm.service}
          onChange={(e) => setApp({ service: e.target.value })}
        />
        {errors.service && <span className="field-error">{errors.service}</span>}
      </div>
      <div className="field">
        <label htmlFor="f-session">Sesión Sablier (min, opcional)</label>
        <input
          id="f-session"
          type="number"
          min={1}
          max={240}
          placeholder="30"
          value={appForm.sessionMinutes}
          onChange={(e) => setApp({ sessionMinutes: e.target.value })}
        />
      </div>
    </>
  );
}
