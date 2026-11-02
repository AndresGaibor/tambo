import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Trash2, X } from "lucide-react";
import {
  configSchema,
  findApp,
  type AppEntry,
  type Cover,
  type Group,
  type GroupColor,
} from "../schema";
import { removeApp, removeGroup, uniqueId, upsertApp, upsertGroup } from "../lib/edit";
import { useStore } from "../store";
import styles from "./EditDrawer.module.css";
import { EditAppFields, type AppForm } from "./EditAppFields";
import { EditGroupFields } from "./EditGroupFields";

type GroupForm = { name: string; color: GroupColor; icon: string };

const EMPTY_APP: AppForm = {
  name: "",
  url: "",
  description: "",
  tags: "",
  pinned: false,
  coverKind: "auto",
  coverValue: "",
  coverSrc: "",
  healthUrl: "",
  healthExpect: "",
  service: "",
  sessionMinutes: "",
  icon: "",
};

function appToForm(app: AppEntry): AppForm {
  return {
    name: app.name,
    url: app.url,
    description: app.description ?? "",
    tags: app.tags.join(", "),
    pinned: app.pinned,
    coverKind: app.cover.kind,
    coverValue: app.cover.kind === "emoji" ? app.cover.value : "",
    coverSrc: app.cover.kind === "svg" || app.cover.kind === "image" ? app.cover.src : "",
    healthUrl: app.health?.url ?? "",
    healthExpect: !app.health?.expect
      ? ""
      : typeof app.health.expect === "number"
        ? String(app.health.expect)
        : `${app.health.expect[0]}-${app.health.expect[1]}`,
    service: app.service ?? "",
    sessionMinutes: app.sessionMinutes ? String(app.sessionMinutes) : "",
    icon: app.icon ?? "",
  };
}

function parseExpect(raw: string): number | [number, number] | null | undefined {
  const text = raw.trim();
  if (!text) return undefined;
  const range = /^(\d{3})\s*-\s*(\d{3})$/.exec(text);
  if (range) return [Number(range[1]), Number(range[2])];
  const code = /^(\d{3})$/.exec(text);
  if (code) return Number(code[1]);
  return null;
}

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.filter((part) => typeof part === "string").pop();
    if (typeof key === "string" && !errors[key]) errors[key] = issue.message;
  }
  return errors;
}

