import { startTour } from "./Tour";
import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type MouseEvent } from "react";
import { ShortcutList } from "./Shortcuts";
import { WhatsNewDialog } from "./WhatsNew";
import {
  api,
  type AllowedFolder,
  type Bot,
  type ChatDefaults,
  type Connector,
  type McpStatus,
  type SettingsAbout,
  type SettingsRevealTarget,
} from "./api";
import { ErrorText } from "./App";
import { Icon, IconButton } from "./icons";
import Switch from "./Switch";
import {
  defaultCustomTheme,
  palettes,
  parseSharedTheme,
  previewSavedTheme,
  randomCustomTheme,
  setCustomTheme,
  saveSavedThemes,
  setThemePrefs,
  themeColor,
  useThemePrefs,
  type CustomTheme,
  type Mode,
  type Palette,
  type SavedTheme,
  type SidebarStyle,
} from "./theme";
import { confirmDialog } from "./confirm";
import Picker from "./Picker";
import ModelPicker from "./ModelPicker";
import { Loading, Skeleton, SkeletonFields, SkeletonText } from "./Skeleton";
import EffortPicker from "./EffortPicker";
import { useModels } from "./Chats";
import { openNotificationSettings, useNotificationsBlocked } from "./Notifications";
import { locale, setLanguage, useLanguage, useText, type Language } from "./i18n";
import { isDesktop, openURL } from "./desktop";

