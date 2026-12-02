import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { Icon } from "./icons";
import { Skeleton } from "./Skeleton";
import { useText } from "./i18n";

const text = {
  en: { pinned: "Pinned", loading: "loading", none: "none", modelLabel: "Model", loadingModels: "Loading models…", chooseModel: "Choose a model", searchModels: "Search models", refreshModels: "Refresh models", noMatch: (query: string) => `No models match “${query}”`, unpin: "Unpin", pin: "Pin", pinTip: (unpin: boolean, shortcut: string) => `${unpin ? "Unpin" : "Pin"} (${shortcut})` },
  es: { pinned: "Fijados", loading: "cargando", none: "ninguno", modelLabel: "Modelo", loadingModels: "Cargando modelos…", chooseModel: "Elige un modelo", searchModels: "Buscar modelos", refreshModels: "Actualizar modelos", noMatch: (query: string) => `Ningún modelo coincide con “${query}”`, unpin: "Quitar de fijados", pin: "Fijar", pinTip: (unpin: boolean, shortcut: string) => `${unpin ? "Quitar de fijados" : "Fijar"} (${shortcut})` },
};

export type ModelOption = { id: string; label: string; description?: string; efforts?: string[]; default_effort?: string };

const popWidth = 320;
const popHeight = 390;

const provider = (id: string) => (id.includes("/") ? id.slice(0, id.indexOf("/")) : "");
const shortLabel = (m: ModelOption) => (m.label === m.id && provider(m.id) ? m.id.slice(provider(m.id).length + 1) : m.label);

const pinsKey = "model-pins";
const pinShortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌥P" : "Alt+P";

function loadPins(kind: string): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(pinsKey) ?? "{}")?.[kind];
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function savePins(kind: string, ids: string[]) {
  let all: Record<string, string[]> = {};
  try {
    all = JSON.parse(localStorage.getItem(pinsKey) ?? "{}") ?? {};
  } catch {
    // Corrupt pins are dropped; they are a UI preference only.
  }
  localStorage.setItem(pinsKey, JSON.stringify({ ...all, [kind]: ids }));
}