export function EditDrawer() {
  const drawer = useStore((s) => s.drawer);
  const config = useStore((s) => s.config);
  const saving = useStore((s) => s.saving);
  const conflict = useStore((s) => s.conflict);
  const saveError = useStore((s) => s.saveError);
  const closeDrawer = useStore((s) => s.closeDrawer);
  const save = useStore((s) => s.save);
  const resolveConflict = useStore((s) => s.resolveConflict);

  const [appForm, setAppForm] = useState<AppForm>(EMPTY_APP);
  const [groupForm, setGroupForm] = useState<GroupForm>({ name: "", color: "moss", icon: "" });
  const [groupId, setGroupId] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [initialApp, setInitialApp] = useState<AppForm>(EMPTY_APP);
  const [initialGroup, setInitialGroup] = useState<GroupForm>({
    name: "",
    color: "moss",
    icon: "",
  });
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    setErrors({});
    setUploadError(null);
    setConfirmDiscard(false);
    if (drawer.mode === "app") {
      const found = drawer.appId && config ? findApp(config, drawer.appId) : null;
      const snapshot = found ? appToForm(found.app) : EMPTY_APP;
      setAppForm(snapshot);
      setInitialApp(snapshot);
      setGroupId(drawer.groupId);
    } else if (drawer.mode === "group") {
      const group =
        drawer.groupId && config
          ? config.groups.find((candidate) => candidate.id === drawer.groupId)
          : null;
      const snapshot: GroupForm = group
        ? { name: group.name, color: group.color, icon: group.icon ?? "" }
        : { name: "", color: "moss", icon: "" };
      setGroupForm(snapshot);
      setInitialGroup(snapshot);
    }
  }, [drawer, config]);

  const setApp = (patch: Partial<AppForm>) => setAppForm((form) => ({ ...form, ...patch }));

  // Cierre con borrador pendiente: se pide confirmación antes de descartar.
  const requestClose = () => {
    const dirty = isApp
      ? JSON.stringify(appForm) !== JSON.stringify(initialApp)
      : JSON.stringify(groupForm) !== JSON.stringify(initialGroup);
    if (dirty && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    setConfirmDiscard(false);
    closeDrawer();
  };

  const buildApp = (): AppEntry | { errors: Record<string, string> } => {
    if (!config) return { errors: { name: "sin configuración" } };
    const existing = drawer.mode === "app" ? drawer.appId : null;
    const id = existing ?? uniqueId(config, appForm.name);
    const expect = parseExpect(appForm.healthExpect);
    if (expect === null)
      return { errors: { healthExpect: "usa un código (204) o un rango (200-399)" } };
    const cover: Cover | { errors: Record<string, string> } =
      appForm.coverKind === "emoji" && !appForm.coverValue.trim()
        ? { errors: { coverValue: "escribe un emoji" } }
        : appForm.coverKind === "svg" || appForm.coverKind === "image"
          ? appForm.coverSrc
            ? { kind: appForm.coverKind, src: appForm.coverSrc }
            : { errors: { coverSrc: "sube un archivo primero" } }
          : appForm.coverKind === "emoji"
            ? { kind: "emoji", value: appForm.coverValue.trim() }
            : appForm.coverKind === "shot"
              ? { kind: "shot" }
              : { kind: "auto" };
    if ("errors" in cover) return cover;
    const app: AppEntry = {
      id,
      name: appForm.name.trim(),
      url: appForm.url.trim(),
      tags: appForm.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean)
        .slice(0, 8),
      pinned: appForm.pinned,
      cover,
      ...(appForm.description.trim() ? { description: appForm.description.trim() } : {}),
      ...(appForm.healthUrl.trim()
        ? {
            health: {
              url: appForm.healthUrl.trim(),
              ...(expect !== undefined ? { expect } : {}),
            },
          }
        : {}),
      ...(appForm.service.trim() ? { service: appForm.service.trim() } : {}),
      ...(appForm.sessionMinutes.trim()
        ? { sessionMinutes: Number(appForm.sessionMinutes.trim()) }
        : {}),
      ...(appForm.icon.trim() ? { icon: appForm.icon.trim() } : {}),
    };
    return app;
  };

  const submitApp = async () => {
    if (!config || drawer.mode !== "app") return;
    const app = buildApp();
    if ("errors" in app) {
      setErrors(app.errors);
      return;
    }
    const next = upsertApp(config, app, groupId);
    const check = configSchema.safeParse(next);
    if (!check.success) {
      setErrors(fieldErrors(check.error.issues));
      return;
    }
    const ok = await save(check.data);
    if (ok) closeDrawer();
  };

  const submitGroup = async () => {
    if (!config || drawer.mode !== "group") return;
    if (!groupForm.name.trim()) {
      setErrors({ name: "el nombre es obligatorio" });
      return;
    }
    const existing = drawer.groupId
      ? config.groups.find((candidate) => candidate.id === drawer.groupId)
      : null;
    const group: Group = {
      id: existing?.id ?? uniqueId(config, groupForm.name),
      name: groupForm.name.trim(),
      color: groupForm.color,
      ...(groupForm.icon.trim() ? { icon: groupForm.icon.trim() } : {}),
      apps: existing?.apps ?? [],
    };
    const next = upsertGroup(config, group);
    const check = configSchema.safeParse(next);
    if (!check.success) {
      setErrors(fieldErrors(check.error.issues));
      return;
    }
    const ok = await save(check.data);
    if (ok) closeDrawer();
  };

  const submit = () => (drawer.mode === "group" ? void submitGroup() : void submitApp());

  // Guardado automático con debounce: 800 ms después del último cambio.
  useEffect(() => {
    const appId = drawer.mode === "app" ? drawer.appId : null;
    if (!appId && drawer.mode !== "group") return;
    const timer = setTimeout(() => {
      if (drawer.mode === "app") void submitApp();
      else if (drawer.mode === "group" && drawer.groupId) void submitGroup();
    }, 800);
    return () => clearTimeout(timer);
  }, [appForm, groupForm, drawer.mode]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !(event as KeyboardEventInit).isComposing) {
        requestClose();
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        submit();
        return;
      }
      if (event.key === "Tab" && ref.current) {
        const focusable = ref.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const onUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploadError(null);
    try {
      const response = await fetch(`/api/assets?name=${encodeURIComponent(file.name)}`, {
        method: "POST",
        headers: { "Content-Type": file.type || "application/octet-stream", "X-Tambo": "1" },
        body: file,
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        setUploadError(body.error ?? `error ${response.status}`);
        return;
      }
      const body = (await response.json()) as { src: string };
      const ext = body.src.split(".").pop();
      setApp({ coverSrc: body.src, coverKind: ext === "svg" ? "svg" : "image" });
    } catch {
      setUploadError("no se pudo subir el archivo");
    }
  };

  const remove = async () => {
    if (!config) return;
    if (drawer.mode === "app" && drawer.appId) {
      const ok = await save(removeApp(config, drawer.appId));
      if (ok) closeDrawer();
    } else if (drawer.mode === "group" && drawer.groupId) {
      const ok = await save(removeGroup(config, drawer.groupId));
      if (ok) closeDrawer();
    }
  };

  const isApp = drawer.mode === "app";
  const isNew =
    drawer.mode === "closed" ? true : drawer.mode === "app" ? !drawer.appId : !drawer.groupId;

  return (
    <>
      <div className="drawer-backdrop" onClick={requestClose} aria-hidden="true" />
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label={isApp ? "Editar aplicación" : "Editar grupo"}
        ref={ref}
      >
        <header className="drawer-head">
          <h2 className="drawer-title">
            {isApp
              ? isNew
                ? "Agregar aplicación"
                : "Editar aplicación"
              : isNew
                ? "Agregar grupo"
                : "Editar grupo"}
          </h2>
          <button
            type="button"
            className="btn btn-icon btn-ghost"
            aria-label="Cerrar"
            onClick={closeDrawer}
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </header>
        <div className="drawer-body">
          {conflict && (
            <div className={styles.conflict}>
              <p>
                La configuración cambió fuera de esta sesión mientras editabas. Tu borrador se
                conserva en este panel; no se ha sobrescrito nada.
              </p>
              <div className={styles.conflictActions}>
                <button type="button" className="btn" onClick={() => submit()}>
                  Reintentar con mi versión
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    resolveConflict();
                    closeDrawer();
                  }}
                >
                  Descartar mi borrador y recargar
                </button>
              </div>
            </div>
          )}
          {confirmDiscard && (
            <div className={styles.conflict}>
              <p>Hay cambios sin guardar en este panel.</p>
              <div className={styles.conflictActions}>
                <button type="button" className="btn" onClick={() => setConfirmDiscard(false)}>
                  Seguir editando
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setConfirmDiscard(false);
                    closeDrawer();
                  }}
                >
                  Descartar cambios
                </button>
              </div>
            </div>
          )}
          {saveError && <div className={styles.conflict}>{saveError}</div>}
          {uploadError && <div className={styles.conflict}>{uploadError}</div>}

          {isApp ? (
            <EditAppFields
              appForm={appForm}
              errors={errors}
              config={config}
              groupId={groupId}
              setGroupId={setGroupId}
              isExisting={drawer.mode === "app" && Boolean(drawer.appId)}
              setApp={setApp}
              onUpload={onUpload}
            />
          ) : (
            <EditGroupFields
              name={groupForm.name}
              icon={groupForm.icon}
              errors={errors}
              onName={(name) => setGroupForm({ ...groupForm, name })}
              onIcon={(icon) => setGroupForm({ ...groupForm, icon })}
            />
          )}
        </div>
        <footer className="drawer-foot">
          {!isNew && (
            <button type="button" className="btn btn-danger" onClick={() => void remove()}>
              <Trash2 size={15} strokeWidth={1.75} /> Eliminar
            </button>
          )}
          <span style={{ flex: 1 }} />
          <button type="button" className="btn" onClick={requestClose}>
            Cancelar
          </button>
          <button type="button" className="btn btn-accent" disabled={saving} onClick={submit}>
            {saving ? "Guardando…" : "Guardar"} <kbd>⌘S</kbd>
          </button>
        </footer>
      </aside>
    </>
  );
}