const text = {
  en: {
    allowedFolders: "Allowed folders",
    allowedFoldersHelp: "Chats can work inside these folders. A chat without a folder gets an empty folder of its own.",
    remove: (path: string) => `Remove ${path}`,
    noFolders: "No folders yet.",
    folderPath: "Folder path",
    addFolder: "Add folder",
    general: "General",
    desktopNotifications: "Desktop notifications", off: "Off", openSettings: "Open Settings",
    keyboardShortcuts: "Keyboard shortcuts",
    version: "Version",
    checkUpdates: "Check for updates", upToDate: "You're up to date.", devBuild: "Development build; updates aren't checked.", updateAvailable: (v: string) => `Patio ${v} is available.`, download: "Download", whatsNew: "What's new",
    database: "Database",
    logs: "Logs",
    showIn: (manager: string) => `Show in ${manager}`,
    fileManager: "file manager",
    copied: "Copied",
    copyPath: "Copy path",
    dataFolder: "Data folder",
    about: "about ",
    open: "Open",
    openSource: "Open on GitHub",
    contents: "Contents",
    counts: {
      boards: "boards",
      tickets: "tickets",
      chats: "chats",
      connectors: "connectors",
      mcp_servers: "MCP servers",
      skills: "skills",
    },
    schema: "Schema",
    schemaVersion: (version: number) => `Version ${version}`,
    hiddenFields: "Hidden fields",
    shown: "Shown (-show-hidden)",
    hidden: "Hidden",
    secrets: "Secrets",
    secretsIn: (store: string) => `Stored in ${store}, not in the database or backups.`,
    source: "Source",
    dedication: "Dedication",
    dedicationText: "For Dolores, Domenica, Gary and José Martín.",
    loading: "Loading…",
    appearance: "Appearance",
    language: "Language",
    system: "System",
    mode: "Mode",
    light: "Light",
    dark: "Dark",
    sidebarStyle: "Sidebar style",
    flat: "Flat",
    gradient: "Gradient",
    palette: "Palette",
    custom: "Custom",
    themesTab: "Themes",
    customTab: "Custom theme",
    customPrimary: "Primary",
    customSecondary: "Secondary",
    customBase: "Background",
    customSidebarFrom: "Sidebar start",
    customSidebarTo: "Sidebar end",
    reset: "Reset",
    saveAsNew: "Save as new theme",
    themeName: "Theme name",
    surprise: "Surprise me",
    share: "Copy theme to share",
    importTheme: "Import theme",
    importHelp: "Paste a theme someone shared with you.",
    importInvalid: "That isn't a Patio theme.",
    imported: "Imported theme",
    pickColor: (label: string) => `Pick ${label.toLowerCase()} colour`,
    close: "Close",
    save: "Save",
    rename: "Rename",
    cancel: "Cancel",
    delete: "Delete",
    deleteTheme: (name: string) => `Delete the theme “${name}”?`,
    nameTaken: "A theme with this name already exists.",
    defaults: "Defaults",
    defaultsHelp: "New chats start with these. Each chat can change them afterwards.",
    connector: "Connector",
    firstConnector: "First connector",
    model: "Model",
    folder: "Folder",
    scratchFolder: "Scratch folder (no files shared)",
    autoAllow: "Auto-allow file changes and commands",
    effort: "Reasoning effort",
    showThinking: "Show thinking",
    aiTitles: "AI chat titles",
    aiTitlesHint: "Name new chats with a short AI title after the first reply. Renamed chats keep their title.",
    titleConnector: "Title connector",
    chatConnector: "Same as the chat (cheap model when known)",
    titleModel: "Title model",
    agentHopLimit: "Bot message limit",
    agentHopLimitHint: "Loop guard: after this many bot messages in a row, a chat pauses its queue until you press Send now. 0 turns it off.",
    agentHopLimitWarning: "No limit: bots can message each other forever and burn tokens.",
    defaultBot: "Bot",
    noBot: "None (plain assistant)",
    tourPrompt: "Lost? Take the two-minute tour again →",
    chatCleanup: "Chat cleanup",
    chatCleanupHelp:
      "Deletes chats whose last message is older than the set number of days, at startup and once a day. Pinned and running chats are kept. Ticket links to deleted chats stop working.",
    deleteOldChats: "Delete old chats automatically",
    deleteOlderThan: "Delete chats older than",
    days: "days",
    deleteWarning: "⚠️ This permanently deletes chats. Pin any chat you want to keep.",
    background: "Background",
    keepRunning: "Keep Patio running when the window is closed",
    keepRunningHelp:
      "Closing the window hides Patio (macOS) or minimizes it (Windows, Linux), so replies, scheduled tasks, monitors and reminders keep going. Quit from the app menu (⌘Q on macOS). Turning this off takes full effect after a restart.",
    settings: "Settings",
    healthy: "Healthy",
    unhealthy: "Unhealthy",
    checking: "Checking…",
    backendDown: "Could not reach the app backend.",
    mcpOk: (ms: number, tools: number) => `MCP server responded in ${ms} ms with ${tools} tools. Everything is fine.`,
    mcpStatus: "MCP status",
    mcpHelp: "AI clients launch this app as an MCP server over stdio. It shares this app's database and acts as Martin.",
    lastChecked: (when: string) => `Last checked ${when} · rechecks every 30 s`,
    never: "never",
    checkAgain: "Check again",
    connectClient: "Connect an AI client",
    connectHelp: "Add this to your client's MCP config (Claude Desktop, Cursor, Claude Code…).",
    copy: "Copy",
    tools: "Tools",
  },
  es: {
    allowedFolders: "Carpetas permitidas",
    allowedFoldersHelp:
      "Los chats pueden trabajar dentro de estas carpetas. Un chat sin carpeta recibe una carpeta vacía propia.",
    remove: (path: string) => `Quitar ${path}`,
    noFolders: "Aún no hay carpetas.",
    folderPath: "Ruta de la carpeta",
    addFolder: "Agregar carpeta",
    general: "General",
    desktopNotifications: "Notificaciones de escritorio", off: "Desactivadas", openSettings: "Abrir Ajustes",
    keyboardShortcuts: "Atajos de teclado",
    version: "Versión",
    checkUpdates: "Buscar actualizaciones", upToDate: "Tienes la última versión.", devBuild: "Versión de desarrollo; no se buscan actualizaciones.", updateAvailable: (v: string) => `Patio ${v} está disponible.`, download: "Descargar", whatsNew: "Novedades",
    database: "Base de datos",
    logs: "Registros",
    showIn: (manager: string) => `Mostrar en ${manager}`,
    fileManager: "el explorador de archivos",
    copied: "Copiado",
    copyPath: "Copiar ruta",
    dataFolder: "Carpeta de datos",
    about: "aprox. ",
    open: "Abrir",
    openSource: "Abrir en GitHub",
    contents: "Contenido",
    counts: {
      boards: "tableros",
      tickets: "tickets",
      chats: "chats",
      connectors: "conectores",
      mcp_servers: "servidores MCP",
      skills: "skills",
    },
    schema: "Esquema",
    schemaVersion: (version: number) => `Versión ${version}`,
    hiddenFields: "Campos ocultos",
    shown: "Visibles (-show-hidden)",
    hidden: "Ocultos",
    secrets: "Secretos",
    secretsIn: (store: string) => `Guardados en ${store}, no en la base de datos ni en los respaldos.`,
    source: "Código fuente",
    dedication: "Dedicatoria",
    dedicationText: "Para Dolores, Domenica, Gary y José Martín.",
    loading: "Cargando…",
    appearance: "Apariencia",
    language: "Idioma",
    system: "Sistema",
    mode: "Modo",
    light: "Claro",
    dark: "Oscuro",
    sidebarStyle: "Estilo de la barra lateral",
    flat: "Plano",
    gradient: "Degradado",
    palette: "Paleta",
    custom: "Personalizada",
    themesTab: "Temas",
    customTab: "Tema personalizado",
    customPrimary: "Principal",
    customSecondary: "Secundario",
    customBase: "Fondo",
    customSidebarFrom: "Inicio de la barra lateral",
    customSidebarTo: "Fin de la barra lateral",
    reset: "Restablecer",
    saveAsNew: "Guardar como tema nuevo",
    themeName: "Nombre del tema",
    surprise: "Sorpréndeme",
    share: "Copiar tema para compartir",
    importTheme: "Importar tema",
    importHelp: "Pega un tema que alguien compartió contigo.",
    importInvalid: "Eso no es un tema de Patio.",
    imported: "Tema importado",
    pickColor: (label: string) => `Elegir color: ${label.toLowerCase()}`,
    close: "Cerrar",
    save: "Guardar",
    rename: "Renombrar",
    cancel: "Cancelar",
    delete: "Eliminar",
    deleteTheme: (name: string) => `¿Eliminar el tema «${name}»?`,
    nameTaken: "Ya existe un tema con este nombre.",
    defaults: "Valores predeterminados",
    defaultsHelp: "Los chats nuevos empiezan con estos valores. Cada chat puede cambiarlos después.",
    connector: "Conector",
    firstConnector: "Primer conector",
    model: "Modelo",
    folder: "Carpeta",
    scratchFolder: "Carpeta temporal (sin archivos compartidos)",
    autoAllow: "Permitir cambios de archivos y comandos automáticamente",
    effort: "Esfuerzo de razonamiento",
    showThinking: "Mostrar razonamiento",
    aiTitles: "Títulos de chat con IA",
    aiTitlesHint: "Nombra los chats nuevos con un título corto de IA tras la primera respuesta. Los chats renombrados conservan su título.",
    titleConnector: "Conector de títulos",
    chatConnector: "El mismo del chat (modelo económico si se conoce)",
    titleModel: "Modelo de títulos",
    agentHopLimit: "Límite de mensajes entre bots",
    agentHopLimitHint: "Protección contra bucles: tras esta cantidad de mensajes seguidos de bots, el chat pausa su cola hasta que pulses Enviar ahora. 0 la desactiva.",
    agentHopLimitWarning: "Sin límite: los bots pueden escribirse sin fin y gastar tokens.",
    defaultBot: "Bot",
    noBot: "Ninguno (asistente simple)",
    tourPrompt: "¿Perdido? Vuelve a hacer el recorrido de dos minutos →",
    chatCleanup: "Limpieza de chats",
    chatCleanupHelp:
      "Elimina los chats cuyo último mensaje es más antiguo que la cantidad de días indicada, al iniciar y una vez al día. Los chats fijados y en ejecución se conservan. Los enlaces de tickets a chats eliminados dejan de funcionar.",
    deleteOldChats: "Eliminar chats antiguos automáticamente",
    deleteOlderThan: "Eliminar chats con más de",
    days: "días",
    deleteWarning: "⚠️ Esto elimina chats de forma permanente. Fija los chats que quieras conservar.",
    background: "Segundo plano",
    keepRunning: "Mantener Patio en ejecución al cerrar la ventana",
    keepRunningHelp:
      "Al cerrar la ventana, Patio se oculta (macOS) o se minimiza (Windows, Linux), así las respuestas, tareas programadas, monitores y recordatorios siguen funcionando. Sal desde el menú de la app (⌘Q en macOS). Desactivarlo surte efecto completo tras reiniciar.",
    settings: "Ajustes",
    healthy: "Funcionando",
    unhealthy: "Con problemas",
    checking: "Comprobando…",
    backendDown: "No se pudo conectar con el backend de la app.",
    mcpOk: (ms: number, tools: number) =>
      `El servidor MCP respondió en ${ms} ms con ${tools} herramientas. Todo está bien.`,
    mcpStatus: "Estado de MCP",
    mcpHelp:
      "Los clientes de IA ejecutan esta app como servidor MCP por stdio. Comparte la base de datos de esta app y actúa como Martin.",
    lastChecked: (when: string) => `Última comprobación: ${when} · se revisa cada 30 s`,
    never: "nunca",
    checkAgain: "Comprobar de nuevo",
    connectClient: "Conecta un cliente de IA",
    connectHelp: "Agrega esto a la configuración MCP de tu cliente (Claude Desktop, Cursor, Claude Code…).",
    copy: "Copiar",
    tools: "Herramientas",
  },
};

