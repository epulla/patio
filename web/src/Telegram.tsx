import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "./api";
import { ErrorText } from "./App";
import Switch from "./Switch";
import { IconButton } from "./icons";
import { Loading, SkeletonFields } from "./Skeleton";
import { useText } from "./i18n";

type TelegramSettings = { enabled: boolean; allowed_user_ids: number[]; has_token: boolean };

const text = {
  en: {
    telegram: "Telegram",
    help: "Chat with Patio from Telegram. Create a bot with @BotFather, paste its token here, then message the bot. Patio must be running; replies use your default connector and bot.",
    commands: "Commands",
    commandList: [
      ["/new", "Start a fresh chat"],
      ["/chat", "Show the current chat"],
      ["/continue", "Pick a recent chat"],
      ["/continue <chat link>", "Switch to that chat"],
      ["/recents", "Same as /continue (also /recent)"],
    ],
    enabled: "Answer Telegram messages",
    token: "Bot token",
    tokenSaved: "Saved · type to replace",
    saveToken: "Save token",
    removeToken: "Remove token",
    allowed: "Allowed Telegram user IDs",
    allowedHelp: "Separate with commas. Message the bot once: it replies with your ID.",
    invalidIds: "User IDs must be numbers.",
    test: "Test",
    testing: "Testing…",
    connected: (name: string) => `Connected as @${name}`,
    notConnected: "Not connected",
    checking: "Checking…",
    loading: "Loading…",
  },
  es: {
    telegram: "Telegram",
    help: "Chatea con Patio desde Telegram. Crea un bot con @BotFather, pega aquí su token y escríbele al bot. Patio debe estar abierto; las respuestas usan tu conector y bot por defecto.",
    commands: "Comandos",
    commandList: [
      ["/new", "Iniciar un chat nuevo"],
      ["/chat", "Ver el chat actual"],
      ["/continue", "Elegir un chat reciente"],
      ["/continue <enlace del chat>", "Cambiar a ese chat"],
      ["/recents", "Igual que /continue (también /recent)"],
    ],
    enabled: "Responder mensajes de Telegram",
    token: "Token del bot",
    tokenSaved: "Guardado · escribe para reemplazarlo",
    saveToken: "Guardar token",
    removeToken: "Quitar token",
    allowed: "IDs de usuario de Telegram permitidos",
    allowedHelp: "Sepáralos con comas. Escríbele una vez al bot: te responde con tu ID.",
    invalidIds: "Los IDs de usuario deben ser números.",
    test: "Probar",
    testing: "Probando…",
    connected: (name: string) => `Conectado como @${name}`,
    notConnected: "Sin conectar",
    checking: "Comprobando…",
    loading: "Cargando…",
  },
};

export default function Telegram() {
  const t = useText(text);
  const [settings, setSettings] = useState<TelegramSettings>();
  const [token, setToken] = useState("");
  const [ids, setIds] = useState("");
  const [bot, setBot] = useState<string>();
  const [testing, setTesting] = useState(false);
  const [testError, setTestError] = useState<string>();
  const [error, setError] = useState<unknown>();

  // Saves run one at a time from the last saved settings, so a blur save and a quick toggle can't undo each other.
  const saved = useRef<TelegramSettings>(undefined);
  const queue = useRef(Promise.resolve());

  function load(loaded: TelegramSettings) {
    saved.current = loaded;
    setSettings(loaded);
    setIds(loaded.allowed_user_ids.join(", "));
  }

  useEffect(() => {
    api
      .get<TelegramSettings>("/api/settings/telegram")
      .then((loaded) => {
        load(loaded);
        if (loaded.has_token) void test(null);
      })
      .catch(setError);
  }, []);

  function save(change: { enabled?: boolean; allowed_user_ids?: number[]; token?: string }) {
    queue.current = queue.current.then(async () => {
      if (!saved.current) return;
      try {
        const next = await api.put<TelegramSettings>("/api/settings/telegram", {
          enabled: saved.current.enabled,
          allowed_user_ids: saved.current.allowed_user_ids,
          token: null,
          ...change,
        });
        load(next);
        setError(undefined);
        if (change.token !== undefined) {
          setToken("");
          setBot(undefined);
          setTestError(undefined);
          if (next.has_token) void test(null);
        }
      } catch (reason) {
        setError(reason);
      }
    });
  }

  function saveToken(event: FormEvent) {
    event.preventDefault();
    if (token.trim()) void save({ token: token.trim() });
  }

  function saveIds() {
    if (!settings) return;
    const parts = ids.split(/[\s,]+/).filter(Boolean);
    if (parts.some((part) => !/^\d+$/.test(part))) return setError(new Error(t.invalidIds));
    const next = parts.map(Number);
    if (next.join() === settings.allowed_user_ids.join()) return;
    void save({ allowed_user_ids: next });
  }

  async function test(candidate: string | null) {
    setTesting(true);
    try {
      const result = await api.post<{ username: string }>("/api/settings/telegram/test", { token: candidate });
      setBot(result.username);
      setTestError(undefined);
    } catch (reason) {
      setBot(undefined);
      setTestError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setTesting(false);
    }
  }

  const state = bot ? "up" : testError ? "down" : "pending";
  const label = testing ? t.checking : bot ? t.connected(bot) : (testError ?? t.notConnected);

  return (
    <section className="stack">
      <h2>{t.telegram}</h2>
      <p className="muted">{t.help}</p>
      <section className="shortcut-list">
        <section>
          <h3>{t.commands}</h3>
          <dl>
            {t.commandList.map(([command, description]) => (
              <div key={command} className="shortcut-row">
                <dt>{description}</dt>
                <dd>
                  <kbd>{command}</kbd>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </section>
      <section className={`panel mcp-status ${state}`}>
        <span className="status-dot" aria-hidden="true" />
        <div className="mcp-status-text" role="status" aria-live="polite">
          <strong>{label}</strong>
        </div>
        <IconButton type="button" className="ghost" icon="activity" label={testing ? t.testing : t.test} disabled={testing || (!token.trim() && !settings?.has_token)} onClick={() => test(token.trim() || null)} />
      </section>
      <section className="panel stack defaults-panel">
        {settings ? (
          <>
            <form className="inline-form" onSubmit={saveToken}>
              <label className="grow">
                {t.token}
                <input
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={settings.has_token ? t.tokenSaved : ""}
                  value={token}
                  onChange={(event) => setToken(event.target.value)}
                />
              </label>
              <IconButton className="ghost" icon="check" label={t.saveToken} disabled={!token.trim()} />
              {settings.has_token && (
                <IconButton type="button" className="danger-text" icon="trash" label={t.removeToken} onClick={() => save({ token: "" })} />
              )}
            </form>
            <div className="inline-form">
              <label className="grow">
                {t.allowed}
                <input
                  inputMode="numeric"
                  spellCheck={false}
                  value={ids}
                  onChange={(event) => setIds(event.target.value)}
                  onBlur={saveIds}
                  onKeyDown={(event) => event.key === "Enter" && saveIds()}
                />
                <small className="muted">{t.allowedHelp}</small>
              </label>
            </div>
            <Switch label={t.enabled} checked={settings.enabled} onChange={(enabled) => save({ enabled })} />
          </>
        ) : (
          !error && (
            <Loading label={t.loading}>
              <SkeletonFields count={2} />
            </Loading>
          )
        )}
        <ErrorText error={error} />
      </section>
    </section>
  );
}