export default function ModelPicker({
  models,
  value,
  loading,
  disabled,
  up,
  pinKind,
  refreshing,
  onRefresh,
  onChange,
}: {
  models: ModelOption[];
  value: string;
  loading: boolean;
  disabled?: boolean;
  up?: boolean;
  /** Connector kind; pinned models are remembered per kind. */
  pinKind?: string;
  refreshing?: boolean;
  /** Called with force=false on open and force=true from the refresh button. */
  onRefresh?: (force: boolean) => void;
  onChange: (id: string) => void;
}) {
  const t = useText(text);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [place, setPlace] = useState<CSSProperties>({});
  const [pins, setPins] = useState<string[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const opensUp = useRef(false);
  const id = useId();

  const all = value && !models.some((m) => m.id === value) ? [...models, { id: value, label: value }] : models;
  const current = all.find((m) => m.id === value);
  const q = query.trim().toLowerCase();
  const visible = all.filter((m) => !q || [m.id, m.label, m.description ?? ""].some((text) => text.toLowerCase().includes(q)));
  const providers = [...new Set(visible.map((m) => provider(m.id)))].map((name) => ({
    name,
    models: visible.filter((m) => provider(m.id) === name),
  }));
  const layout = (pinIDs: string[]) => {
    const pinned = pinIDs.flatMap((pin) => visible.filter((m) => m.id === pin));
    // The unnamed group (e.g. "Default") has no header, so it stays above "Pinned".
    return [
      ...providers.filter((group) => !group.name),
      ...(pinned.length ? [{ name: t.pinned, models: pinned }] : []),
      ...providers.filter((group) => group.name),
    ];
  };
  const groups = layout(pins);
  const ordered = groups.flatMap((group) => group.models);
  const starts = groups.map((_, i) => groups.slice(0, i).reduce((n, group) => n + group.models.length, 0));
  const optionID = (index: number) => `${id}-option-${index}`;

  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const resize = () => setOpen(false);
    // The popup is fixed-positioned to escape dialog overflow, so it follows the trigger on outside scroll.
    const scroll = (event: Event) => {
      if (root.current?.contains(event.target as Node)) return;
      const rect = trigger.current?.getBoundingClientRect();
      if (!rect || rect.bottom < 0 || rect.top > innerHeight) return setOpen(false);
      position(opensUp.current);
    };
    document.addEventListener("mousedown", outside);
    document.addEventListener("scroll", scroll, true);
    addEventListener("resize", resize);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("scroll", scroll, true);
      removeEventListener("resize", resize);
    };
  }, [open]);

  useEffect(() => {
    if (open) document.getElementById(optionID(active))?.scrollIntoView({ block: "nearest" });
  }, [open, active, query]);

  function position(openUp?: boolean) {
    const rect = trigger.current!.getBoundingClientRect();
    const above = rect.top - 22;
    const below = innerHeight - rect.bottom - 22;
    openUp ??= (up ? above < popHeight : below < popHeight) ? above > below : !!up;
    opensUp.current = openUp;
    setPlace({
      ...(openUp ? { bottom: innerHeight - rect.top + 6 } : { top: rect.bottom + 6 }),
      ...(up
        ? { right: Math.max(16, innerWidth - rect.right) }
        : { left: Math.max(16, Math.min(rect.left, innerWidth - popWidth - 16)) }),
      maxHeight: openUp ? above : below,
    });
  }

  function show() {
    position();
    setQuery("");
    setPins(pinKind ? loadPins(pinKind) : []);
    // Open at the top (pinned models first); the current model keeps its check mark.
    setActive(0);
    setOpen(true);
    onRefresh?.(false);
  }

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  function pick(model: ModelOption) {
    if (model.id !== value) onChange(model.id);
    close();
  }

  function togglePin(model: ModelOption) {
    if (!pinKind) return;
    const next = pins.includes(model.id) ? pins.filter((id) => id !== model.id) : [...pins, model.id];
    savePins(pinKind, next);
    setPins(next);
    // Keep the same model highlighted; rows move when "Pinned" changes size.
    setActive(layout(next).flatMap((group) => group.models).lastIndexOf(model));
  }

  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    // code, not key: Option+P types "π" on macOS.
    if (event.altKey && !event.metaKey && !event.ctrlKey && event.code === "KeyP") {
      event.preventDefault();
      if (ordered[active]?.id) togglePin(ordered[active]);
      return;
    }
    if (event.key === "Escape") {
      event.stopPropagation();
      return close();
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (ordered[active]) pick(ordered[active]);
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    if (ordered.length) setActive((active + (event.key === "ArrowDown" ? 1 : -1) + ordered.length) % ordered.length);
  }

  return (
    <div
      className="model-picker"
      ref={root}
      onBlur={(event) => {
        if (!root.current?.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={trigger}
        type="button"
        className={up ? "model-trigger tip-up" : "model-trigger"}
        aria-label={`${t.modelLabel}: ${loading ? t.loading : current ? current.label : t.none}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-busy={loading}
        data-tip={open ? undefined : current?.id || undefined}
        disabled={disabled || loading}
        onClick={() => (open ? close() : show())}
      >
        <span className="model-trigger-label">{loading ? <Skeleton width={120} /> : current ? shortLabel(current) : t.chooseModel}</span>
        <Icon name="chevronDown" />
      </button>
      <span className="sr-only" role="status">{loading ? t.loadingModels : ""}</span>
      {open && (
        <div
          className="model-pop"
          style={place}
          // Keep focus in the search box when clicking options or padding.
          onMouseDown={(event) => event.target instanceof HTMLInputElement || event.preventDefault()}
        >
          <div className="model-search">
            <input
              autoFocus
              role="combobox"
              aria-label={t.searchModels}
              aria-expanded="true"
              aria-controls={`${id}-list`}
              aria-activedescendant={ordered[active] ? optionID(active) : undefined}
              placeholder={t.searchModels}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={keyDown}
            />
            {onRefresh && (
              <button
                type="button"
                className="icon ghost"
                aria-label={t.refreshModels}
                aria-busy={refreshing}
                data-tip={t.refreshModels}
                disabled={refreshing}
                onClick={() => onRefresh(true)}
              >
                {refreshing ? <span className="spinner" aria-hidden="true" /> : <Icon name="refresh" />}
              </button>
            )}
          </div>
          <ul id={`${id}-list`} role="listbox" aria-label={t.searchModels}>
            {ordered.length === 0 && <li className="model-empty muted">{t.noMatch(query.trim())}</li>}
            {groups.map((group, g) => (
              <li key={g} role="presentation">
                {group.name && <div className="model-group muted">{group.name}</div>}
                <ul role="group" aria-label={group.name || undefined}>
                  {group.models.map((model, m) => {
                    const index = starts[g] + m;
                    const isPinned = pins.includes(model.id);
                    return (
                      <li
                        key={model.id}
                        id={optionID(index)}
                        role="option"
                        aria-selected={model.id === value}
                        data-active={index === active || undefined}
                        onMouseMove={() => setActive(index)}
                        onClick={() => pick(model)}
                      >
                        <span className="model-check">{model.id === value && <Icon name="check" />}</span>
                        <span className="model-text">
                          <span>{shortLabel(model)}</span>
                          {model.description && <span className="model-description muted">{model.description}</span>}
                        </span>
                        {pinKind && model.id && (
                          <button
                            type="button"
                            tabIndex={-1}
                            className="model-pin"
                            aria-label={`${isPinned ? t.unpin : t.pin} ${model.label}`}
                            aria-pressed={isPinned}
                            aria-keyshortcuts="Alt+P"
                            data-tip={t.pinTip(isPinned, pinShortcut)}
                            onClick={(event) => {
                              event.stopPropagation();
                              togglePin(model);
                            }}
                          >
                            <Icon name="pin" />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