export function AllowedFolders({ onChange }: { onChange: () => void }) {
  const t = useText(text);
  const [folders, setFolders] = useState<AllowedFolder[]>([]);
  const [path, setPath] = useState("");
  const [error, setError] = useState<unknown>();

  const load = () =>
    api
      .get<AllowedFolder[]>("/api/settings/folders")
      .then(setFolders)
      .catch(setError);

  useEffect(() => {
    void load();
  }, []);

  async function add(event: FormEvent) {
    event.preventDefault();
    try {
      await api.post("/api/settings/folders", { path: path.trim() });
      setPath("");
      setError(undefined);
      await load();
      onChange();
    } catch (reason) {
      setError(reason);
    }
  }

  async function remove(folder: AllowedFolder) {
    try {
      await api.delete(`/api/settings/folders/${folder.id}`);
      setError(undefined);
      await load();
      onChange();
    } catch (reason) {
      setError(reason);
    }
  }

  return (
    <section className="stack">
      <h2>{t.allowedFolders}</h2>
      <p className="muted">{t.allowedFoldersHelp}</p>
      <section className="panel stack folder-panel">
        {folders.length > 0 ? (
          <ul className="folder-list">
            {folders.map((folder) => (
              <li key={folder.id}>
                <code>{folder.path}</code>
                <IconButton
                  className="danger-text"
                  icon="trash"
                  label={t.remove(folder.path)}
                  onClick={() => remove(folder)}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{t.noFolders}</p>
        )}
        <form className="inline-form" onSubmit={add}>
          <label className="grow">
            {t.folderPath}
            <input
              required
              placeholder="/Users/you/projects/app"
              value={path}
              onChange={(event) => setPath(event.target.value)}
            />
          </label>
          <button>
            <Icon name="plus" /> {t.addFolder}
          </button>
        </form>
        <ErrorText error={error} />
      </section>
    </section>
  );
}

const fileManager: Record<string, string> = { darwin: "Finder", windows: "Explorer" };

export function formatBytes(bytes: number) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${value.toFixed(unit === 0 || value >= 10 ? 0 : 1)} ${units[unit]}`;
}

type UpdateInfo = { current: string; latest: string; url: string; download: string; available: boolean };

function General() {
  const t = useText(text);
  const [about, setAbout] = useState<SettingsAbout>();
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<unknown>();
  const [update, setUpdate] = useState<UpdateInfo | "checking">();
  const [updateError, setUpdateError] = useState<unknown>();
  const [whatsNew, setWhatsNew] = useState(false);
  const notificationsBlocked = useNotificationsBlocked();

  async function checkUpdates() {
    setUpdate("checking");
    setUpdateError(undefined);
    try {
      setUpdate(await api.get<UpdateInfo>("/api/update"));
    } catch (reason) {
      setUpdate(undefined);
      setUpdateError(reason);
    }
  }

  function openUrl(event: MouseEvent<HTMLAnchorElement>, url: string) {
    if (!isDesktop) return;
    event.preventDefault();
    openURL(url);
  }

  useEffect(() => {
    api.get<SettingsAbout>("/api/settings/about").then(setAbout).catch(setError);
    api.get<UpdateInfo>("/api/update").then(setUpdate).catch(() => undefined);
  }, []);

  async function reveal(target: SettingsRevealTarget) {
    try {
      await api.post("/api/settings/reveal", { target });
      setError(undefined);
    } catch (reason) {
      setError(reason);
    }
  }

  async function copyPath() {
    if (!about) return;
    try {
      await navigator.clipboard.writeText(about.db_path);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch (reason) {
      setError(reason);
    }
  }

  function openRepo(event: MouseEvent<HTMLAnchorElement>) {
    if (!isDesktop || !about) return;
    event.preventDefault();
    openURL(about.repo_url);
  }

  const manager = fileManager[about?.os ?? ""] ?? t.fileManager;
  const counts = about
    ? (Object.keys(t.counts) as (keyof typeof t.counts)[]).map((key) => [t.counts[key], about.counts[key]])
    : [];

  return (
    <section className="stack">
      {update && update !== "checking" && update.available && (
        <p className="callout update-banner" role="status">
          {t.updateAvailable(update.latest)}{" "}
          <a href={update.download} target="_blank" rel="noreferrer" onClick={(event) => openUrl(event, update.download)}>
            {t.download}
          </a>{" · "}
          <a href={update.url} target="_blank" rel="noreferrer" onClick={(event) => openUrl(event, update.url)}>
            {t.whatsNew}
          </a>
        </p>
      )}
      <h2>{t.general}</h2>
      <section className="panel">
        {about ? (
          <dl className="about-list">
            <dt>{t.version}</dt>
            <dd>
              <span className="about-box">
                <code>{about.version}</code>
                <span className="muted about-size">{about.os}/{about.arch}</span>
                <span className="about-actions">
                  <IconButton type="button" className="ghost" icon="refresh" label={update === "checking" ? t.checking : t.checkUpdates} onClick={checkUpdates} disabled={update === "checking"} />
                  {about.version !== "dev" && <IconButton type="button" className="ghost" icon="sparkles" label={t.whatsNew} onClick={() => setWhatsNew(true)} />}
                </span>
              </span>
              {whatsNew && <WhatsNewDialog version={about.version} onClose={() => setWhatsNew(false)} />}
              {update && update !== "checking" && !update.available && (
                <span className="muted" role="status">
                  {about.version === "dev" ? t.devBuild : t.upToDate}
                </span>
              )}
              <ErrorText error={updateError} />
            </dd>
            {notificationsBlocked && (
              <>
                <dt>{t.desktopNotifications}</dt>
                <dd>
                  {t.off}
                  <span className="about-actions">
                    <IconButton type="button" className="ghost" icon="settings" label={t.openSettings} onClick={openNotificationSettings} />
                  </span>
                </dd>
              </>
            )}
            <dt>{t.database}</dt>
            <dd>
              <span className="about-box">
                <code className="about-path" title={about.db_path}><bdi>{about.db_path}</bdi></code>
                <span className="about-actions">
                  <IconButton type="button" className="ghost" icon="folder" label={t.showIn(manager)} onClick={() => reveal("database")} />
                  <IconButton type="button" className="ghost" icon={copied ? "check" : "copy"} label={copied ? t.copied : t.copyPath} onClick={copyPath} />
                </span>
              </span>
            </dd>
            {about.log_path && (
              <>
                <dt>{t.logs}</dt>
                <dd>
                  <span className="about-box">
                    <code className="about-path" title={about.log_path}><bdi>{about.log_path}</bdi></code>
                    <span className="about-actions">
                      <IconButton type="button" className="ghost" icon="folder" label={t.showIn(manager)} onClick={() => reveal("logs")} />
                    </span>
                  </span>
                </dd>
              </>
            )}
            <dt>{t.dataFolder}</dt>
            <dd>
              <span className="about-box">
                <code className="about-path" title={about.data_dir}><bdi>{about.data_dir}</bdi></code>
                <span className="muted about-size">
                  {about.approximate ? t.about : ""}
                  {formatBytes(about.data_dir_bytes)}
                </span>
                <span className="about-actions">
                  <IconButton type="button" className="ghost" icon="externalLink" label={t.open} onClick={() => reveal("data_dir")} />
                </span>
              </span>
            </dd>
            <dt>{t.contents}</dt>
            <dd>{counts.map(([label, count]) => `${count} ${label}`.replaceAll(" ", "\u00a0")).join(" · ")}</dd>
            <dt>{t.schema}</dt>
            <dd>{t.schemaVersion(about.schema_version)}</dd>
            <dt>{t.hiddenFields}</dt>
            <dd>{about.show_hidden ? t.shown : t.hidden}</dd>
            <dt>{t.secrets}</dt>
            <dd>{t.secretsIn(about.secrets_store)}</dd>
            <dt>{t.source}</dt>
            <dd>
              <span className="about-box">
                <a href={about.repo_url} target="_blank" rel="noreferrer" onClick={openRepo}>
                  {about.repo_url.replace(/^https:\/\//, "")}
                </a>
                <span className="about-actions">
                  <IconButton type="button" className="ghost" icon="externalLink" label={t.openSource} onClick={() => (isDesktop ? openURL(about.repo_url) : window.open(about.repo_url, "_blank", "noreferrer"))} />
                </span>
              </span>
            </dd>
            <dt>{t.dedication}</dt>
            <dd>{t.dedicationText}</dd>
          </dl>
        ) : (
          !error && (
          <Loading label={t.loading}>
            <SkeletonText lines={5} />
          </Loading>
        )
        )}
        <ErrorText error={error} />
      </section>
    </section>
  );
}

export function Appearance() {
  const t = useText(text);
  const prefs = useThemePrefs();
  const language = useLanguage();
  const [error, setError] = useState<unknown>();
  const [tab, setTab] = useState<"themes" | "custom">("themes");
  const [naming, setNaming] = useState<{ rename: boolean; name: string }>();
  const [importing, setImporting] = useState(false);
  const [copied, setCopied] = useState(false);
  const saveTimer = useRef<number>(undefined);
  const saving = prefs.savingThemes;
  const selected = prefs.saved.find((theme) => `custom:${theme.id}` === prefs.palette);
  const editing = selected && prefs.preview?.id === selected.id ? prefs.preview : selected;
  const colors = editing?.colors ?? prefs.custom;
  const nameTaken = naming && prefs.saved.some((theme) => theme.id !== (naming.rename ? selected?.id : undefined) && theme.name.toLowerCase() === naming.name.trim().toLowerCase());

  // Unsaved edits to a saved theme are only a preview; leaving Appearance drops them.
  useEffect(() => () => previewSavedTheme(undefined), []);

  function selectPalette(palette: Palette) {
    previewSavedTheme(undefined);
    setNaming(undefined);
    setThemePrefs({ palette });
  }

  async function saveThemes(list: SavedTheme[], select?: Palette) {
    try {
      if (!(await saveSavedThemes(list))) return false;
      if (select) setThemePrefs({ palette: select });
      setNaming(undefined);
      setError(undefined);
      return true;
    } catch (reason) {
      setError(reason);
      return false;
    }
  }

  function addTheme(name: string, colors: CustomTheme) {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    return saveThemes([...prefs.saved, { id, name, colors }], `custom:${id}`);
  }

  function submitName(event: FormEvent) {
    event.preventDefault();
    if (!naming || nameTaken || !naming.name.trim()) return;
    const name = naming.name.trim();
    // Renaming also keeps colour edits made so far.
    if (naming.rename && editing) void saveThemes(prefs.saved.map((theme) => (theme.id === editing.id ? { ...editing, name } : theme)));
    else addTheme(name, colors);
  }

  async function deleteTheme(theme: SavedTheme) {
    if (await confirmDialog(t.deleteTheme(theme.name))) void saveThemes(prefs.saved.filter((saved) => saved.id !== theme.id));
  }

  // Imported names keep at most 24 characters and get a number when taken.
  function importTheme(shared: { name: string; colors: CustomTheme }) {
    const base = Array.from(shared.name.trim() || t.imported);
    const taken = new Set(prefs.saved.map((theme) => theme.name.toLowerCase()));
    for (let n = 1; ; n++) {
      const suffix = n === 1 ? "" : ` ${n}`;
      const name = base.slice(0, 24 - suffix.length).join("").trimEnd() + suffix;
      if (!taken.has(name.toLowerCase())) return addTheme(name, shared.colors);
    }
  }

  async function share() {
    try {
      await navigator.clipboard.writeText(JSON.stringify({ name: editing?.name ?? t.custom, colors }, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (reason) {
      setError(reason);
    }
  }

  // Colour inputs fire on every drag step: preview each one; the unsaved Custom theme saves once the user pauses.
  function editColors(next: CustomTheme, delay = 400) {
    if (editing) return previewSavedTheme({ ...editing, colors: next });
    if (prefs.palette !== "custom") setThemePrefs({ palette: "custom" });
    setCustomTheme(next);
    clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      api
        .put<CustomTheme>("/api/settings/custom-theme", next)
        .then(() => setError(undefined))
        .catch(setError);
    }, delay);
  }

  async function saveLanguage(next: Language) {
    try {
      const saved = await api.put<ChatDefaults>("/api/settings/defaults", { language: next });
      setLanguage(saved.language);
      setError(undefined);
    } catch (reason) {
      setError(reason);
    }
  }

  return (
    <section className="stack">
      <h2>{t.appearance}</h2>
      <section className="panel stack">
        <div className="defaults-fields">
          <label>
            {t.language}
            <Picker
              label={t.language}
              options={[
                { id: "system", name: t.system },
                { id: "en", name: "English" },
                { id: "es", name: "Español" },
              ]}
              value={language}
              onChange={(next) => saveLanguage(next as Language)}
            />
          </label>
          <label>
            {t.mode}
            <Picker
              label={t.mode}
              options={[
                { id: "system", name: t.system },
                { id: "light", name: t.light },
                { id: "dark", name: t.dark },
              ]}
              value={prefs.mode}
              onChange={(mode) => setThemePrefs({ mode: mode as Mode })}
            />
          </label>
          <label>
            {t.sidebarStyle}
            <Picker
              label={t.sidebarStyle}
              options={[
                { id: "flat", name: t.flat },
                { id: "gradient", name: t.gradient },
              ]}
              value={prefs.style}
              onChange={(style) => setThemePrefs({ style: style as SidebarStyle })}
            />
          </label>
        </div>
        <div className="stack" data-tour="palette">
          <div className="tabs" role="tablist">
            {(["themes", "custom"] as const).map((value) => (
              <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => setTab(value)}>
                {value === "themes" ? t.themesTab : t.customTab}
              </button>
            ))}
          </div>
          {tab === "themes" ? (
            <fieldset className="palette-picker" disabled={saving} aria-label={t.palette}>
              {palettes.map((palette) => (
                <label key={palette.id} className="palette-option" data-palette={palette.id}>
                  <input
                    type="radio"
                    name="palette"
                    value={palette.id}
                    checked={prefs.palette === palette.id}
                    onChange={() => selectPalette(palette.id)}
                  />
                  <span className="palette-swatch" aria-hidden="true" />
                  {palette.id === "custom" ? t.custom : palette.name}
                </label>
              ))}
              {prefs.saved.map((theme) => (
                <label key={theme.id} className="palette-option" data-palette={`custom:${theme.id}`}>
                  <input
                    type="radio"
                    name="palette"
                    value={`custom:${theme.id}`}
                    checked={prefs.palette === `custom:${theme.id}`}
                    onChange={() => selectPalette(`custom:${theme.id}`)}
                  />
                  <span className="palette-swatch" aria-hidden="true" />
                  {theme.name}
                </label>
              ))}
            </fieldset>
          ) : (
            <fieldset className="custom-theme" disabled={saving}>
              <div className="custom-theme-head">
                {naming ? (
                  <form className="custom-theme-name" onSubmit={submitName}>
                    <input
                      autoFocus
                      maxLength={24}
                      value={naming.name}
                      placeholder={t.themeName}
                      aria-label={t.themeName}
                      aria-invalid={nameTaken || undefined}
                      onChange={(event) => setNaming({ ...naming, name: event.target.value })}
                      onKeyDown={(event) => event.key === "Escape" && setNaming(undefined)}
                    />
                    <span className="muted">{naming.name.length}/24</span>
                    <IconButton type="submit" className="ghost" icon="check" label={t.save} disabled={!naming.name.trim() || nameTaken} />
                    <IconButton type="button" className="ghost" icon="x" label={t.cancel} onClick={() => setNaming(undefined)} />
                  </form>
                ) : (
                  <h3>{editing?.name ?? t.custom}</h3>
                )}
                <div className="custom-theme-actions">
                  {editing && (
                    <>
                      <IconButton
                        type="button"
                        className="ghost"
                        icon="check"
                        label={t.save}
                        disabled={editing === selected}
                        onClick={() => saveThemes(prefs.saved.map((theme) => (theme.id === editing.id ? editing : theme)))}
                      />
                      <IconButton type="button" className="ghost" icon="pencil" label={t.rename} onClick={() => setNaming({ rename: true, name: editing.name })} />
                    </>
                  )}
                  <IconButton type="button" className="ghost" icon="plus" label={t.saveAsNew} onClick={() => setNaming({ rename: false, name: "" })} />
                  <IconButton type="button" className="ghost" icon="sparkles" label={t.surprise} onClick={() => editColors(randomCustomTheme(), 0)} />
                  <IconButton type="button" className="ghost" icon="refresh" label={t.reset} onClick={() => editColors(defaultCustomTheme, 0)} />
                  <IconButton type="button" className="ghost" icon="copy" label={t.share} tip={copied ? t.copied : t.share} onClick={share} />
                  <IconButton type="button" className="ghost" icon="download" label={t.importTheme} onClick={() => setImporting(true)} />
                  {editing && <IconButton type="button" className="danger-text" icon="trash" label={t.delete} onClick={() => deleteTheme(editing)} />}
                </div>
              </div>
              {nameTaken && <p className="error" role="alert">{t.nameTaken}</p>}
              <div className="color-grid">
                {(
                  [
                    ["primary", t.customPrimary],
                    ["secondary", t.customSecondary],
                    ["base", t.customBase],
                    ["sidebar_from", t.customSidebarFrom],
                    ["sidebar_to", t.customSidebarTo],
                  ] as const
                ).map(([key, label]) => (
                  <ColorField key={key} label={label} value={colors[key]} onChange={(value) => editColors({ ...colors, [key]: value })} />
                ))}
              </div>
            </fieldset>
          )}
        </div>
        <ErrorText error={error} />
      </section>
      {importing && <ImportThemeDialog error={error} onImport={importTheme} onClose={() => setImporting(false)} />}
    </section>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const t = useText(text);
  const id = useId();
  const [draft, setDraft] = useState(value);

  useEffect(() => setDraft(value), [value]);

  return (
    <div className="color-field">
      <label htmlFor={id}>{label}</label>
      <div className="color-pill" style={{ "--pill": value } as CSSProperties}>
        <span className="color-dot">
          <input type="color" aria-label={t.pickColor(label)} title={t.pickColor(label)} value={value} onChange={(event) => onChange(event.target.value)} />
        </span>
        <input
          id={id}
          className="color-hex"
          maxLength={7}
          spellCheck={false}
          value={draft}
          aria-invalid={!themeColor.test(draft) || undefined}
          onChange={(event) => {
            const next = event.target.value.startsWith("#") ? event.target.value : `#${event.target.value}`;
            setDraft(next);
            if (themeColor.test(next)) onChange(next.toLowerCase());
          }}
          onBlur={() => setDraft(value)}
        />
      </div>
    </div>
  );
}

function ImportThemeDialog({
  error,
  onImport,
  onClose,
}: {
  error: unknown;
  onImport: (theme: { name: string; colors: CustomTheme }) => Promise<boolean>;
  onClose: () => void;
}) {
  const t = useText(text);
  const dialog = useRef<HTMLDialogElement>(null);
  const [json, setJson] = useState("");
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  // Stays open until the save succeeds, so a failed import keeps the pasted text.
  async function submit(event: FormEvent) {
    event.preventDefault();
    const theme = parseSharedTheme(json);
    if (!theme) return setInvalid(true);
    if (await onImport(theme)) dialog.current?.close();
  }

  return (
    <dialog ref={dialog} className="create-dialog" aria-labelledby="import-theme-title" onClose={onClose}>
      <form className="panel create create-modal" onSubmit={submit}>
        <div className="page-heading">
          <h2 id="import-theme-title">{t.importTheme}</h2>
          <IconButton type="button" className="ghost" icon="x" label={t.close} onClick={() => dialog.current?.close()} />
        </div>
        <label>
          {t.importHelp}
          <textarea
            autoFocus
            rows={8}
            value={json}
            aria-invalid={invalid || undefined}
            onChange={(event) => {
              setJson(event.target.value);
              setInvalid(false);
            }}
          />
        </label>
        {invalid && <p className="error" role="alert">{t.importInvalid}</p>}
        <ErrorText error={error} />
        <div className="modal-actions">
          <button type="button" onClick={() => dialog.current?.close()}>
            {t.cancel}
          </button>
          <button type="submit" className="primary" disabled={!json.trim()}>
            {t.importTheme}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export function Defaults({ foldersVersion }: { foldersVersion: number }) {
  const t = useText(text);
  const [defaults, setDefaults] = useState<ChatDefaults>();
  const [connectors, setConnectors] = useState<Connector[]>([]);
  const [folders, setFolders] = useState<AllowedFolder[]>([]);
  const [bots, setBots] = useState<Bot[]>([]);
  const [hopLimit, setHopLimit] = useState("");
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    Promise.all([
      api.get<ChatDefaults>("/api/settings/defaults"),
      api.get<Connector[]>("/api/connectors"),
      api.get<AllowedFolder[]>("/api/settings/folders"),
      api.get<Bot[]>("/api/bots"),
    ])
      .then(([nextDefaults, nextConnectors, nextFolders, nextBots]) => {
        setDefaults(nextDefaults);
        setHopLimit(String(nextDefaults.agent_hop_limit));
        setConnectors(nextConnectors);
        setFolders(nextFolders);
        setBots(nextBots);
      })
      .catch(setError);
  }, [foldersVersion]);

  const { models, loading: modelsLoading, refreshing: modelsRefreshing, refresh: refreshModels } = useModels(defaults?.connector_id);
  const titleModels = useModels(defaults?.title_connector_id);

  async function save(change: Partial<ChatDefaults>) {
    try {
      setDefaults(await api.put<ChatDefaults>("/api/settings/defaults", change));
      setError(undefined);
    } catch (reason) {
      setError(reason);
    }
  }

  function saveHopLimit() {
    const value = Number(hopLimit);
    if (!defaults || value === defaults.agent_hop_limit) return;
    if (hopLimit.trim() === "" || !Number.isInteger(value) || value < 0 || value > 500) return setHopLimit(String(defaults.agent_hop_limit));
    void save({ agent_hop_limit: value });
  }

  return (
    <section className="stack">
      <h2>{t.defaults}</h2>
      <p className="muted">{t.defaultsHelp}</p>
      <section className="panel stack defaults-panel">
        {defaults ? (
          <>
            <div className="defaults-fields">
              <label>
                {t.defaultBot}
                <Picker
                  label={t.defaultBot}
                  options={[{ id: "none", name: t.noBot }, ...bots]}
                  value={defaults.default_bot_id}
                  onChange={(default_bot_id) => save({ default_bot_id })}
                />
              </label>
              <label>
                {t.connector}
                <Picker
                  label={t.connector}
                  empty={t.firstConnector}
                  options={connectors.map((c) => ({ id: c.id, name: `${c.name} · ${c.kind}` }))}
                  value={defaults.connector_id ?? ""}
                  onChange={(id) => save({ connector_id: id || null, model: "" })}
                />
              </label>
              {defaults.connector_id && (
                <div className="field">
                  <span className="label-row">
                    {t.model}
                  </span>
                  <ModelPicker
                    models={models}
                    value={defaults.model}
                    loading={modelsLoading}
                    refreshing={modelsRefreshing}
                    onRefresh={refreshModels}
                    pinKind={connectors.find((c) => c.id === defaults.connector_id)?.kind}
                    onChange={(model) => save({ model })}
                  />
                </div>
              )}
              {defaults.connector_id && (
                <EffortPicker label={t.effort} models={models} modelID={defaults.model} value={defaults.effort} onChange={(effort) => save({ effort })} />
              )}
              <label>
                {t.folder}
                <Picker
                  label={t.folder}
                  empty={t.scratchFolder}
                  options={folders.map((f) => ({ id: f.path, name: f.path }))}
                  value={defaults.folder ?? ""}
                  onChange={(folder) => save({ folder: folder || null })}
                />
              </label>
            </div>
            <Switch
              className="warning"
              label={t.autoAllow}
              checked={defaults.auto_allow}
              onChange={(auto_allow) => save({ auto_allow })}
            />
            <Switch
              label={t.showThinking}
              checked={defaults.show_thinking}
              onChange={(show_thinking) => save({ show_thinking })}
            />
            <div data-tour="ai-titles">
              <Switch label={t.aiTitles} title={t.aiTitlesHint} checked={defaults.ai_titles} onChange={(ai_titles) => save({ ai_titles })} />
            </div>
            {defaults.ai_titles && (
              <div className="defaults-fields">
                <label>
                  {t.titleConnector}
                  <Picker
                    label={t.titleConnector}
                    empty={t.chatConnector}
                    options={connectors.map((c) => ({ id: c.id, name: `${c.name} · ${c.kind}` }))}
                    value={defaults.title_connector_id ?? ""}
                    onChange={(id) => save({ title_connector_id: id || null, title_model: "" })}
                  />
                </label>
                {defaults.title_connector_id && (
                  <div className="field">
                    <span className="label-row">
                      {t.titleModel}
                    </span>
                    <ModelPicker
                      models={titleModels.models}
                      value={defaults.title_model}
                      loading={titleModels.loading}
                      refreshing={titleModels.refreshing}
                      onRefresh={titleModels.refresh}
                      pinKind={connectors.find((c) => c.id === defaults.title_connector_id)?.kind}
                      onChange={(title_model) => save({ title_model })}
                    />
                  </div>
                )}
              </div>
            )}
            <div className="defaults-fields">
              <label>
                {t.agentHopLimit}
                <input
                  type="number"
                  min={0}
                  max={500}
                  step={1}
                  value={hopLimit}
                  onChange={(event) => setHopLimit(event.target.value)}
                  onBlur={saveHopLimit}
                  onKeyDown={(event) => event.key === "Enter" && saveHopLimit()}
                />
                <span className="muted hop-limit-hint">{t.agentHopLimitHint}</span>
              </label>
            </div>
            {defaults.agent_hop_limit === 0 && (
              <p className="callout warning" role="note">
                {t.agentHopLimitWarning}
              </p>
            )}
          </>
        ) : (
          !error && (
          <Loading label={t.loading}>
            <SkeletonFields count={3} />
          </Loading>
        )
        )}
        <ErrorText error={error} />
      </section>
    </section>
  );
}

function KeepRunning() {
  const t = useText(text);
  const [keep, setKeep] = useState<boolean>();
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    api
      .get<{ keep_running_on_close: boolean }>("/api/settings/keep-running")
      .then((loaded) => setKeep(loaded.keep_running_on_close))
      .catch(setError);
  }, []);

  async function save(next: boolean) {
    try {
      const saved = await api.put<{ keep_running_on_close: boolean }>("/api/settings/keep-running", { keep_running_on_close: next });
      setKeep(saved.keep_running_on_close);
      setError(undefined);
    } catch (reason) {
      setError(reason);
    }
  }

  return (
    <section className="stack">
      <h2>{t.background}</h2>
      <p className="muted">{t.keepRunningHelp}</p>
      <section className="panel stack defaults-panel">
        {keep === undefined ? (
          !error && (
          <Loading label={t.loading}>
            <Skeleton width={260} height={20} />
          </Loading>
        )
        ) : (
          <Switch label={t.keepRunning} checked={keep} onChange={save} />
        )}
        <ErrorText error={error} />
      </section>
    </section>
  );
}

type ChatCleanupSettings = { enabled: boolean; days: number };

export function ChatCleanup() {
  const t = useText(text);
  const [settings, setSettings] = useState<ChatCleanupSettings>();
  const [days, setDays] = useState("");
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    api
      .get<ChatCleanupSettings>("/api/settings/chat-cleanup")
      .then((loaded) => {
        setSettings(loaded);
        setDays(String(loaded.days));
      })
      .catch(setError);
  }, []);

  async function save(change: Partial<ChatCleanupSettings>) {
    if (!settings) return;
    try {
      const saved = await api.put<ChatCleanupSettings>("/api/settings/chat-cleanup", { ...settings, ...change });
      setSettings(saved);
      setDays(String(saved.days));
      setError(undefined);
    } catch (reason) {
      setError(reason);
    }
  }

  function saveDays() {
    const value = Number(days);
    if (!settings || value === settings.days) return;
    if (!Number.isInteger(value) || value < 1 || value > 3650) return setDays(String(settings.days));
    void save({ days: value });
  }

  return (
    <section className="stack">
      <h2>{t.chatCleanup}</h2>
      <p className="muted">{t.chatCleanupHelp}</p>
      <section className="panel stack defaults-panel">
        {settings ? (
          <>
            <Switch
              className="warning"
              label={t.deleteOldChats}
              checked={settings.enabled}
              onChange={(enabled) => save({ enabled })}
            />
            <label className="days-field">
              <input
                type="number"
                min={1}
                max={3650}
                step={1}
                aria-label={t.deleteOlderThan}
                value={days}
                disabled={!settings.enabled}
                onChange={(event) => setDays(event.target.value)}
                onBlur={saveDays}
                onKeyDown={(event) => event.key === "Enter" && saveDays()}
              />
              <span>{t.days}</span>
            </label>
            {settings.enabled && (
              <p className="callout warning" role="note">
                {t.deleteWarning}
              </p>
            )}
          </>
        ) : (
          !error && (
          <Loading label={t.loading} className="skeleton-fields">
            <Skeleton width={260} height={20} />
            <Skeleton shape="block" width={120} />
          </Loading>
        )
        )}
        <ErrorText error={error} />
      </section>
    </section>
  );
}

export default function Settings() {
  const t = useText(text);
  const [foldersVersion, setFoldersVersion] = useState(0);
  const [status, setStatus] = useState<McpStatus>();
  const [error, setError] = useState<unknown>();
  const [copyError, setCopyError] = useState<unknown>();
  const [checked, setChecked] = useState<Date>();
  const [refresh, setRefresh] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        const result = await api.get<McpStatus>("/api/mcp");
        if (active) {
          setStatus(result);
          setError(undefined);
        }
      } catch (reason) {
        if (active) setError(reason);
      } finally {
        if (active) setChecked(new Date());
      }
    };
    void check();
    const timer = window.setInterval(check, 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [refresh]);

  const config = status
    ? JSON.stringify(
        { mcpServers: { patio: { command: status.command, args: status.args } } },
        null,
        2,
      )
    : "";

  async function copyConfig() {
    try {
      await navigator.clipboard.writeText(config);
      setCopyError(undefined);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch (reason) {
      setCopyError(reason);
    }
  }

  const state = error || status?.ok === false ? "down" : status ? "up" : "pending";
  const label = { up: t.healthy, down: t.unhealthy, pending: t.checking }[state];
  const detail = error ? t.backendDown : status?.ok ? t.mcpOk(status.latency_ms, status.tools.length) : status?.error;

  return (
    <div className="stack mcp-page">
      <div className="page-heading">
        <div>
          <h1>{t.settings}</h1>
          <a
            className="tour-link"
            href="#tour"
            onClick={(event) => {
              event.preventDefault();
              startTour();
            }}
          >
            {t.tourPrompt}
          </a>
        </div>
      </div>

      <General />

      <KeepRunning />

      <Appearance />

      <Defaults foldersVersion={foldersVersion} />
      <ChatCleanup />

      <AllowedFolders onChange={() => setFoldersVersion((value) => value + 1)} />

      <section className="stack">
        <h2>{t.keyboardShortcuts}</h2>
        <section className="panel">
          <ShortcutList />
        </section>
      </section>

      <section className="stack">
        <h2>{t.mcpStatus}</h2>
        <p className="muted">{t.mcpHelp}</p>
        <section className={`panel mcp-status ${state}`}>
          <span className="status-dot" aria-hidden="true" />
          <div className="mcp-status-text" role="status" aria-live="polite">
            <strong>{label}</strong>
            {detail && <span className="muted">{detail}</span>}
            <small>{t.lastChecked(checked ? checked.toLocaleTimeString(locale()) : t.never)}</small>
          </div>
          <button type="button" onClick={() => setRefresh((value) => value + 1)}>
            {t.checkAgain}
          </button>
        </section>
        <ErrorText error={error} />

        <section className="panel">
          <div className="mcp-section-head">
            <div>
              <h3>{t.connectClient}</h3>
              <p className="muted">{t.connectHelp}</p>
            </div>
            <button type="button" onClick={copyConfig} disabled={!status}>
              {copied ? t.copied : t.copy}
            </button>
          </div>
          {status ? (
            <pre className="mcp-config">
              <code>{config}</code>
            </pre>
          ) : (
            !error && (
              <Loading label={t.loading} className="mcp-config">
                <SkeletonText lines={7} />
              </Loading>
            )
          )}
          <ErrorText error={copyError} />
        </section>

        {status?.ok && (
          <section className="panel">
            <h3>
              {t.tools} <small>{status.tools.length}</small>
            </h3>
            <dl className="mcp-tools">
              {status.tools.map((tool) => (
                <div key={tool.name}>
                  <dt>
                    <code>{tool.name}</code>
                  </dt>
                  <dd>{tool.description}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </section>
    </div>
  );
}
