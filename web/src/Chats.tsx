import { confirmDialog } from "./confirm";
import {
  memo,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type CSSProperties,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  type UIEvent,
} from "react";
import { marked, type Token, type Tokens } from "marked";
import Markdown, { copyMarkdown } from "./Markdown";
import Menu from "./Menu";
import ModelPicker, { type ModelOption } from "./ModelPicker";
import EffortPicker from "./EffortPicker";
import {
  api,
  type AllowedFolder,
  type Bot,
  type Chat,
  type ChatApproval,
  type ChatAnswer,
  type ChatAttachment,
  type ChatDefaults,
  type ChatMessage,
  type ChatQuestion,
  type Connector,
  type Effort,
  type FlowStatus,
  type Workflow,
} from "./api";
import { ErrorText, navigate, shortDate } from "./App";
import { Icon, IconButton, type IconName } from "./icons";
import SplitButton from "./SplitButton";
import Switch from "./Switch";
import { formatBytes } from "./Settings";
import { ConnectorRequired } from "./Connectors";
import { requestNewPinnedChat, newPinnedShortcut, addGroup, allPinnedIds, moveGroup, groupDragType, chatDragType, pinColors, pinStyle, setGroupColor, type PinColor, deleteGroup, groupOf, isUnpinKey, moveTab, stepIndex, tabMoveStep, tabStep, maxPins, moveToGroup, pin, pinNumber, pinShortcut, rememberPinnedChat, renameGroup, setActiveGroup, setGroupView, setPins, shownPin, type PinView, lastPinnedChat, maxPanes, pruneSplit, replaceLeaf, setGroupSplit, setSplitRatio, splitLeaf, splitLeaves, type SplitEdge, type SplitNode, unpin, unpinAriaShortcut, unpinShortcut, usePinGroups, usePins } from "./pins";
import Picker from "./Picker";
import { Loading, Skeleton, SkeletonText } from "./Skeleton";
import { chatLink, mentionsBot, useMentions } from "./mentions";
import { trackComposer } from "./Notifications";
import { finishSend, isSending, loadDraft, onRestore, restoreDraft, saveDraft, takeDraft } from "./drafts";
import { chatAncestors, chatTree, loadTreeOpen, saveTreeOpen } from "./chatTree";
import Lightbox from "./Lightbox";
import ChatFiles from "./ChatFiles";
import { imageTypes, keepFileDrop, pastedFile, shrinkImage } from "./attachments";
import { markSeen, statusIcons, statusLabels, syncChatStatus, useChatStatus } from "./chatStatus";
import { canSpeak, SpeakButton } from "./speech";
import PinTabs, { dragGhost, reorderType as pinTabType, useGroupReorder } from "./PinTabs";
import type { usePinnedChats } from "./ChatDock";
import { lang, locale, useText } from "./i18n";
import { onEvent } from "./desktop";
import { useComposerResize, useSplitter } from "./splitter";

const labels = {
  en: { fromChat: "From", deletedChat: "a deleted chat", expandMessage: "Expand message", collapseMessage: "Collapse message", continuedFrom: "Continued from", handedOffCount: (n: number) => `Handed off to ${n} chat${n === 1 ? "" : "s"}`, viewFlow: "View flow", waitingHandoffs: "Waiting for handoffs", startWorkflow: "Start workflow", startWorkflowIn: (name: string) => `Start ${name} in this chat`, defaultModel: "Default", queue: "Queue", queuedList: "Queued messages", queuedNote: "Sent together after the current reply.", ownBotMention: (name: string) => `${name} is already in this chat; mention another bot to hand off.`, queuedSteerNote: "Sent together after the current reply, or now to steer it.", queueHeld: "Queue paused.", queueHeldHopCap: "Paused: too many agent messages in a row.", queueHeldError: "Paused after a failed or stopped reply.", outgoingPaused: (title: string, reason: string) => `Your message to ${title} is paused${reason === "error" ? ": its last reply failed or was stopped." : ": too many agent messages in a row."}`, openPausedChat: (title: string) => `Open ${title}`, sendQueued: "Send now", cancelQueued: (text: string) => `Cancel queued message: ${text}`, queuedAnnounce: "Message queued", late: "late", lateTitle: "The app was closed at the scheduled time, so this ran when it opened again.", copied: "Copied", copy: "Copy", copyLink: "Copy link", childChats: (title: string, n: number) => `${title}: ${n} handoff chat${n === 1 ? "" : "s"}`, handoffs: (n: number) => `${n} handoff${n === 1 ? "" : "s"}`, chatOptions: (title: string) => `${title} options`, unpinFirst: (max: number) => `Unpin a chat first (max ${max}).`, layout: "Layout", views: { one: "One tab", grid: "All in a grid", split: "Custom split" }, splitHint: "Drag a tab onto a pane edge to split it, or onto its middle to replace it", chats: "Chats", newChat: "New chat", searchChats: (shortcut: string) => `Search chats (${shortcut})`, clearSearch: "Clear search", noMatches: (query: string) => `No chats match “${query}”.`, searching: "Searching…", collapseList: "Collapse chat list", expandList: "Expand chat list", expandNoChats: "Expand chat list (no chats yet)", resizeList: "Resize chat list", resizeFiles: "Resize chat files", resizeComposer: "Resize message box", pinned: (n: number) => `Pinned (${n})`, group: (name: string, n: number) => `${name} (${n})`, newGroup: "New group", newPinnedChat: (shortcut: string) => `New pinned chat (${shortcut})`, groupOptions: "Pin groups", newGroupName: (n: number) => `Group ${n}`, groupName: "Group name", groupActions: (name: string) => `${name} options`, rename: "Rename", color: "Color", colors: { pink: "Pink", red: "Red", orange: "Orange", yellow: "Yellow", green: "Green", teal: "Teal", blue: "Blue", purple: "Purple" }, renameHint: "Double-click to rename", deleteGroup: () => "Delete group", deleteNamedGroup: (name: string) => `Delete ${name}`, deleteGroupHint: "Unpins its chats; the chats stay", moveToGroup: (name: string) => `Move to ${name}`, groupFull: (name: string) => `${name} is full (max ${maxPins}). Unpin a chat there first.`, emptyGroup: (name: string) => `${name} has no chats yet. Pin one from the list.`, scheduled: "scheduled", pinnedWord: "pinned", noChats: "No chats yet.", unpin: "Unpin chat", pin: "Pin chat", dragSwap: "Drag to swap", moveChat: "Move chat", moveEarlier: "Move earlier", moveLater: "Move later", moveUp: "Move up", moveDown: "Move down", dragGroup: "Drag to reorder", resizeColumns: "Resize columns", resizeRows: "Resize rows", pickChat: "Pick a chat or start a new one.", startChat: "start a chat", attachLimit: (max: number) => `Attach at most ${max} files per message.`, imageLarge: (name: string) => `${name} is larger than 10 MB.`, textLarge: (name: string) => `${name} is larger than 1 GB. Files can be up to 1 GB.`, stopThinking: "Stop the reply to change reasoning effort", thinkingHint: "How hard the model reasons before answering. Higher is slower but smarter.", thinkingLive: "Thinking…", resultLoadError: (reason: unknown) => `Could not load the result: ${reason}`, resultLoading: "Loading result…", toolResult: "Tool result", chars: (size: number) => `${size} chars`, charsK: (size: string) => `${size}k chars`, showFolder: "Show in folder", approvalRequest: (name: string) => `Approval request for ${name}`, deny: "Deny", chooseMany: "Choose one or more", selectedCount: (n: number) => `${n} selected`, otherAnswer: (header: string) => `Other answer for ${header}`, otherOptional: "Other answer (optional)", sendAnswers: "Send answers", next: "Next", chooseFolder: "Choose folder", close: "Close", folderPath: "Folder path", noFolders: "No folders inside.", connector: "Connector", noConnector: "No chat connector", model: "Model", effort: "Reasoning effort", folderLabel: "Folder", folders: "Folders", current: "current", wantFolders: "Want more folders?", addSettings: "Add them in Settings", cancel: "Cancel", useFolder: "Use this folder", startChatButton: "Start chat", scratchFolder: "Scratch folder (no files shared)", bot: "Bot", noBot: "No bot", addFolders: "Add folders in Settings → Allowed folders.", focusChat: (shortcut: string) => `Focus this chat with ${shortcut}`, attachments: "Attachments", autoAllowed: "Auto-allowed", failed: "failed", allow: (name: string) => `Allow ${name}?`, allowOnce: "Allow once", askedOne: "Asked 1 question:", askedMany: (n: number) => `Asked ${n} questions:`, questionsFromAssistant: "Questions from the assistant", questionTabs: "Questions", minimizeQuestions: "Minimize questions", dismissQuestions: "Dismiss questions", expandQuestions: "Expand", questionsWaiting: (n: number) => `${n} question${n === 1 ? "" : "s"} from the assistant`, back: "Back", chatTitle: "Chat title", closeSplit: "Close split", splitSide: "Split side by side", splitStacked: "Split stacked", chatActions: "Chat actions", openMain: "Open main window", openWindow: "Open in new window", deleteChat: "Delete chat", scheduledTask: "Scheduled task", assistantReplying: "Assistant is replying.", resizeSplit: "Resize split", dropFiles: "Drop files to attach", filesToSend: "Files to send", remove: (name: string) => `Remove ${name}`, uploading: "Uploading…", message: "Message", placeholder: "Message… @ bot · # ticket · [[ chat", sendHint: "Enter to send · Shift+Enter for a new line", connectorRemovedPlaceholder: "This chat's connector was removed", attachFiles: "Attach files", folder: (name: string) => `Folder: ${name}`, chatSettings: "Chat settings", autoAllowOn: "Chat settings (auto-allow is on)", thinking: "Thinking", showThinking: "Show thinking", claudeThinking: "Claude Code doesn't share its reasoning, so no thinking appears in this chat", codexThinking: "Show Codex's reasoning summaries when it sends them; simple questions often have none", modelThinking: "Show the model's reasoning above its replies", autoAllow: "Auto-allow", autoAllowHint: "Every file change and command runs without asking", askEvery: "Ask before every file change and command", share: (label: string) => `Share ${label} with the agent`, sharing: (label: string) => `Sharing ${label} with the agent. Click to stop`, clickShare: (label: string) => `Click to share ${label} with the agent`, connectorRemoved: "Connector removed", stop: "Stop", send: "Send", missingChat: "This chat no longer exists.", loadingChat: "Loading chat…", loadingChats: "Loading chats…", folderNone: "Scratch folder (no files shared)", hint: "Ask anything. The assistant can read files in this chat's folder and use your tickets. Attach text, CSV, PDF, Office, zip and image files with the paperclip, drag and drop, or paste.", working: "Working", allowChanges: "Allow every file change and command in this chat without asking? You can turn it off anytime.", turnOnAutoAllow: "Turn on auto-allow", deleteConfirm: (title: string) => `Delete chat \"${title}\"?`, replyReceived: "Reply received.", jumpLatest: "Jump to latest", editQueued: (text: string) => `Edit queued message: ${text}`, cancelQueuedTip: "Cancel message", editQueuedTitle: "Edit queued message", saveQueued: "Save", saveSendQueued: "Save and send now", queuedGone: "This message was already sent or removed.", queuedEmpty: "Write a message or cancel it instead." },
  es: { fromChat: "De", deletedChat: "un chat eliminado", expandMessage: "Expandir mensaje", collapseMessage: "Contraer mensaje", continuedFrom: "Continúa de", handedOffCount: (n: number) => `Delegado a ${n} chat${n === 1 ? "" : "s"}`, viewFlow: "Ver flujo", waitingHandoffs: "Esperando traspasos", startWorkflow: "Iniciar flujo", startWorkflowIn: (name: string) => `Iniciar ${name} en este chat`, defaultModel: "Predeterminado", queue: "Encolar", queuedList: "Mensajes en cola", queuedNote: "Se envían juntos después de la respuesta actual.", ownBotMention: (name: string) => `${name} ya está en este chat; menciona otro bot para delegar.`, queuedSteerNote: "Se envían juntos después de la respuesta actual, o ahora para redirigirla.", queueHeld: "Cola en pausa.", queueHeldHopCap: "En pausa: demasiados mensajes de agentes seguidos.", queueHeldError: "En pausa tras una respuesta fallida o detenida.", outgoingPaused: (title: string, reason: string) => `Tu mensaje a ${title} está en pausa${reason === "error" ? ": su última respuesta falló o se detuvo." : ": demasiados mensajes de agentes seguidos."}`, openPausedChat: (title: string) => `Abrir ${title}`, sendQueued: "Enviar ahora", cancelQueued: (text: string) => `Cancelar mensaje en cola: ${text}`, queuedAnnounce: "Mensaje en cola", late: "tarde", lateTitle: "La app estaba cerrada a la hora programada y se ejecutó al volver a abrirla.", copied: "Copiado", copy: "Copiar", copyLink: "Copiar enlace", childChats: (title: string, n: number) => `${title}: ${n} chat${n === 1 ? "" : "s"} delegado${n === 1 ? "" : "s"}`, handoffs: (n: number) => `${n} traspaso${n === 1 ? "" : "s"}`, chatOptions: (title: string) => `Opciones de ${title}`, unpinFirst: (max: number) => `Quita un chat de fijados primero (máx. ${max}).`, layout: "Diseño", views: { one: "Una pestaña", grid: "Todas en cuadrícula", split: "División personalizada" }, splitHint: "Arrastra una pestaña al borde de un panel para dividirlo, o al centro para reemplazarlo", chats: "Chats", newChat: "Nuevo chat", searchChats: (shortcut: string) => `Buscar chats (${shortcut})`, clearSearch: "Borrar búsqueda", noMatches: (query: string) => `Ningún chat coincide con “${query}”.`, searching: "Buscando…", collapseList: "Contraer lista de chats", expandList: "Expandir lista de chats", expandNoChats: "Expandir lista de chats (aún no hay chats)", resizeList: "Cambiar tamaño de la lista de chats", resizeFiles: "Cambiar tamaño de los archivos del chat", resizeComposer: "Cambiar tamaño del cuadro de mensaje", pinned: (n: number) => `Fijados (${n})`, group: (name: string, n: number) => `${name} (${n})`, newGroup: "Nuevo grupo", newPinnedChat: (shortcut: string) => `Nuevo chat fijado (${shortcut})`, groupOptions: "Grupos fijados", newGroupName: (n: number) => `Grupo ${n}`, groupName: "Nombre del grupo", groupActions: (name: string) => `Opciones de ${name}`, rename: "Renombrar", color: "Color", colors: { pink: "Rosa", red: "Rojo", orange: "Naranja", yellow: "Amarillo", green: "Verde", teal: "Turquesa", blue: "Azul", purple: "Morado" }, renameHint: "Doble clic para renombrar", deleteGroup: () => "Eliminar grupo", deleteNamedGroup: (name: string) => `Eliminar ${name}`, deleteGroupHint: "Quita sus chats de fijados; los chats se conservan", moveToGroup: (name: string) => `Mover a ${name}`, groupFull: (name: string) => `${name} está lleno (máx. ${maxPins}). Quita un chat de ahí primero.`, emptyGroup: (name: string) => `${name} aún no tiene chats. Fija uno desde la lista.`, scheduled: "programado", pinnedWord: "fijado", noChats: "Aún no hay chats.", unpin: "Quitar chat de fijados", pin: "Fijar chat", dragSwap: "Arrastra para intercambiar", moveChat: "Mover chat", moveEarlier: "Mover antes", moveLater: "Mover después", moveUp: "Mover arriba", moveDown: "Mover abajo", dragGroup: "Arrastra para reordenar", resizeColumns: "Cambiar tamaño de columnas", resizeRows: "Cambiar tamaño de filas", pickChat: "Elige un chat o inicia uno nuevo.", startChat: "iniciar un chat", attachLimit: (max: number) => `Adjunta como máximo ${max} archivos por mensaje.`, imageLarge: (name: string) => `${name} supera los 10 MB.`, textLarge: (name: string) => `${name} supera 1 GB. Los archivos pueden pesar hasta 1 GB.`, stopThinking: "Detén la respuesta para cambiar el esfuerzo de razonamiento", thinkingHint: "Cuánto razona el modelo antes de responder. Más alto tarda más, pero es más inteligente.", thinkingLive: "Razonando…", resultLoadError: (reason: unknown) => `No se pudo cargar el resultado: ${reason}`, resultLoading: "Cargando resultado…", toolResult: "Resultado de la herramienta", chars: (size: number) => `${size} caracteres`, charsK: (size: string) => `${size} mil caracteres`, showFolder: "Mostrar en carpeta", approvalRequest: (name: string) => `Solicitud de aprobación para ${name}`, deny: "Rechazar", chooseMany: "Elige una o más", selectedCount: (n: number) => (n === 1 ? "1 seleccionada" : `${n} seleccionadas`), otherAnswer: (header: string) => `Otra respuesta para ${header}`, otherOptional: "Otra respuesta (opcional)", sendAnswers: "Enviar respuestas", next: "Siguiente", chooseFolder: "Elegir carpeta", close: "Cerrar", folderPath: "Ruta de la carpeta", noFolders: "No hay carpetas aquí.", connector: "Conector", noConnector: "No hay conector de chat", model: "Modelo", effort: "Esfuerzo de razonamiento", folderLabel: "Carpeta", folders: "Carpetas", current: "actual", wantFolders: "¿Quieres más carpetas?", addSettings: "Agrégalas en Ajustes", cancel: "Cancelar", useFolder: "Usar esta carpeta", startChatButton: "Iniciar chat", scratchFolder: "Carpeta temporal (sin archivos compartidos)", bot: "Bot", noBot: "Sin bot", addFolders: "Agrega carpetas en Ajustes → Carpetas permitidas.", focusChat: (shortcut: string) => `Enfocar este chat con ${shortcut}`, attachments: "Archivos adjuntos", autoAllowed: "Permitido automáticamente", failed: "falló", allow: (name: string) => `¿Permitir ${name}?`, allowOnce: "Permitir una vez", askedOne: "Hizo 1 pregunta:", askedMany: (n: number) => `Hizo ${n} preguntas:`, questionsFromAssistant: "Preguntas del asistente", questionTabs: "Preguntas", minimizeQuestions: "Minimizar preguntas", dismissQuestions: "Descartar preguntas", expandQuestions: "Expandir", questionsWaiting: (n: number) => `${n} pregunta${n === 1 ? "" : "s"} del asistente`, back: "Atrás", chatTitle: "Título del chat", closeSplit: "Cerrar división", splitSide: "Dividir en paralelo", splitStacked: "Dividir apilado", chatActions: "Acciones del chat", openMain: "Abrir ventana principal", openWindow: "Abrir en ventana nueva", deleteChat: "Eliminar chat", scheduledTask: "Tarea programada", assistantReplying: "El asistente está respondiendo.", resizeSplit: "Cambiar tamaño de división", dropFiles: "Suelta archivos para adjuntarlos", filesToSend: "Archivos para enviar", remove: (name: string) => `Quitar ${name}`, uploading: "Subiendo…", message: "Mensaje", placeholder: "Mensaje… @ bot · # ticket · [[ chat", sendHint: "Enter para enviar · Shift+Enter para salto de línea", connectorRemovedPlaceholder: "Se quitó el conector de este chat", attachFiles: "Adjuntar archivos", folder: (name: string) => `Carpeta: ${name}`, chatSettings: "Ajustes del chat", autoAllowOn: "Ajustes del chat (permisos automáticos activos)", thinking: "Razonamiento", showThinking: "Mostrar razonamiento", claudeThinking: "Claude Code no comparte su razonamiento, así que no aparece en este chat", codexThinking: "Mostrar resúmenes de razonamiento de Codex cuando los envíe; las preguntas simples a menudo no tienen", modelThinking: "Mostrar el razonamiento del modelo sobre sus respuestas", autoAllow: "Permitir automáticamente", autoAllowHint: "Todos los cambios de archivos y comandos se ejecutan sin preguntar", askEvery: "Preguntar antes de cada cambio de archivo y comando", share: (label: string) => `Compartir ${label} con el agente`, sharing: (label: string) => `Compartiendo ${label} con el agente. Haz clic para dejar de compartir`, clickShare: (label: string) => `Haz clic para compartir ${label} con el agente`, connectorRemoved: "Se quitó el conector", stop: "Detener", send: "Enviar", missingChat: "Este chat ya no existe.", loadingChat: "Cargando chat…", loadingChats: "Cargando chats…", folderNone: "Carpeta temporal (sin archivos compartidos)", hint: "Pregunta lo que quieras. El asistente puede leer archivos de la carpeta del chat y usar tus tickets. Adjunta archivos de texto, CSV, PDF, Office, zip e imágenes con el clip, arrástralos o pégalos.", working: "Procesando", allowChanges: "¿Permitir todos los cambios de archivos y comandos en este chat sin preguntar? Puedes desactivarlo cuando quieras.", turnOnAutoAllow: "Activar permisos automáticos", deleteConfirm: (title: string) => `¿Eliminar el chat \"${title}\"?`, replyReceived: "Llegó una respuesta.", jumpLatest: "Ir al último mensaje", editQueued: (text: string) => `Editar mensaje en cola: ${text}`, cancelQueuedTip: "Cancelar mensaje", editQueuedTitle: "Editar mensaje en cola", saveQueued: "Guardar", saveSendQueued: "Guardar y enviar ahora", queuedGone: "Este mensaje ya se envió o se quitó.", queuedEmpty: "Escribe un mensaje o cancélalo." },
};

const viewIcons: Record<PinView, IconName> = { one: "square", grid: "boards", split: "columns" };

const mac = /Mac|iPhone|iPad/.test(navigator.platform);
const newChatShortcut = mac ? "⌘N" : "Ctrl+N";
const newChatAriaShortcut = mac ? "Meta+N" : "Control+N";
const searchShortcut = mac ? "⌘F" : "Ctrl+F";
const filesShortcut = mac ? "⌘⇧E" : "Ctrl+Shift+E";

// Toggles the files panel of the focused chat (or the only chat on screen).
addEventListener("keydown", (event) => {
  if (!(event.metaKey || event.ctrlKey) || !event.shiftKey || event.altKey || event.key.toLowerCase() !== "e") return;
  if (document.querySelector("dialog[open]")) return;
  const panes = document.querySelectorAll(".conversation-files");
  const pane = document.activeElement?.closest(".conversation-files") ?? (panes.length === 1 ? panes[0] : null);
  const toggle = pane?.querySelector<HTMLButtonElement>("[data-files-toggle]");
  if (!toggle) return;
  event.preventDefault();
  toggle.click();
});

type ChatDetail = {
  chat: Chat;
  messages: ChatMessage[];
  pending_approvals: ChatApproval[];
  auto_approvals?: ChatApproval[];
  parent: LinkedChat | null;
  children: LinkedChat[];
  version: string;
  flow_status?: FlowStatus;
  // Points at older messages not loaded yet; null once the first message is loaded.
  next_cursor: string | null;
  open_question: ChatMessage | null;
};
type LinkedChat = { id: string; title: string };
type ChatEvent =
  | { type: "delta"; text: string }
  | { type: "thinking_delta"; text: string }
  | { type: "tool" | "thinking" | "question"; message: ChatMessage }
  | { type: "tool_result"; message_id: string; tool_result_size: number; tool_error: boolean }
  | { type: "done"; message?: ChatMessage }
  | { type: "error"; message: string }
  | { type: "approval" }
  | { type: "queue" };
type PausedOutgoing = { chat_id: string; title: string; reason: "hop_cap" | "error" };
type QueuedMessage = {
  id: string;
  text: string;
  attachments: ChatAttachment[];
  created_at: string;
  from_chat_id: string | null;
  from_chat_title: string;
};

export const lateTitle = labels[lang()].lateTitle;

const modelCache = new Map<string, ModelOption[]>();

export function useModels(connectorID: string | null | undefined) {
  const t = useText(labels);
  const fallbackModels: ModelOption[] = [{ id: "", label: t.defaultModel }];
  const cached = connectorID ? modelCache.get(connectorID) : fallbackModels;
  const [state, setState] = useState({ id: connectorID, models: cached ?? fallbackModels, loading: !cached, refreshing: false });
  // Only the latest request may update state, so a slow revalidation can't overwrite a newer list.
  const latest = useRef(0);
  function load(id: string, force: boolean) {
    const request = ++latest.current;
    setState((s) => (s.id === id ? { ...s, refreshing: true } : s));
    api
      .get<{ models: ModelOption[]; note?: string }>(`/api/connectors/${id}/models${force ? "?refresh=1" : ""}`)
      .then((result) => {
        if (request !== latest.current) return;
        const models = result.models.length ? result.models : fallbackModels;
        // A note means the connector failed; keep the last good list, else show what came back and retry next time.
        if (!result.note) modelCache.set(id, models);
        setState({ id, models: modelCache.get(id) ?? models, loading: false, refreshing: false });
      })
      .catch(() => request === latest.current && setState({ id, models: modelCache.get(id) ?? fallbackModels, loading: false, refreshing: false }));
  }
  useEffect(() => {
    latest.current++;
    if (!connectorID) return setState({ id: connectorID, models: fallbackModels, loading: false, refreshing: false });
    const hit = modelCache.get(connectorID);
    setState({ id: connectorID, models: hit ?? fallbackModels, loading: !hit, refreshing: false });
    if (!hit) load(connectorID, false);
  }, [connectorID]);
  const refresh = (force: boolean) => connectorID && load(connectorID, force);
  return state.id === connectorID ? { ...state, refresh } : { models: fallbackModels, loading: true, refreshing: false, refresh };
}

function MessageTime({ iso }: { iso: string }) {
  const t = useText(labels);
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const now = new Date();
  const time: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" };
  const options: Intl.DateTimeFormatOptions =
    date.toDateString() === now.toDateString()
      ? time
      : { month: "short", day: "numeric", ...(date.getFullYear() !== now.getFullYear() && { year: "numeric" }), ...time };
  return (
    <time className="message-time" dateTime={iso} title={date.toLocaleString(locale())}>
      {date.toLocaleString(locale(), options)}
    </time>
  );
}

function CopyButton({ text }: { text: string }) {
  const t = useText(labels);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <IconButton
      type="button"
      className="ghost"
      icon={copied ? "check" : "copy"}
      label={copied ? t.copied : t.copy}
      onClick={() => copyMarkdown(text).then(() => setCopied(true), () => undefined)}
    />
  );
}

type ChatPage = { chats: Chat[]; next_cursor: string | null };

const pageSize = 50;
const paneType = "application/x-chat-pane";
const tabType = "application/x-chat-tab";

// Within a quarter of an edge splits the pane there; elsewhere replaces its chat.
function dropZone(event: DragEvent, element: HTMLElement): SplitEdge | "center" {
  const box = element.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width;
  const y = (event.clientY - box.top) / box.height;
  const edge = Math.min(x, 1 - x, y, 1 - y);
  if (edge > 0.25) return "center";
  return edge === x ? "left" : edge === 1 - x ? "right" : edge === y ? "top" : "bottom";
}

type SplitBox = { x: number; y: number; w: number; h: number };

// Pane and divider boxes of a split tree, as fractions of the split area; path is the a/b steps to each divider's node.
function splitLayout(node: SplitNode, box: SplitBox = { x: 0, y: 0, w: 1, h: 1 }, path = "") {
  const out = { panes: [] as (SplitBox & { chat: string })[], dividers: [] as { path: string; box: SplitBox; dir: "row" | "column"; ratio: number }[] };
  if ("chat" in node) {
    out.panes.push({ ...box, chat: node.chat });
    return out;
  }
  const row = node.dir === "row";
  const a = row ? { ...box, w: box.w * node.ratio } : { ...box, h: box.h * node.ratio };
  const b = row ? { ...box, x: box.x + a.w, w: box.w - a.w } : { ...box, y: box.y + a.h, h: box.h - a.h };
  const first = splitLayout(node.a, a, path + "a");
  const second = splitLayout(node.b, b, path + "b");
  out.panes.push(...first.panes, ...second.panes);
  out.dividers.push({ path, box, dir: node.dir, ratio: node.ratio }, ...first.dividers, ...second.dividers);
  return out;
}

// Absolute position for box; inner edges give up gap px each so neighbors sit 2 * gap apart.
function placeBox(box: SplitBox, gap: number): CSSProperties {
  const before = (start: number) => (start > 1e-6 ? gap : 0);
  const after = (end: number) => (end < 1 - 1e-6 ? gap : 0);
  return {
    position: "absolute",
    left: `calc(${box.x * 100}% + ${before(box.x)}px)`,
    top: `calc(${box.y * 100}% + ${before(box.y)}px)`,
    width: `calc(${box.w * 100}% - ${before(box.x) + after(box.x + box.w)}px)`,
    height: `calc(${box.h * 100}% - ${before(box.y) + after(box.y + box.h)}px)`,
  };
}

// Remounted per page (key) so a still-visible sentinel fires again.
function LoadMore({ onVisible }: { onVisible: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const callback = useRef(onVisible);
  callback.current = onVisible;
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && callback.current());
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} className="chat-list-end" aria-hidden="true" />;
}

function ChatRowsSkeleton() {
  return Array.from({ length: 6 }, (_, index) => (
    <div key={index} className="chat-link skeleton-chat-row">
      <Skeleton width={index % 2 ? "70%" : "85%"} />
      <Skeleton width="40%" height={10} />
    </div>
  ));
}

export default function Chats({
  id,
  refresh,
  windowed,
  pinned,
}: {
  id?: string;
  refresh: number;
  windowed?: boolean;
  pinned?: ReturnType<typeof usePinnedChats>;
}) {
  const t = useText(labels);
  const statusText = useText(statusLabels);
  const [chats, setChats] = useState<Chat[]>([]);
  const [connectors, setConnectors] = useState<Connector[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<unknown>();
  const [reload, setReload] = useState(0);
  const pins = usePins();
  const groups = usePinGroups();
  const activeGroup = groups.groups.find((group) => group.id === groups.active)!;
  const pinnedIds = new Map(groups.groups.flatMap((group) => group.ids.map((chatID) => [chatID, group.color] as const)));
  const chatPinStyle = (chatID: string) => {
    const color = pinnedIds.get(chatID);
    return color && pinStyle(color);
  };
  const showGroups = pinnedIds.size > 0 || groups.groups.length > 1;
  const [renaming, setRenaming] = useState<string>();
  const [copiedRow, setCopiedRow] = useState<string>();
  useEffect(() => {
    if (!copiedRow) return;
    const timer = setTimeout(() => setCopiedRow(undefined), 1500);
    return () => clearTimeout(timer);
  }, [copiedRow]);
  const [treeOpen, setTreeOpen] = useState(loadTreeOpen);
  function changeTreeOpen(change: (open: Set<string>) => void) {
    const parents = new Set(chats.map((chat) => chat.parent_chat_id));
    const next = new Set([...treeOpen].filter((chatID) => parents.has(chatID)));
    change(next);
    saveTreeOpen(next);
    setTreeOpen(next);
  }
  const toggleTree = (chatID: string) =>
    changeTreeOpen((open) => (open.has(chatID) ? open.delete(chatID) : open.add(chatID)));
  // The open chat's parents expand so it shows in the list.
  // Keyed on the ancestry itself, so a parent loading later still expands but a deliberate collapse stays.
  const ancestry = id ? chatAncestors(chats, id).join() : "";
  useEffect(() => {
    const hidden = ancestry.split(",").filter((chatID) => chatID && !treeOpen.has(chatID));
    if (hidden.length) changeTreeOpen((open) => hidden.forEach((chatID) => open.add(chatID)));
  }, [id, ancestry]);
  const reorder = useGroupReorder(groups.groups);
  const groupDropped = useRef(false);
  const [dropInto, setDropInto] = useState<string>();
  const [listOpen, setListOpen] = useState(() => localStorage.getItem("chat-list") !== "closed");
  const [botColors, setBotColors] = useState<Map<string, string>>(new Map());
  useEffect(() => {
    if (listOpen) return;
    api
      .get<Bot[]>("/api/bots")
      .then((bots) => setBotColors(new Map(bots.map((bot) => [bot.id, bot.color]))))
      .catch(() => undefined);
  }, [listOpen]);
  const listSplitter = useSplitter({ storageKey: "chat-list-width", defaultWidth: 220, min: 180, max: 480, side: "right", label: t.resizeList });
  const [cursor, setCursor] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  // Tagged with their query so a background refresh updates them in place instead of flashing "Searching…".
  const [found, setFound] = useState<{ query: string; chats?: Chat[] }>();
  const searchInput = useRef<HTMLInputElement>(null);
  const loadedCount = useRef(0);
  const generation = useRef(0);
  const loadingMore = useRef(false);
  const existingPins = useRef(new Set<string>());
  // The rail scrolls, which would clip a CSS [data-tip] tooltip, so it is positioned fixed instead.
  const [tip, setTip] = useState<{ text: string; top: number; left: number; focus: boolean }>();

  function showTip(button: HTMLElement, text: string, focus: boolean) {
    if (focus && !button.matches(":focus-visible")) return;
    const rect = button.getBoundingClientRect();
    setTip({ text, top: rect.top + rect.height / 2, left: rect.right + 8, focus });
  }

  // With a single connector the dialog has nothing to choose, so create the chat with its defaults.
  const startingChat = useRef(false);
  async function newChat() {
    if (connectors.length !== 1) return setCreating(true);
    if (startingChat.current) return;
    startingChat.current = true;
    try {
      const chat = await createChatWithDefaults(connectors[0]);
      setReload((value) => value + 1);
      navigate(`/ai/chats/${chat.id}`);
    } catch (reason) {
      setError(reason);
    } finally {
      startingChat.current = false;
    }
  }

  // Connectors reload on mount and after a connector edit, not on every background refresh.
  const connectorsStale = useRef(true);
  useEffect(() => {
    const onChange = () => {
      connectorsStale.current = true;
      setReload((value) => value + 1);
    };
    addEventListener("connectors-changed", onChange);
    return () => removeEventListener("connectors-changed", onChange);
  }, []);

  useEffect(() => {
    const current = ++generation.current;
    Promise.all([
      api.get<ChatPage>(`/api/chats?limit=${Math.max(pageSize, loadedCount.current)}`),
      connectorsStale.current ? api.get<Connector[]>("/api/connectors") : undefined,
    ])
      .then(([page, connectorList]) => {
        if (current !== generation.current) return;
        setChats(page.chats);
        syncChatStatus(page.chats);
        setCursor(page.next_cursor);
        if (connectorList) {
          connectorsStale.current = false;
          setConnectors(connectorList);
        }
        setLoaded(true);
        setError(undefined);
        const listed = new Set(page.chats.map((chat) => chat.id));
        for (const pinned of allPinnedIds()) {
          if (listed.has(pinned) || existingPins.current.has(pinned)) continue;
          api
            .get(`/api/chats/${pinned}`)
            .then(() => existingPins.current.add(pinned))
            .catch((err: unknown) => {
              if (!(err instanceof Error) || err.message !== "chat not found") return;
              unpin(pinned);
            });
        }
      })
      .catch(setError);
  }, [refresh, reload]);

  useEffect(() => {
    loadedCount.current = chats.length;
  }, [chats]);

  const search = query.trim();
  useEffect(() => {
    if (!search) return;
    let stale = false;
    const timer = setTimeout(() => {
      api
        .get<ChatPage>(`/api/chats?limit=200&q=${encodeURIComponent(search)}`)
        .then((page) => !stale && setFound({ query: search, chats: page.chats }))
        .catch((reason) => {
          if (stale) return;
          setFound({ query: search });
          setError(reason);
        });
    }, 200);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [search, refresh]);

  useEffect(() => {
    if (windowed) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey || event.key.toLowerCase() !== "f") return;
      if (document.querySelector("dialog[open]")) return;
      event.preventDefault();
      localStorage.setItem("chat-list", "open");
      setListOpen(true);
      requestAnimationFrame(() => searchInput.current?.select());
    };
    addEventListener("keydown", onKeyDown);
    return () => removeEventListener("keydown", onKeyDown);
  }, [windowed]);
  // Settled once the current search answers or fails; a failed one has no results.
  const settled = found?.query === search;
  const results = settled ? found.chats : undefined;
  const listed = search ? (results ?? []) : chats;

  // Opening a chat pinned in another group switches to that group, so its grid shows.
  useEffect(() => {
    const group = id && groupOf(id);
    if (group) setActiveGroup(group.id);
  }, [id]);

  async function loadMore() {
    if (!cursor || loadingMore.current) return;
    loadingMore.current = true;
    const current = generation.current;
    try {
      const page = await api.get<ChatPage>(`/api/chats?limit=${pageSize}&cursor=${encodeURIComponent(cursor)}`);
      if (current !== generation.current) return;
      syncChatStatus(page.chats);
      setChats((chats) => {
        const seen = new Set(chats.map((chat) => chat.id));
        return [...chats, ...page.chats.filter((chat) => !seen.has(chat.id))];
      });
      setCursor(page.next_cursor);
    } catch (err) {
      setError(err);
    } finally {
      loadingMore.current = false;
    }
  }

  function togglePin(chatID: string) {
    if (groupOf(chatID)) return unpin(chatID);
    if (!pin(chatID)) setError(new Error(t.unpinFirst(maxPins)));
  }

  async function deleteChat(chat: Chat) {
    if (!(await confirmDialog(t.deleteConfirm(chat.title)))) return;
    try {
      await api.delete(`/api/chats/${chat.id}`);
      if (groupOf(chat.id)) unpin(chat.id);
      if (chat.id === id) navigate("/ai/chats");
      setReload((value) => value + 1);
    } catch (reason) {
      setError(reason);
    }
  }

  function moveChat(chatID: string, groupID: string, name: string) {
    if (!moveToGroup(chatID, groupID)) setError(new Error(t.groupFull(name)));
  }

  // Naming needs the full list, so a group made from the collapsed rail expands it.
  function createGroup() {
    const groupID = addGroup(t.newGroupName(groups.groups.length + 1));
    localStorage.setItem("chat-list", "open");
    setListOpen(true);
    setTip(undefined);
    navigate("/ai/chats");
    setRenaming(groupID);
  }

  function openGroup(groupID: string) {
    setActiveGroup(groupID);
    navigate("/ai/chats");
  }

  const grid = useRef<HTMLDivElement>(null);
  const [gridWidth, setGridWidth] = useState(0);
  const [responsiveSizes, setResponsiveSizes] = useState<{ key: string; cols: number[]; rows: number[] }>();
  const [drag, setDrag] = useState<{ from: number; over?: number }>();
  const flip = useRef<Map<string, DOMRect>>(undefined);

  // FLIP: remember pane positions before a swap, then slide each pane from there to its new cell.
  useLayoutEffect(() => {
    const before = flip.current;
    flip.current = undefined;
    if (!before || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    grid.current?.querySelectorAll<HTMLElement>("[data-pane]").forEach((pane) => {
      const old = before.get(pane.dataset.pane!);
      const now = pane.getBoundingClientRect();
      if (!old || (old.left === now.left && old.top === now.top)) return;
      pane.animate([{ transform: `translate(${old.left - now.left}px, ${old.top - now.top}px)` }, { transform: "none" }], {
        duration: 200,
        easing: "ease-out",
      });
    });
  }, [pins.ids]);

  function swap(from: number, to: number) {
    flip.current = new Map(
      [...(grid.current?.querySelectorAll<HTMLElement>("[data-pane]") ?? [])].map((pane) => [pane.dataset.pane!, pane.getBoundingClientRect()]),
    );
    const ids = [...pins.ids];
    [ids[from], ids[to]] = [ids[to], ids[from]];
    setPins({ ...pins, ids });
  }

  const showGroup = !windowed && pins.ids.length > 0 && (!id || pins.ids.includes(id));
  const showGrid = showGroup && activeGroup.view === "grid";
  const shown = showGroup && !showGrid ? id ?? shownPin(pins.ids) : id;
  const split: SplitNode | undefined =
    showGroup && activeGroup.view === "split" ? pruneSplit(activeGroup.split, pins.ids) ?? { chat: shown! } : undefined;
  const placed = splitLeaves(split);
  // A pinned chat opened outside the split (tab, Cmd+N, list) replaces the last focused pane.
  useLayoutEffect(() => {
    if (!split || !id || placed.includes(id)) return;
    const last = lastPinnedChat();
    setGroupSplit(activeGroup.id, replaceLeaf(split, last && placed.includes(last) ? last : placed[0], id));
  }, [split, id]);
  useEffect(() => {
    if (showGroup && shown) rememberPinnedChat(shown);
  }, [showGroup, shown]);
  // The pane last focused or clicked, while the route stays the same; its tab shows as active.
  const [focusedPane, setFocusedPane] = useState<{ chat: string; route?: string }>();
  function focusPane(chatID: string) {
    rememberPinnedChat(chatID);
    setFocusedPane((prev) => (prev?.chat === chatID && prev.route === id ? prev : { chat: chatID, route: id }));
  }
  const routeTab = split ? id : shown;
  const activeTab =
    focusedPane && focusedPane.route === id && (showGrid ? pins.ids : placed).includes(focusedPane.chat) ? focusedPane.chat : routeTab;
  const dragged = useRef<string>(undefined);

  function startDrag(chatID: string, event: DragEvent, title: string) {
    event.dataTransfer.setData(tabType, chatID);
    event.dataTransfer.effectAllowed = "move";
    dragged.current = chatID;
    dragGhost(event, title);
  }

  function endDrag() {
    dragged.current = undefined;
    grid.current?.querySelectorAll<HTMLElement>("[data-drop]").forEach((pane) => delete pane.dataset.drop);
  }
  useLayoutEffect(() => {
    const element = grid.current;
    if (!showGrid || !element) return;
    setGridWidth(element.clientWidth);
    const observer = new ResizeObserver(() => setGridWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, [showGrid]);

  const columnCount = Math.max(1, Math.min(pins.cols.length, Math.floor((gridWidth + 6) / 566)));
  const rowCount = Math.ceil(pins.ids.length / columnCount);
  const desktopLayout = columnCount === pins.cols.length;
  const layoutKey = `${pins.ids.length}:${columnCount}`;
  const temporarySizes = responsiveSizes?.key === layoutKey ? responsiveSizes : undefined;
  const columns = desktopLayout ? pins.cols : temporarySizes?.cols ?? Array(columnCount).fill(1 / columnCount);
  const rows = desktopLayout ? pins.rows : temporarySizes?.rows ?? Array(rowCount).fill(1 / rowCount);
  const columnTotal = columns.reduce((sum, size) => sum + size, 0);
  const fullRows = Math.floor(pins.ids.length / columnCount);
  const status = useChatStatus(chats.map((chat) => chat.id));
  const visible = (showGrid ? pins.ids : split ? placed : shown ? [shown] : []).join();
  useEffect(() => visible.split(",").forEach(markSeen), [visible, status]);

  function openPin(chatID: string) {
    navigate(`/ai/chats/${chatID}`);
    document.querySelector<HTMLTextAreaElement>(`[data-pane="${chatID}"] textarea`)?.focus();
  }

  const showTabs = !windowed && (pins.ids.length > 0 || !!id);
  useEffect(() => {
    if (!showTabs) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      const chatID = document.activeElement?.closest<HTMLElement>("[data-pane]")?.dataset.pane ?? shown ?? id;
      if (isUnpinKey(event)) {
        if (!chatID) return;
        event.preventDefault();
        // Closing an unpinned chat's preview tab leaves the chat itself alone.
        return pins.ids.includes(chatID) ? unpin(chatID) : navigate("/ai/chats");
      }
      const move = tabMoveStep(event);
      if (move) {
        if (!chatID || !pins.ids.includes(chatID)) return;
        event.preventDefault();
        const index = pins.ids.indexOf(chatID);
        // moveTab counts the insertion point before removing the tab, so moving right skips one more.
        return moveTab(chatID, move > 0 ? index + 2 : index - 1);
      }
      const step = tabStep(event);
      const n = step
        ? pins.ids.length && stepIndex(chatID ? pins.ids.indexOf(chatID) : -1, step, pins.ids.length) + 1
        : pinNumber(event, pins.ids.length);
      if (!n) return;
      event.preventDefault();
      openPin(pins.ids[n - 1]);
    };
    addEventListener("keydown", onKeyDown);
    return () => removeEventListener("keydown", onKeyDown);
  }, [showTabs, pins.ids, shown, id]);

  useEffect(() => {
    if (windowed || (loaded && !connectors.length)) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey || event.key.toLowerCase() !== "n") return;
      event.preventDefault();
      if (document.querySelector("dialog[open]")) return;
      newChat();
    };
    addEventListener("keydown", onKeyDown);
    return () => removeEventListener("keydown", onKeyDown);
  }, [windowed, loaded, connectors]);
  // The tray menu's New chat opens /ai/chats?new.
  useEffect(() => {
    if (windowed || !loaded) return;
    const onNavigate = () => {
      if (!new URLSearchParams(location.search).has("new")) return;
      history.replaceState({}, "", location.pathname);
      if (connectors.length) newChat();
    };
    onNavigate();
    addEventListener("popstate", onNavigate);
    return () => removeEventListener("popstate", onNavigate);
  }, [windowed, loaded, connectors]);
  // Where a tab dragged over pane would land, or undefined when it can't drop there.
  function splitDrop(event: DragEvent<HTMLElement>, chatID: string) {
    const chat = dragged.current;
    if (!chat || chat === chatID || !event.dataTransfer.types.includes(tabType)) return;
    const zone = dropZone(event, event.currentTarget);
    if (zone !== "center" && !placed.includes(chat) && placed.length >= maxPanes) return;
    return { chat, zone };
  }

  // Panes stay siblings keyed by chat, so changing the split moves them instead of remounting them.
  // The drop highlight is a DOM attribute: drag events fire constantly, and state would re-render every pane.
  function renderSplit(node: SplitNode) {
    const { panes, dividers } = splitLayout(node);
    return (
      <>
        {panes.map((box) => {
          const chatID = box.chat;
          const index = pins.ids.indexOf(chatID);
          return (
            <div
              key={chatID}
              className="grid-pane"
              data-pane={chatID}
              style={placeBox(box, 3)}
              onFocus={() => focusPane(chatID)}
              onPointerDown={() => focusPane(chatID)}
              onDragOver={(event) => {
                const target = splitDrop(event, chatID);
                if (!target) return void delete event.currentTarget.dataset.drop;
                event.preventDefault();
                event.currentTarget.dataset.drop = target.zone;
              }}
              onDragLeave={(event) => {
                const box = event.currentTarget.getBoundingClientRect();
                const inside = event.clientX > box.left && event.clientX < box.right && event.clientY > box.top && event.clientY < box.bottom;
                if (!inside) delete event.currentTarget.dataset.drop;
              }}
              onDrop={(event) => {
                const target = splitDrop(event, chatID);
                if (!target) return;
                event.preventDefault();
                endDrag();
                setGroupSplit(activeGroup.id, target.zone === "center" ? replaceLeaf(node, chatID, target.chat) : splitLeaf(node, chatID, target.zone, target.chat));
                navigate(`/ai/chats/${target.chat}`);
              }}
            >
              <Conversation
                id={chatID}
                refresh={refresh}
                connectors={connectors}
                pinned
                focused={chatID === id}
                onPin={() => togglePin(chatID)}
                onChanged={() => setReload((value) => value + 1)}
                pane={
                  <>
                    <span
                      className="pane-grip"
                      draggable
                      aria-hidden="true"
                      data-tip={t.splitHint}
                      onDragStart={(event) =>
                        startDrag(chatID, event, event.currentTarget.closest(".conversation-head")?.querySelector("input")?.value || t.chats)
                      }
                      onDragEnd={endDrag}
                    >
                      <Icon name="grip" />
                    </span>
                    <kbd className="pin-kbd" data-tip={t.focusChat(pinShortcut(index + 1))}>
                      {pinShortcut(index + 1)}
                    </kbd>
                  </>
                }
              />
            </div>
          );
        })}
        {dividers.map(({ path, box, dir, ratio }) => (
          <div key={`split-${path}`} className="split-divider" style={placeBox(box, 0)}>
            <Splitter
              vertical={dir === "row"}
              label={t.resizeSplit}
              sizes={[ratio, 1 - ratio]}
              index={0}
              min={240}
              style={dir === "row" ? { left: `calc(${ratio * 100}% - 3px)`, width: 6, top: 0, bottom: 0 } : { top: `calc(${ratio * 100}% - 3px)`, height: 6, left: 0, right: 0 }}
              onChange={([a, b]) => setGroupSplit(activeGroup.id, setSplitRatio(node, path, a / (a + b)))}
            />
          </div>
        ))}
      </>
    );
  }
  const tracks = (sizes: number[]) => sizes.map((size) => `minmax(360px, ${size}fr)`).join(" 6px ");

  return (
    <div className={windowed ? "chats windowed" : "chats"} style={{ ...pinStyle(activeGroup.color), "--chat-list-width": `${listSplitter.width}px` } as CSSProperties}>
      {!windowed && (
      <aside className={listOpen ? "chat-list" : "chat-list collapsed"} aria-label={t.chats}>
        {listOpen && <div className="splitter chat-list-resize" {...listSplitter.props} />}
        <div className="chat-list-head">
          {listOpen && (connectors.length > 0 || !loaded) && (
            <button
              className="primary new-chat"
              data-tip={`${t.newChat} (${newChatShortcut})`}
              aria-keyshortcuts={newChatAriaShortcut}
              aria-label={t.newChat}
              data-tour="new-chat"
              onClick={newChat}
            >
              <Icon name="plus" /> <span className="new-chat-label">{t.newChat}</span>
            </button>
          )}
          <IconButton
            className="ghost"
            icon={listOpen ? "chevronsLeft" : "chevronsRight"}
            label={
              listOpen
                ? t.collapseList
                : loaded && chats.length === 0 && !error
                  ? t.expandNoChats
                  : t.expandList
            }
            aria-expanded={listOpen}
            onClick={() => {
              localStorage.setItem("chat-list", listOpen ? "closed" : "open");
              setListOpen(!listOpen);
              setTip(undefined);
            }}
          />
        </div>
        {!listOpen && (connectors.length > 0 || !loaded) && (
          <IconButton
            className="ghost"
            icon="plus"
            label={`${t.newChat} (${newChatShortcut})`}
            aria-keyshortcuts={newChatAriaShortcut}
            onClick={newChat}
          />
        )}
        {!listOpen && showGroups && (
          <SplitButton
            icon="boards"
            label={t.group(activeGroup.name, pins.ids.length)}
            menuLabel={t.groupOptions}
            current={showGroup || !id}
            onClick={() => navigate("/ai/chats")}
          >
            {(close) => (
              <>
                {groups.groups.map((group) => (
                  <button
                    key={group.id}
                    role="menuitemradio"
                    aria-checked={group.id === groups.active}
                    onClick={() => (close(), openGroup(group.id))}
                  >
                    <span className="menu-check">{group.id === groups.active && <Icon name="check" />}</span>
                    <span className="pin-mark" style={pinStyle(group.color)} aria-hidden="true"><Icon name="boards" /></span>
                    {t.group(group.name, group.ids.length)}
                  </button>
                ))}
                <hr className="menu-divider" />
                <button role="menuitem" disabled={pins.ids.length >= maxPins} onClick={() => (close(false), requestNewPinnedChat())}>
                  <Icon name="chat" /> {t.newPinnedChat(newPinnedShortcut)}
                </button>
                <button role="menuitem" onClick={() => (close(false), createGroup())}>
                  <Icon name="plus" /> {t.newGroup}
                </button>
                {groups.groups.length > 1 && (
                  <button role="menuitem" className="danger-text" title={t.deleteGroupHint} onClick={() => (close(), deleteGroup(groups.active))}>
                    <Icon name="trash" /> {t.deleteNamedGroup(activeGroup.name)}
                  </button>
                )}
              </>
            )}
          </SplitButton>
        )}
        {!listOpen && chats.length > 0 && (
          <nav className="chat-rail" onScroll={() => setTip(undefined)}>
            {chats.map((chat) => {
              const pinned = pinnedIds.has(chat.id);
              const scheduled = !!chat.scheduled_task_id;
              const state = status[chat.id];
              const botColor = chat.bot_id ? botColors.get(chat.bot_id) : undefined;
              return (
                <button
                  key={chat.id}
                  className="chat-initial"
                  data-bot={botColor ? "" : undefined}
                  style={{ ...chatPinStyle(chat.id), "--bot": botColor } as CSSProperties}
                  aria-label={`${chat.title}${state ? `, ${statusText[state]}` : ""}${scheduled ? `, ${t.scheduled}${chat.scheduled_late ? ` (${t.late})` : ""}` : ""}${pinned ? `, ${t.pinnedWord}` : ""}`}
                  aria-current={!showGroup && chat.id === id ? "page" : undefined}
                  onClick={() => navigate(`/ai/chats/${chat.id}`)}
                  onMouseEnter={(event) => showTip(event.currentTarget, chat.title, false)}
                  onFocus={(event) => showTip(event.currentTarget, chat.title, true)}
                  onMouseLeave={() => setTip(undefined)}
                  onBlur={() => setTip(undefined)}
                >
                  {[...chat.title.trim()][0]?.toUpperCase() ?? "?"}
                  {(state || scheduled || pinned) && (
                    <span className="chat-badges" aria-hidden="true">
                      {state ? (
                        <span className="dock-dot" data-state={state}>
                          <Icon name={statusIcons[state]} />
                        </span>
                      ) : pinned ? (
                        <span className="badge-pinned">
                          <Icon name="pin" />
                        </span>
                      ) : (
                        <span className={chat.scheduled_late ? "badge-scheduled late" : "badge-scheduled"}>
                          <Icon name="clock" />
                        </span>
                      )}
                    </span>
                  )}
                </button>
              );
            })}
            {cursor && <LoadMore key={chats.length} onVisible={loadMore} />}
          </nav>
        )}
        {tip && (
          <div className={tip.focus ? "rail-tip focus" : "rail-tip"} aria-hidden="true" style={{ top: tip.top, left: tip.left }}>
            {tip.text}
          </div>
        )}
        <ErrorText error={error} />
        {listOpen && (chats.length > 0 || !loaded) && (
          <div className="chat-search" role="search">
            <Icon name="search" />
            <input
              ref={searchInput}
              type="search"
              aria-label={t.searchChats(searchShortcut)}
              placeholder={t.searchChats(searchShortcut)}
              value={query}
              disabled={!loaded}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Escape") return;
                setQuery("");
                event.currentTarget.blur();
              }}
            />
            {query && <IconButton type="button" className="ghost" icon="x" label={t.clearSearch} onClick={() => (setQuery(""), searchInput.current?.focus())} />}
          </div>
        )}
        {listOpen && loaded && chats.length === 0 && !error && <p className="muted">{t.noChats}</p>}
        {listOpen && search && (
          <p className={settled ? "muted chat-search-empty" : "sr-only"} role="status">
            {!settled ? t.searching : results?.length === 0 ? t.noMatches(search) : ""}
          </p>
        )}
        {listOpen && (
        <nav
          ref={reorder.list}
          onDragOver={(event) => event.dataTransfer.types.includes(groupDragType) && event.preventDefault()}
          onDrop={(event) => {
            if (event.dataTransfer.types.includes(groupDragType)) groupDropped.current = true;
          }}
        >
          {!loaded && !error ? (
            <Loading label={t.loadingChats}>
              <ChatRowsSkeleton />
            </Loading>
          ) : (
            search && !settled && (
              <div className="skeleton-area" aria-hidden="true">
                <ChatRowsSkeleton />
              </div>
            )
          )}
          {showGroups && !search &&
            reorder.ordered.map((group, index) => (
              <div
                key={group.id}
                className={`chat-row group-row${dropInto === group.id ? " drop-into" : ""}`}
                style={pinStyle(group.color)}
                data-group={group.id}
                data-dragging={reorder.dragging === group.id ? "" : undefined}
                draggable={renaming !== group.id}
                title={t.dragGroup}
                onDragStart={(event) => {
                  event.dataTransfer.setData(groupDragType, group.id);
                  event.dataTransfer.effectAllowed = "move";
                  groupDropped.current = false;
                  reorder.start(group.id);
                }}
                onDragOver={(event) => {
                  // A pinned tab or chat row dropped on a group pins the chat there; a group row reorders.
                  if (event.dataTransfer.types.includes(pinTabType) || event.dataTransfer.types.includes(chatDragType)) {
                    event.preventDefault();
                    return setDropInto(group.id);
                  }
                  if (!event.dataTransfer.types.includes(groupDragType)) return;
                  event.preventDefault();
                  reorder.over(group.id, event.currentTarget);
                }}
                onDragLeave={(event) => {
                  // Moving onto the row's own button or menu isn't leaving the row.
                  if (event.currentTarget.contains(event.relatedTarget as Node)) return;
                  setDropInto(undefined);
                }}
                onDrop={(event) => {
                  const chatID = event.dataTransfer.getData(pinTabType) || event.dataTransfer.getData(chatDragType);
                  if (chatID) {
                    event.preventDefault();
                    moveChat(chatID, group.id, group.name);
                  }
                  setDropInto(undefined);
                }}
                onDragEnd={() => reorder.end(groupDropped.current)}
              >
                {renaming === group.id ? (
                  <input
                    className="group-name"
                    aria-label={t.groupName}
                    autoFocus
                    defaultValue={group.name}
                    onFocus={(event) => event.currentTarget.select()}
                    onBlur={(event) => {
                      const name = event.currentTarget.value.trim();
                      if (name) renameGroup(group.id, name);
                      setRenaming(undefined);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") event.currentTarget.value = group.name;
                      if (event.key === "Enter" || event.key === "Escape") event.currentTarget.blur();
                    }}
                  />
                ) : (
                  <button
                    className="chat-link"
                    title={t.renameHint}
                    aria-current={(showGroup || !id) && group.id === groups.active ? "page" : undefined}
                    onClick={() => openGroup(group.id)}
                    onDoubleClick={() => setRenaming(group.id)}
                  >
                    <span className="chat-link-pinned">
                      <Icon name="boards" /> {t.group(group.name, group.ids.length)}
                    </span>
                  </button>
                )}
                {renaming !== group.id && (
                  <Menu label={t.groupActions(group.name)} buttonClassName="icon ghost" button={<Icon name="more" />}>
                    {(close) => (
                      <>
                        <button role="menuitem" onClick={() => (close(false), setRenaming(group.id))}>
                          <Icon name="pencil" /> {t.rename}
                        </button>
                        <div className="pin-swatches" role="group" aria-label={t.color}>
                          {(Object.keys(pinColors) as PinColor[]).map((color) => (
                            <button
                              key={color}
                              role="menuitemradio"
                              aria-checked={group.color === color}
                              aria-label={t.colors[color]}
                              title={t.colors[color]}
                              className="pin-swatch"
                              style={pinStyle(color)}
                              onClick={() => (close(), setGroupColor(group.id, color))}
                            />
                          ))}
                        </div>
                        {index > 0 && (
                          <button role="menuitem" onClick={() => (close(), moveGroup(group.id, index - 1))}>
                            <Icon name="chevronUp" /> {t.moveUp}
                          </button>
                        )}
                        {index < groups.groups.length - 1 && (
                          <button role="menuitem" onClick={() => (close(), moveGroup(group.id, index + 2))}>
                            <Icon name="chevronDown" /> {t.moveDown}
                          </button>
                        )}
                        {groups.groups.length > 1 && (
                          <button role="menuitem" className="danger-text" title={t.deleteGroupHint} onClick={() => (close(false), deleteGroup(group.id))}>
                            <Icon name="trash" /> {t.deleteGroup()}
                          </button>
                        )}
                      </>
                    )}
                  </Menu>
                )}
              </div>
            ))}
          {showGroups && !search && (
            <button className="chat-link new-group" onClick={createGroup}>
              <span className="chat-link-pinned">
                <Icon name="plus" /> {t.newGroup}
              </span>
            </button>
          )}
          {chatTree(listed, status, search ? new Set(listed.map((chat) => chat.id)) : treeOpen).map(({ chat, depth, children, state }) => {
            const pinned = pinnedIds.has(chat.id);
            const expanded = treeOpen.has(chat.id);
            return (
              <div
                key={chat.id}
                className="chat-row chat-item"
                data-tour="chat-row"
                style={{ ...chatPinStyle(chat.id), "--depth": depth } as CSSProperties}
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.setData(chatDragType, chat.id);
                  event.dataTransfer.setData(chatLinkType, chatLink(chat));
                  event.dataTransfer.effectAllowed = "copyMove";
                  dragGhost(event, chat.title);
                }}
                onContextMenu={(event) => {
                  event.preventDefault();
                  event.currentTarget.querySelector<HTMLButtonElement>(".menu > button")?.click();
                }}
              >
                {children > 0 && (
                  <button
                    type="button"
                    className="ghost tree-toggle"
                    data-tour="tree-toggle"
                    aria-expanded={expanded}
                    aria-label={t.childChats(chat.title, children)}
                    onClick={() => toggleTree(chat.id)}
                  >
                    <Icon name={expanded ? "chevronDown" : "chevronRight"} />
                  </button>
                )}
                <button
                  className={children > 0 || depth > 0 ? "chat-link tree-gutter" : "chat-link"}
                  aria-current={!showGroup && chat.id === id ? "page" : undefined}
                  onClick={() => navigate(`/ai/chats/${chat.id}`)}
                >
                  <span className="chat-link-title">
                    {state && (
                      <span className="dock-dot" data-state={state} aria-hidden="true">
                        <Icon name={statusIcons[state]} />
                      </span>
                    )}
                    <span>{chat.title}</span>
                    {state && <span className="sr-only">, {statusText[state]}</span>}
                  </span>
                  <small title={new Date(chat.updated_at).toLocaleString(locale())}>
                    {copiedRow === chat.id ? t.copied : shortDate(chat.updated_at)}
                    {children > 0 && ` · ${t.handoffs(children)}`}
                    {chat.scheduled_task_id && (
                      <>
                        {" · "}
                        <span className={chat.scheduled_late ? "scheduled-clock late" : "scheduled-clock"}>
                          <Icon name="clock" />
                        </span>{" "}
                        {chat.scheduled_late ? t.late : t.scheduled}
                      </>
                    )}
                  </small>
                </button>
                <Menu label={t.chatOptions(chat.title)} buttonClassName="icon ghost" button={<Icon name="more" />}>
                  {(close) => (
                    <>
                      <button
                        role="menuitem"
                        onClick={() => {
                          close();
                          togglePin(chat.id);
                        }}
                      >
                        <Icon name="pin" /> {pinned ? t.unpin : t.pin}
                      </button>
                      <button
                        role="menuitem"
                        onClick={() => {
                          close();
                          navigator.clipboard.writeText(chatLink(chat)).then(() => setCopiedRow(chat.id), () => undefined);
                        }}
                      >
                        <Icon name="link" /> {t.copyLink}
                      </button>
                      <button
                        role="menuitem"
                        className="danger-text"
                        onClick={() => {
                          close();
                          deleteChat(chat);
                        }}
                      >
                        <Icon name="trash" /> {t.deleteChat}
                      </button>
                    </>
                  )}
                </Menu>
                {pinned && <IconButton className="ghost pinned pin-indicator" icon="pin" label={t.unpin} onClick={() => togglePin(chat.id)} />}
              </div>
            );
          })}
          {cursor && !search && <LoadMore key={chats.length} onVisible={loadMore} />}
        </nav>
        )}
      </aside>
      )}
      {showTabs && (
        <PinTabs
          chats={pinned?.chats ?? chats}
          status={{ ...status, ...pinned?.status }}
          current={activeTab}
          placed={split && placed}
          onTabDragStart={split && startDrag}
          onTabDragEnd={endDrag}
          preview={
            id && !pins.ids.includes(id)
              ? {
                  title: chats.find((chat) => chat.id === id)?.title ?? t.chats,
                  status: status[id],
                  onClose: () => navigate("/ai/chats"),
                  onPin: () => togglePin(id),
                }
              : undefined
          }
          onSelect={openPin}
          onUnpin={unpin}
          onGroup={openGroup}
        >
          {pins.ids.length > 0 && (
            <Menu
              label={t.layout}
              buttonClassName="icon ghost"
              button={<Icon name={viewIcons[activeGroup.view]} />}
            >
              {(close) =>
                (["one", "grid", "split"] as PinView[]).map((view) => (
                  <button
                    key={view}
                    role="menuitemradio"
                    aria-checked={activeGroup.view === view}
                    title={view === "split" ? t.splitHint : undefined}
                    onClick={() => (close(), setGroupView(activeGroup.id, view))}
                  >
                    <span className="menu-check">{activeGroup.view === view && <Icon name="check" />}</span>
                    <Icon name={viewIcons[view]} /> {t.views[view]}
                  </button>
                ))
              }
            </Menu>
          )}
        </PinTabs>
      )}
      {showGrid ? (
        <div
          ref={grid}
          className="chat-grid"
          style={{ gridTemplateRows: tracks(rows) }}
          onDragOver={(event) => {
            if (drag && !(event.target as Element).closest(".grid-pane")) setDrag({ from: drag.from });
          }}
          onDragLeave={(event) => {
            const to = event.relatedTarget as Node | null;
            if (drag && to && !event.currentTarget.contains(to)) setDrag({ from: drag.from });
          }}
        >
          {pins.ids.map((chatID, index) => {
            const row = Math.floor(index / columnCount);
            const column = index % columnCount;
            const count = Math.min(columnCount, pins.ids.length - row * columnCount);
            const share = count === columnCount ? columns[column] / columnTotal : 1 / count;
            const offset = count === columnCount ? columns.slice(0, column).reduce((sum, size) => sum + size, 0) / columnTotal : column / count;
            return (
            <div
              key={chatID}
              className="grid-pane"
              data-pane={chatID}
              // WebKit doesn't focus links on click, so pointerdown covers clicking a link in the pane.
              onFocus={() => focusPane(chatID)}
              onPointerDown={() => focusPane(chatID)}
              data-dragging={drag?.from === index || undefined}
              data-drop-target={(drag && drag.from !== index && drag.over === index) || undefined}
              style={{
                gridColumn: 1,
                gridRow: row * 2 + 1,
                width: `calc((100% - ${(count - 1) * 6}px) * ${share})`,
                marginLeft: `calc((100% - ${(count - 1) * 6}px) * ${offset} + ${column * 6}px)`,
              }}
              onDragOver={(event) => {
                if (!event.dataTransfer.types.includes(paneType)) return;
                event.preventDefault();
                if (drag && drag.over !== index) setDrag({ from: drag.from, over: index });
              }}
              onDrop={(event) => {
                const from = event.dataTransfer.getData(paneType);
                if (!from) return;
                event.preventDefault();
                setDrag(undefined);
                if (Number(from) !== index) swap(Number(from), index);
              }}
            >
              <Conversation
                id={chatID}
                refresh={refresh}
                connectors={connectors}
                pinned
                focused={chatID === id}
                onPin={() => togglePin(chatID)}
                onChanged={() => setReload((value) => value + 1)}
                pane={
                  <>
                    <span
                      className="pane-grip"
                      draggable
                      aria-hidden="true"
                      data-tip={t.dragSwap}
                      onDragStart={(event) => {
                        event.dataTransfer.setData(paneType, String(index));
                        event.dataTransfer.effectAllowed = "move";
                        // WebKit snapshots only painted pixels, so drag a solid card instead of the transparent header.
                        const ghost = document.createElement("div");
                        ghost.className = "pane-drag-ghost";
                        ghost.textContent =
                        event.currentTarget.closest(".conversation-head")?.querySelector("input")?.value || t.chats;
                        document.body.append(ghost);
                        event.dataTransfer.setDragImage(ghost, 20, 20);
                        // Defer so the preview is captured before the card is removed and the pane dims.
                        setTimeout(() => {
                          ghost.remove();
                          setDrag({ from: index });
                        });
                      }}
                      onDragEnd={() => setDrag(undefined)}
                    >
                      <Icon name="grip" />
                    </span>
                    <kbd className="pin-kbd" data-tip={t.focusChat(pinShortcut(index + 1))}>
                      {pinShortcut(index + 1)}
                    </kbd>
                    {(pins.ids.length > 1 || groups.groups.length > 1) && (
                      <Menu label={t.moveChat} buttonClassName="icon ghost" button={<Icon name="more" />}>
                        {(close) => (
                          <>
                            {index > 0 && (
                              <button role="menuitem" onClick={() => (close(), swap(index, index - 1))}>
                                <Icon name="chevronLeft" /> {t.moveEarlier}
                              </button>
                            )}
                            {index < pins.ids.length - 1 && (
                              <button role="menuitem" onClick={() => (close(), swap(index, index + 1))}>
                                <Icon name="chevronRight" /> {t.moveLater}
                              </button>
                            )}
                            {groups.groups
                              .filter((group) => group.id !== groups.active)
                              .map((group) => (
                                <button key={group.id} role="menuitem" onClick={() => (close(), moveChat(chatID, group.id, group.name))}>
                                  <Icon name="boards" /> {t.moveToGroup(group.name)}
                                </button>
                              ))}
                          </>
                        )}
                      </Menu>
                    )}
                  </>
                }
              />
            </div>
            );
          })}
          {columns.slice(1).map((_, index) => (
            <Splitter
              key={`col-${index}`}
              vertical
              label={t.resizeColumns}
              sizes={columns}
              index={index}
              min={240}
              style={{
                gridColumn: 1,
                gridRow: `1 / ${fullRows * 2}`,
                width: 6,
                marginLeft: `calc((100% - ${(columnCount - 1) * 6}px) * ${columns.slice(0, index + 1).reduce((sum, size) => sum + size, 0) / columnTotal} + ${index * 6}px)`,
              }}
              onChange={(cols) => desktopLayout
                ? setPins((current) => ({ ...current, cols }))
                : setResponsiveSizes({ key: layoutKey, cols, rows })}
            />
          ))}
          {rows.slice(1).map((_, index) => (
            <Splitter
              key={`row-${index}`}
              label={t.resizeRows}
              sizes={rows}
              index={index}
              min={360}
              style={{ gridRow: index * 2 + 2, gridColumn: "1 / -1" }}
              onChange={(rows) => desktopLayout
                ? setPins((current) => ({ ...current, rows }))
                : setResponsiveSizes({ key: layoutKey, cols: columns, rows })}
            />
          ))}
        </div>
      ) : split ? (
        <div ref={grid} className="chat-split">{renderSplit(split)}</div>
      ) : shown ? (
        <Conversation
          key={shown}
          id={shown}
          refresh={refresh}
          windowed={windowed}
          connectors={connectors}
          pinned={pinnedIds.has(shown)}
          focused={showGroup && shown === id}
          onPin={windowed ? undefined : () => togglePin(shown)}
          onChanged={() => setReload((value) => value + 1)}
        />
      ) : connectors.length || !loaded ? (
        <section className="chat-empty">
          <h1>{t.chats}</h1>
          <p className="muted">{groups.groups.length > 1 ? t.emptyGroup(activeGroup.name) : t.pickChat}</p>
        </section>
      ) : (
        <ConnectorRequired then={t.startChat} />
      )}
      {creating && (
        <NewChatDialog
          connectors={connectors}
          onClose={() => setCreating(false)}
          onCreated={(chat) => {
            setCreating(false);
            setReload((value) => value + 1);
            navigate(`/ai/chats/${chat.id}`);
          }}
        />
      )}
    </div>
  );
}

function Splitter({
  label,
  vertical,
  sizes,
  index,
  min,
  style,
  onChange,
}: {
  label: string;
  vertical?: boolean;
  sizes: number[];
  index: number;
  min: number;
  style?: CSSProperties;
  onChange: (sizes: number[]) => void;
}) {
  function move(element: HTMLElement, start: number[], pixels: number) {
    const box = element.parentElement?.getBoundingClientRect();
    if (!box) return;
    const limit = min / (vertical ? box.width : box.height);
    if (start[index] + start[index + 1] < limit * 2) return;
    const delta = Math.min(Math.max(pixels / (vertical ? box.width : box.height), limit - start[index]), start[index + 1] - limit);
    const next = [...start];
    next[index] += delta;
    next[index + 1] -= delta;
    onChange(next);
  }

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation={vertical ? "vertical" : "horizontal"}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round((sizes[index] / (sizes[index] + sizes[index + 1])) * 100)}
      className="splitter"
      style={style}
      onPointerDown={(event) => {
        event.preventDefault();
        const element = event.currentTarget;
        element.focus();
        const start = sizes;
        const origin = vertical ? event.clientX : event.clientY;
        element.setPointerCapture(event.pointerId);
        element.onpointermove = (moved) => move(element, start, (vertical ? moved.clientX : moved.clientY) - origin);
        element.onlostpointercapture = () => (element.onpointermove = null);
      }}
      onKeyDown={(event) => {
        const steps: Record<string, number> = vertical ? { ArrowLeft: -1, ArrowRight: 1 } : { ArrowUp: -1, ArrowDown: 1 };
        const step = steps[event.key];
        if (!step) return;
        event.preventDefault();
        move(event.currentTarget, sizes, step * 24);
      }}
    />
  );
}

export type PageContext = { icon: IconName; label: string; line: string };

export const startContextKey = (chatID: string) => `chat-context:${chatID}`;

const chatLinkType = "application/x-chat-link";

// Last page context sent per chat, so the same page isn't repeated on every message.
const sentContext = new Map<string, string>();

export function Conversation({
  id,
  refresh,
  windowed,
  compact,
  context: pageContext,
  connectors,
  pinned,
  focused,
  pane,
  onPin,
  onChanged,
}: {
  id: string;
  refresh: number;
  windowed?: boolean;
  compact?: boolean;
  context?: PageContext;
  connectors: Connector[];
  pinned?: boolean;
  focused?: boolean;
  pane?: ReactNode;
  onPin?: () => void;
  onChanged: () => void;
}) {
  const t = useText(labels);
  const uid = useId();
  const [split, setSplit] = useState<"" | "row" | "column">("");
  const [choosingFolder, setChoosingFolder] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);
  // The conversation keeps 280px; the rest (minus the 12px splitter track) is room for the files panel.
  const [filesRoom, setFilesRoom] = useState<number>();
  const measureFiles = useCallback((element: HTMLDivElement | null) => {
    if (!element) return;
    const observer = new ResizeObserver(() => setFilesRoom(element.clientWidth - 292));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const filesSplitter = useSplitter({ storageKey: "chat-files-width", defaultWidth: 300, min: 200, max: 600, side: "left", label: t.resizeFiles, limit: filesRoom });
  const [splitSizes, setSplitSizes] = useState([0.5, 0.5]);
  const input = useRef<HTMLTextAreaElement>(null);
  const [detail, setDetail] = useState<ChatDetail>();
  const composer = useComposerResize(input, compact ? 2 : 3, !!detail, t.resizeComposer);
  const [streaming, setStreaming] = useState("");
  const [thinking, setThinking] = useState("");
  const [running, setRunning] = useState(false);
  const [queue, setQueue] = useState<QueuedMessage[]>([]);
  const [editingQueued, setEditingQueued] = useState<QueuedMessage>();
  // A message sent or cancelled while its editor is open has nothing left to edit.
  useEffect(() => {
    if (editingQueued && !queue.some((q) => q.id === editingQueued.id)) setEditingQueued(undefined);
  }, [queue, editingQueued]);
  // Conversation is keyed by chat id everywhere, so the draft loads once per chat.
  const [text, changeText] = useState("");
  const [draftLoaded, setDraftLoaded] = useState(false);
  const botId = detail?.chat.bot_id ?? undefined;
  const mentions = useMentions(input, changeText, "above", botId);
  const [botName, setBotName] = useState<string>();
  useEffect(() => {
    if (!botId) return setBotName(undefined);
    api
      .get<Bot[]>("/api/bots")
      .then((bots) => setBotName(bots.find((b) => b.id === botId)?.name))
      .catch(() => setBotName(undefined));
  }, [botId]);
  // Context a chat was started with (e.g. from a ticket) wins over the page until the first send.
  const startKey = startContextKey(id);
  const [startContext, setStartContext] = useState<PageContext | undefined>(() => {
    try {
      return JSON.parse(localStorage.getItem(startKey) ?? "null") ?? undefined;
    } catch {
      return undefined;
    }
  });
  const context = startContext ?? pageContext;
  const [contextOff, setContextOff] = useState<string>();
  const contextOn = !!context && contextOff !== context.line;
  const [title, setTitle] = useState("");
  const titleAtFocus = useRef("");
  const [error, setError] = useState<unknown>();
  const [missing, setMissing] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [pending, setPending] = useState<ChatAttachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [viewing, setViewing] = useState<ChatAttachment>();
  const [dragging, setDragging] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const filePicker = useRef<HTMLInputElement>(null);
  const { models, loading: modelsLoading, refreshing: modelsRefreshing, refresh: refreshModels } = useModels(detail?.chat.connector_id);

  // Every db-changed reloads; the server answers "unchanged" when this chat's version still matches.
  const loaded = useRef<{ id: string; version: string }>(undefined);
  // The last sent message, kept across loads until one includes it: pending (matched by its
  // text, since the server may append to it), failed, or the stored copy (matched by id).
  const localSent = useRef<{ message: ChatMessage; text?: string }>(undefined);
  // Loads can resolve out of order; only the newest applied one wins.
  const loadSeq = useRef({ started: 0, applied: 0 });
  // After a local change lands, loads already in flight may carry the old state; skip them.
  const dropStaleLoads = () => {
    loadSeq.current.applied = ++loadSeq.current.started;
  };
  const load = () => {
    const seq = ++loadSeq.current.started;
    return api
      .get<ChatDetail | { unchanged: true }>(
        `/api/chats/${id}${loaded.current?.id === id ? `?version=${encodeURIComponent(loaded.current.version)}` : ""}`,
      )
      .then((value) => {
        if ("unchanged" in value || seq < loadSeq.current.applied) return;
        loadSeq.current.applied = seq;
        loaded.current = { id, version: value.version };
        const local = localSent.current;
        const stored =
          !local ||
          local.message.chat_id !== id ||
          value.messages.some(
            (m) =>
              m.id === local.message.id ||
              (local.text !== undefined &&
                m.role === "user" &&
                !m.from_chat_id &&
                m.created_at >= local.message.created_at &&
                m.content.startsWith(local.text) &&
                m.attachments.map((a) => a.name).join("\n") === local.message.attachments.map((a) => a.name).join("\n")),
          );
        if (stored) localSent.current = undefined;
        const next = !stored && local ? { ...value, messages: [...value.messages, local.message] } : value;
        // Loads return the latest page; older pages loaded on scroll-up stay while it still overlaps them.
        setDetail((current) => {
          const at = current?.messages.findIndex((m) => m.id === value.messages[0]?.id) ?? -1;
          if (!current || at <= 0) return next;
          const fresh = new Set(next.auto_approvals?.map((a) => a.id));
          return {
            ...next,
            // Questions answered elsewhere since their page loaded close here too.
            messages: [
              ...current.messages
                .slice(0, at)
                .map((m) => (m.role === "question" && !m.answered && m.id !== next.open_question?.id ? { ...m, answered: true } : m)),
              ...next.messages,
            ],
            auto_approvals: [...(current.auto_approvals ?? []).filter((a) => !fresh.has(a.id)), ...(next.auto_approvals ?? [])],
            next_cursor: current.next_cursor,
          };
        });
        // An AI title arriving mid-edit must not replace what the user is typing.
        if (document.activeElement?.id !== `${uid}-title`) setTitle(value.chat.title);
        // A load that started before a send can resolve after it.
        setRunning(value.chat.running || isSending(id));
      })
      .catch((reason) => {
        if (String(reason).includes("not found")) setMissing(true);
        else setError(reason);
      });
  };

  const loadQueue = () => api.get<QueuedMessage[]>(`/api/chats/${id}/queue`).then(setQueue).catch(setError);
  // Messages this chat sent that wait in another chat's paused queue.
  const [pausedOut, setPausedOut] = useState<PausedOutgoing[]>([]);
  const loadPausedOut = () =>
    api.get<PausedOutgoing[]>(`/api/chats/${id}/paused-outgoing`).then(setPausedOut).catch(() => setPausedOut([]));

  useEffect(() => {
    void load();
    void loadQueue();
    void loadPausedOut();
  }, [id, refresh]);

  const pausedTargets = pausedOut.map((p) => p.chat_id).join(",");
  useEffect(() => {
    const unsubscribes = pausedOut.map((p) =>
      onEvent(`chat:${p.chat_id}`, (data) => {
        const type = (data as ChatEvent).type;
        if (type === "queue" || type === "done" || type === "error") void loadPausedOut();
      }),
    );
    return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
  }, [id, pausedTargets]);

  async function sendPausedOut(target: string) {
    try {
      await api.post(`/api/chats/${target}/queue/send`, {});
    } catch (reason) {
      setError(reason);
    }
    void loadPausedOut();
  }

  // The input is read-only until the stored draft arrives, so nothing typed races it or saves over it.
  // savedDraft is what the server acknowledged; unsaved holds newer text until a save of it succeeds.
  const savedDraft = useRef("");
  const unsaved = useRef<{ value: string; text: string; attachments: ChatAttachment[] }>(undefined);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const savesInFlight = useRef(0);
  const latest = useRef({ text, pending });
  latest.current = { text, pending };
  // A failed load keeps the input read-only and retries on the next refresh.
  useEffect(() => {
    if (draftLoaded) return;
    let cancelled = false;
    loadDraft(id)
      .then((draft) => {
        if (cancelled) return;
        savedDraft.current = JSON.stringify({ text: draft.text, attachments: draft.attachments });
        changeText(draft.text);
        setPending(draft.attachments);
        setDraftLoaded(true);
        if (!draft.attachments.length) return;
        // Unsent uploads live in server memory, so drop restored chips the server no longer has (e.g. after a restart).
        // Only restored chips are checked; uploads added since then stay.
        api
          .get<ChatAttachment[]>(`/api/chats/${id}/attachments`)
          .then((kept) => {
            const gone = new Set(draft.attachments.filter((a) => !kept.some((k) => k.name === a.name)).map((a) => a.name));
            setPending((current) => current.filter((a) => !gone.has(a.name)));
          })
          .catch(() => undefined);
      })
      .catch((reason) => !cancelled && setError(reason));
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  function flushDraft() {
    clearTimeout(saveTimer.current);
    const draft = unsaved.current;
    if (!draft) return;
    savesInFlight.current++;
    saveDraft(id, draft.text, draft.attachments)
      .then(() => {
        savedDraft.current = draft.value;
        if (unsaved.current === draft) unsaved.current = undefined;
      })
      .catch(setError)
      .finally(() => savesInFlight.current--);
  }

  // Saves after a typing pause, and right away when the composer unmounts (chat switch, window close).
  useEffect(() => {
    if (!draftLoaded) return;
    clearTimeout(saveTimer.current);
    const value = JSON.stringify({ text, attachments: pending });
    // A save still in flight may land a different value, so the matching text is saved again after it.
    if (value === savedDraft.current && !savesInFlight.current) {
      unsaved.current = undefined;
      return;
    }
    unsaved.current = { value, text, attachments: pending };
    saveTimer.current = setTimeout(flushDraft, 500);
  }, [text, pending, draftLoaded]);
  useEffect(() => () => flushDraft(), []);

  // A failed send comes back only into an empty composer, so newer typing wins.
  useEffect(
    () =>
      onRestore(id, (restored) => {
        if (latest.current.text || latest.current.pending.length) return;
        savedDraft.current = "";
        changeText(restored.text);
        setPending(restored.attachments);
      }),
    [],
  );

  useEffect(() => {
    const unsubscribe = onEvent(`chat:${id}`, (data) => {
      const event = data as ChatEvent;
      if (event.type === "approval") void load();
      if (event.type === "queue") {
        void loadQueue();
        void load();
      }
      if (event.type === "delta") setStreaming((current) => current + event.text);
      if (event.type === "thinking_delta") setThinking((current) => current + event.text);
      if (event.type === "thinking") setThinking("");
      if (event.type === "tool_result")
        setDetail((current) =>
          current && {
            ...current,
            messages: current.messages.map((m) =>
              m.id === event.message_id
                ? { ...m, tool_result_size: event.tool_result_size, tool_error: event.tool_error }
                : m,
            ),
          },
        );
      if (event.type === "tool" || event.type === "thinking" || event.type === "question" || event.type === "done") {
        if (event.type === "tool" || event.type === "done") void loadPausedOut();
        const message = event.message;
        if (message)
          setDetail((current) =>
            current && !current.messages.some((m) => m.id === message.id)
              ? { ...current, messages: [...current.messages, message] }
              : current,
          );
        if (event.type === "done") {
          // Same render as the append, so the streamed bubble hands over to the stored reply without a gap.
          setStreaming("");
          setThinking("");
          setRunning(false);
          setAnnouncement(t.replyReceived);
          dropStaleLoads();
          void load();
        }
      }
      if (event.type === "error") {
        setStreaming("");
        setThinking("");
        setRunning(false);
        setError(event.message);
      }
    });
    return unsubscribe;
  }, [id]);

  // Follow new output only while the reader is at the bottom, so scrolling up to read isn't interrupted.
  const atBottom = useRef(true);
  useEffect(() => {
    atBottom.current = true;
  }, [id]);
  // Watch the DOM rather than state: thinking text, tool results, cards and loading images grow the list too.
  const ready = !!detail;
  useEffect(() => {
    const box = end.current?.parentElement;
    if (!box) return;
    const follow = () => {
      if (atBottom.current) box.scrollTop = box.scrollHeight;
    };
    follow();
    const mutations = new MutationObserver(follow);
    mutations.observe(box, { childList: true, subtree: true, characterData: true });
    const resize = new ResizeObserver(follow);
    resize.observe(box);
    box.addEventListener("load", follow, true);
    return () => {
      mutations.disconnect();
      resize.disconnect();
      box.removeEventListener("load", follow, true);
    };
  }, [id, split, ready]);

  // Older messages load when the top of the list nears the viewport; the scroll offset from the bottom is kept.
  const top = useRef<HTMLDivElement>(null);
  const fromBottom = useRef<number>(undefined);
  const olderCursor = detail?.next_cursor;
  useEffect(() => {
    const sentinel = top.current;
    if (!sentinel || !olderCursor) return;
    let loading = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || loading) return;
        loading = true;
        api
          .get<{ messages: ChatMessage[]; auto_approvals: ChatApproval[]; next_cursor: string | null }>(
            `/api/chats/${id}/messages?before=${encodeURIComponent(olderCursor)}`,
          )
          .then((page) => {
            const box = sentinel.parentElement!;
            fromBottom.current = box.scrollHeight - box.scrollTop;
            setDetail(
              (current) =>
                current &&
                (current.next_cursor === olderCursor
                  ? {
                      ...current,
                      messages: [...page.messages, ...current.messages],
                      auto_approvals: [...page.auto_approvals, ...(current.auto_approvals ?? [])],
                      next_cursor: page.next_cursor,
                    }
                  : current),
            );
          })
          .catch((reason) => {
            loading = false;
            setError(reason);
          });
      },
      { root: sentinel.parentElement, rootMargin: "400px 0px 0px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [id, split, olderCursor]);
  useLayoutEffect(() => {
    const box = top.current?.parentElement;
    if (fromBottom.current === undefined || !box) return;
    box.scrollTop = box.scrollHeight - fromBottom.current;
    fromBottom.current = undefined;
  }, [detail]);

  const [away, setAway] = useState(false);
  const onMessagesScroll = (event: UIEvent<HTMLDivElement>) => {
    const box = event.currentTarget;
    const distance = box.scrollHeight - box.scrollTop - box.clientHeight;
    atBottom.current = distance < 80;
    setAway(distance > 200);
  };
  const jump = away && (
    <button
      type="button"
      className="jump-latest"
      onClick={() => end.current?.scrollIntoView({ behavior: "smooth", block: "end" })}
    >
      <Icon name="chevronDown" /> {t.jumpLatest}
    </button>
  );

  useEffect(() => {
    if (focused && ready) input.current?.focus();
  }, [focused, ready]);

  async function attach(picked: File[]) {
    if (!picked.length || uploading) return;
    setError(undefined);
    setUploading(true);
    try {
      const files = await Promise.all(picked.map(shrinkImage));
      const problem = attachmentProblem(files, pending.length);
      if (problem) throw new Error(problem);
      for (const file of files) {
        const added = await api.upload<ChatAttachment[]>(`/api/chats/${id}/attachments`, file);
        setPending((current) => [...current, ...added]);
      }
    } catch (reason) {
      setError(reason);
    } finally {
      setUploading(false);
    }
  }

  async function unattach(attachment: ChatAttachment) {
    try {
      await api.delete(`/api/chats/${id}/attachments/${encodeURIComponent(attachment.name)}`);
      setPending((current) => current.filter((a) => a.name !== attachment.name));
    } catch (reason) {
      setError(reason);
    }
  }

  async function revealAttachment(attachment: ChatAttachment) {
    try {
      await api.post(`/api/chats/${id}/attachments/${encodeURIComponent(attachment.name)}/reveal`, {});
    } catch (reason) {
      setError(reason);
    }
  }

  function onPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const files = Array.from(event.clipboardData.files);
    if (!files.length) return;
    event.preventDefault();
    void attach(files.map(pastedFile));
  }

  function onDragOver(event: DragEvent) {
    if (event.dataTransfer.types.includes(chatLinkType)) {
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
      return;
    }
    if (!connector || !event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    keepFileDrop(event);
    setDragging(true);
  }

  function onDragLeave(event: DragEvent) {
    const box = event.currentTarget.getBoundingClientRect();
    const inside =
      event.clientX > box.left && event.clientX < box.right && event.clientY > box.top && event.clientY < box.bottom;
    if (!inside) setDragging(false);
  }

  // A chat dragged from the list drops in as a Markdown link at the caret.
  function insertLink(link: string) {
    const el = input.current;
    if (!el) return;
    const before = el.value.slice(0, el.selectionStart);
    const inserted = (before && !/\s$/.test(before) ? " " : "") + link + " ";
    const caret = before.length + inserted.length;
    changeText(before + inserted + el.value.slice(el.selectionEnd));
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(caret, caret);
    });
  }

  function onDrop(event: DragEvent) {
    const link = event.dataTransfer.getData(chatLinkType);
    if (link) {
      event.preventDefault();
      event.stopPropagation();
      return insertLink(link);
    }
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    event.stopPropagation();
    setDragging(false);
    if (connector) void attach(Array.from(event.dataTransfer.files));
  }

  async function send(event?: FormEvent) {
    event?.preventDefault();
    const value = text.trim();
    if ((!value && !pending.length) || uploading || !detail || isSending(id)) return;
    // While a reply runs the backend queues the message instead of sending it.
    const queueing = running;
    setError(undefined);
    if (!queueing) {
      setRunning(true);
      atBottom.current = true;
    }
    // Clear right away so reopening the chat mid-send shows an empty composer; restored on failure.
    clearTimeout(saveTimer.current);
    unsaved.current = undefined;
    const before = savedDraft.current;
    savesInFlight.current++;
    takeDraft(id, text, pending)
      .then(() => {
        if (savedDraft.current === before) savedDraft.current = JSON.stringify({ text: "", attachments: [] });
      })
      .catch(setError)
      .finally(() => savesInFlight.current--);
    changeText("");
    // WebKit can keep the placeholder clipped to the width of the cleared text; resetting it forces a fresh layout.
    requestAnimationFrame(() => {
      const element = input.current;
      if (!element) return;
      const placeholder = element.placeholder;
      element.placeholder = "";
      void element.offsetWidth;
      element.placeholder = placeholder;
    });
    setPending([]);
    const prefix = context && contextOn && sentContext.get(id) !== context.line ? `${context.line}\n\n` : "";
    // Shown at once; a new chat's runtime can take seconds to start before the POST returns.
    const local: ChatMessage | undefined = queueing
      ? undefined
      : { id: `pending-${Date.now()}`, chat_id: id, role: "user", content: value, created_at: new Date().toISOString(), attachments: pending, answered: false };
    const showLocal = (from?: ChatMessage, to?: { message: ChatMessage; text?: string }) => {
      localSent.current = to;
      setDetail((current) => current && { ...current, messages: [...current.messages.filter((m) => m !== from), ...(to ? [to.message] : [])] });
    };
    const failed = localSent.current?.message.id.startsWith("failed-") ? localSent.current.message : undefined;
    showLocal(failed, local && { message: local, text: prefix + value });
    let sent = false;
    try {
      const result = await api.post<ChatMessage | { queued: QueuedMessage }>(`/api/chats/${id}/messages`, {
        text: prefix + value,
        ...(pending.length ? { attachments: pending.map((a) => a.name) } : {}),
      });
      sent = true;
      if (local) showLocal(local);
      if (prefix) sentContext.set(id, context!.line);
      if (startContext) {
        localStorage.removeItem(startKey);
        setStartContext(undefined);
      }
      if ("queued" in result) {
        const item = result.queued;
        setQueue((current) => (current.some((q) => q.id === item.id) ? current : [...current, item]));
        setAnnouncement(t.queuedAnnounce);
        void load();
        return;
      }
      const message = result;
      addSent(message);
      if (local) localSent.current = { message };
        if (detail.chat.title === "New chat" && detail.messages.length === 0) {
        const label = (value || pending.map((a) => a.name).join(", ")).replace(/\s+/g, " ");
        await rename(label.length > 48 ? `${label.slice(0, 48)}…` : label, true);
      }
    } catch (reason) {
      if (local && !sent) showLocal(local, { message: { ...local, id: local.id.replace("pending-", "failed-") } });
      if (!sent) await restoreDraft(id).catch(setError);
      if (!queueing) setRunning(false);
      setError(reason);
    } finally {
      finishSend(id);
    }
  }

  async function sendQueue() {
    const steering = running;
    setError(undefined);
    setRunning(true);
    atBottom.current = true;
    try {
      addSent(await api.post<ChatMessage>(`/api/chats/${id}/queue/send`, {}));
      void loadQueue();
    } catch (reason) {
      if (!steering) setRunning(false);
      setError(reason);
      void load();
    }
  }

  async function saveQueued(item: QueuedMessage, value: string, sendNow: boolean) {
    await api.patch(`/api/chats/${id}/queue/${item.id}`, { text: value });
    setQueue((current) => current.map((q) => (q.id === item.id ? { ...q, text: value.trim() } : q)));
    setEditingQueued(undefined);
    if (sendNow) await sendQueue();
  }

  async function cancelQueued(item: QueuedMessage) {
    try {
      await api.delete(`/api/chats/${id}/queue/${item.id}`);
      setQueue((current) => current.filter((q) => q.id !== item.id));
    } catch (reason) {
      setError(reason);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (mentions.onKeyDown(event)) return;
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  }

  async function stop() {
    try {
      await api.post(`/api/chats/${id}/stop`, {});
    } catch (reason) {
      setError(reason);
    }
  }

  async function rename(next: string, auto?: boolean) {
    const value = next.trim();
    if (!value || value === detail?.chat.title) return setTitle(detail?.chat.title ?? "");
    try {
      await api.put(`/api/chats/${id}`, { title: value, ...(auto ? { title_auto: true } : {}) });
      dropStaleLoads();
      setTitle(value);
      setDetail((current) => current && { ...current, chat: { ...current.chat, title: value } });
      onChanged();
    } catch (reason) {
      setError(reason);
    }
  }

  async function update(
    fields: { model: string } | { effort: Effort } | { show_thinking: boolean } | { auto_allow: boolean },
  ) {
    try {
      await api.put(`/api/chats/${id}`, fields);
      dropStaleLoads();
      setDetail((current) => current && { ...current, chat: { ...current.chat, ...fields } });
      setError(undefined);
    } catch (reason) {
      setError(reason);
    }
  }

  async function changeAutoAllow(on: boolean) {
    if (on && !(await confirmDialog(t.allowChanges, t.turnOnAutoAllow))) return;
    await update({ auto_allow: on });
    if (on) void load();
  }

  async function changeFolder(folder: string | null) {
    const chat = await api.put<Chat>(`/api/chats/${id}`, { folder });
    dropStaleLoads();
    setDetail((current) => current && { ...current, chat: { ...current.chat, ...chat } });
    setChoosingFolder(false);
    setError(undefined);
  }

  async function reveal(path: string) {
    try {
      await api.post(`/api/chats/${id}/reveal`, { path });
      setError(undefined);
    } catch (reason) {
      setError(reason);
    }
  }

  async function remove() {
    if (!(await confirmDialog(t.deleteConfirm(detail?.chat.title ?? "")))) return;
    try {
      await api.delete(`/api/chats/${id}`);
      onChanged();
      navigate("/ai/chats");
    } catch (reason) {
      setError(reason);
    }
  }

  // Only answering or dismissing closes a question card, matching the backend.
  function addSent(message: ChatMessage, closedQuestion?: string) {
    setDetail(
      (current) =>
        current && {
          ...current,
          open_question: current.open_question?.id === closedQuestion ? null : current.open_question,
          messages: [
            ...current.messages.map((m) => (m.id === closedQuestion ? { ...m, answered: true } : m)),
            ...(current.messages.some((m) => m.id === message.id) ? [] : [message]),
          ],
        },
    );
  }

  const answerQuestion = useCallback(
    async (questionID: string, answers: ChatAnswer[]) => {
      setError(undefined);
      setRunning(true);
      atBottom.current = true;
      try {
        addSent(await api.post<ChatMessage>(`/api/chats/${id}/questions/${questionID}/answer`, { answers }), questionID);
      } catch (reason) {
        setRunning(false);
        setError(reason);
        void load();
      }
    },
    [id],
  );

  async function answer(approval: ChatApproval, allow: boolean) {
    try {
      await api.post(`/api/chats/${id}/approvals/${approval.id}`, { allow });
      setDetail(
        (current) =>
          current && {
            ...current,
            pending_approvals: current.pending_approvals.filter((a) => a.id !== approval.id),
          },
      );
    } catch (reason) {
      setError(reason);
      void load();
    }
  }

  if (missing)
    return (
      <section className="chat-empty">
        <p className="muted">{t.missingChat}</p>
      </section>
    );
  if (!detail)
    return error ? (
      <section className="chat-empty">
        <ErrorText error={error} />
      </section>
    ) : (
      <Loading label={t.loadingChat} className="conversation">
        {!compact && (
          <div className="conversation-head">
            <Skeleton height={24} width={260} />
          </div>
        )}
        <div className="messages">
          <div className="message assistant skeleton-message">
            <SkeletonText lines={3} />
          </div>
          <div className="message user skeleton-message">
            <Skeleton width={220} />
          </div>
          <div className="message assistant skeleton-message">
            <SkeletonText lines={2} />
          </div>
        </div>
        <Skeleton shape="block" height={compact ? 88 : 108} className="skeleton-composer" />
      </Loading>
    );

  const connector = connectors.find((c) => c.id === detail.chat.connector_id);
  const folderLabel = detail.chat.folder ?? t.folderNone;
  // The server reports the open question too, since it can be older than the loaded pages.
  const asked = detail.open_question;
  const openQuestion = [
    ...(asked && !detail.messages.some((m) => m.id === asked.id) ? [asked] : []),
    ...detail.messages,
  ]
    .reverse()
    .find((m) => m.role === "question" && !m.answered && parseQuestions(m.content).length);
  const template = `minmax(0, ${splitSizes[0]}fr) 6px minmax(0, ${splitSizes[1]}fr)`;
  const history = (
    <>
      {detail.messages.length === 0 && !streaming && (
        <p className="muted chat-hint">
          {t.hint}
        </p>
      )}
      <Timeline chatId={id} detail={detail} onError={setError} />
      {thinking && detail.chat.show_thinking && <ThinkingBlock text={thinking} live />}
      {streaming && (
        <div className="message assistant">
          <Markdown text={streaming} onFile={reveal} />
        </div>
      )}
      {running && !streaming && (
        <p className="muted typing">
          {t.working}<span className="typing-dots" aria-hidden="true" />
        </p>
      )}
      {detail.pending_approvals.map((approval) => (
        <ApprovalCard key={approval.id} approval={approval} onAnswer={(allow) => answer(approval, allow)} />
      ))}
    </>
  );

  const chatLinks = (detail.chat.scheduled_task_id || detail.parent || detail.children.length > 0) && (
          <div className="conversation-meta">
            {detail.chat.scheduled_task_id && (
              <button
                type="button"
                className="folder-chip"
                onClick={() => navigate(`/ai/scheduled/${detail.chat.scheduled_task_id}`)}
              >
                <Icon name="clock" /> {t.scheduledTask}
              </button>
            )}
            {detail.parent && (
              <button
                type="button"
                className="folder-chip chat-link-chip"
                title={detail.parent.title}
                onClick={() => openChat(detail.parent!.id)}
              >
                <Icon name="arrowLeft" /> <span>{t.continuedFrom} {detail.parent.title}</span>
              </button>
            )}
            {detail.children.length > 0 && (
              <div className="chat-links-menu">
              <Menu
                label={t.handedOffCount(detail.children.length)}
                buttonClassName="folder-chip"
                button={
                  <>
                    <Icon name="chevronRight" /> {t.handedOffCount(detail.children.length)} <Icon name="chevronDown" />
                  </>
                }
              >
                {(close) =>
                  detail.children.map((child) => (
                    <button key={child.id} role="menuitem" className="chat-link-item" title={child.title} onClick={() => (close(false), openChat(child.id))}>
                      <Icon name="chat" /> <span>{child.title}</span>
                    </button>
                  ))
                }
              </Menu>
              </div>
            )}
            {(detail.parent || detail.children.length > 0) && (
              <button type="button" className="folder-chip" onClick={() => navigate(`/ai/chats/${detail.chat.id}/flow`)}>
                <Icon name="workflow" /> {t.viewFlow}
              </button>
            )}
            {detail.flow_status === "waiting" && (
              <span className="folder-chip" role="status">
                <Icon name="clock" /> {t.waitingHandoffs}
              </span>
            )}
          </div>
        );

  const conversation = (
    <section
      className={dragging ? "conversation dragging" : "conversation"}
      aria-labelledby={`${uid}-title`}
      onDragEnter={onDragOver}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {!compact && (
      <header className="conversation-head">
        <div className="conversation-title">
          <label className="sr-only" htmlFor={`${uid}-title`}>
            {t.chatTitle}
          </label>
          <input
            id={`${uid}-title`}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onFocus={(event) => (titleAtFocus.current = event.target.value)}
            // Unedited, it takes any title that arrived while focused instead of renaming back.
            onBlur={(event) =>
              event.target.value === titleAtFocus.current ? setTitle(detail.chat.title) : rename(event.target.value)
            }
            onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
          />
        </div>
        {detail.chat.bot_id && <BotTag id={detail.chat.bot_id} />}
        {!detail.parent && detail.children.length === 0 && <StartWorkflowMenu chatID={detail.chat.id} />}
        {pane}
        {onPin && (
          <IconButton
            className={pinned ? "ghost pinned" : "ghost"}
            data-tour="pin"
            icon="pin"
            label={pinned ? `${t.unpin} (${unpinShortcut})` : t.pin}
            aria-keyshortcuts={pinned ? unpinAriaShortcut : undefined}
            onClick={onPin}
          />
        )}
        <Menu label={t.chatActions} tip={t.chatActions} buttonClassName="icon ghost" button={<Icon name="more" />}>
          {(close) => (
            <>
              <button
                role="menuitem"
                onClick={() => {
                  close();
                  navigator.clipboard.writeText(chatLink(detail.chat)).catch(() => undefined);
                }}
              >
                <Icon name="link" /> {t.copyLink}
              </button>
              {!pane &&
                (split ? (
                  <button role="menuitem" onClick={() => (close(), setSplit(""))}>
                    <Icon name="square" /> {t.closeSplit}
                  </button>
                ) : (
                  <>
                    <button role="menuitem" onClick={() => (close(), setSplit("row"))}>
                      <Icon name="columns" /> {t.splitSide}
                    </button>
                    <button role="menuitem" onClick={() => (close(), setSplit("column"))}>
                      <Icon name="rows" /> {t.splitStacked}
                    </button>
                  </>
                ))}
              <button
                role="menuitem"
                onClick={() => {
                  close(false);
                  api
                    .post(windowed ? "/api/windows/main" : `/api/chats/${id}/window`, windowed ? { path: `/ai/chats/${id}` } : {})
                    .catch(setError);
                }}
              >
                <Icon name={windowed ? "arrowLeft" : "externalLink"} /> {windowed ? t.openMain : t.openWindow}
              </button>
              <hr className="menu-divider" />
              <button role="menuitem" className="danger-hover" onClick={() => (close(), remove())}>
                <Icon name="trash" /> {t.deleteChat}
              </button>
            </>
          )}
        </Menu>
        {!compact && chatLinks}
      </header>
      )}
      {compact && chatLinks}
      {choosingFolder && (
        <FolderDialog
          current={detail.chat.folder}
          onPick={changeFolder}
          onClose={() => setChoosingFolder(false)}
          onSettings={() =>
            windowed ? api.post("/api/windows/main", { path: "/settings" }).catch(setError) : navigate("/settings")
          }
        />
      )}

      <p className="sr-only" role="status">
        {running ? t.assistantReplying : announcement}
      </p>
      {split ? (
        <div
          className="split"
          style={split === "row" ? { gridTemplateColumns: template } : { gridTemplateRows: template }}
        >
          <div className="messages">{history}</div>
          <Splitter
            vertical={split === "row"}
            label={t.resizeSplit}
            sizes={splitSizes}
            index={0}
            min={120}
            onChange={setSplitSizes}
          />
          <div className="messages" onScroll={onMessagesScroll}>
            <div ref={top} />
            {history}
            {jump}
            <div ref={end} />
          </div>
        </div>
      ) : (
        <div className="messages" onScroll={onMessagesScroll}>
          <div ref={top} />
          {history}
          {jump}
          <div ref={end} />
        </div>
      )}

      <ErrorText error={error} />
      {dragging && (
        <p className="drop-hint" aria-hidden="true">
          <Icon name="paperclip" /> {t.dropFiles}
        </p>
      )}
      {(pending.length > 0 || uploading) && (
        <ul className="attachments" aria-label={t.filesToSend}>
          {pending.map((attachment) => (
            <li key={attachment.name} className="attachment">
              {attachment.kind === "image" ? (
                <button type="button" className="attachment-open" onClick={() => setViewing(attachment)}>
                  <AttachmentLabel attachment={attachment} />
                  <img className="attachment-thumb" src={attachmentURL(id, attachment.name)} alt="" />
                </button>
              ) : (
                <AttachmentLabel attachment={attachment} />
              )}
              <IconButton
                type="button"
                icon="x"
                className="tip-up"
                label={t.remove(attachment.name)}
                onClick={() => unattach(attachment)}
              />
            </li>
          ))}
          {uploading && (
            <li className="muted" role="status">
              {t.uploading}
            </li>
          )}
        </ul>
      )}
      {viewing && (
        <Lightbox
          src={attachmentURL(id, viewing.name)}
          name={viewing.name}
          onReveal={() => revealAttachment(viewing)}
          onClose={() => setViewing(undefined)}
        />
      )}
      {openQuestion && (
        <QuestionCard
          key={openQuestion.id}
          message={openQuestion}
          disabled={running}
          onAnswer={(answers) => answerQuestion(openQuestion.id, answers)}
          onDismiss={() =>
            api
              .post(`/api/chats/${id}/questions/${openQuestion.id}/dismiss`, {})
              .then(() => load())
              .catch(setError)
          }
        />
      )}
      {pausedOut.length > 0 && (
        <section className="queued" role="status">
          {pausedOut.map((p) => (
            <p key={p.chat_id} className="muted">
              {t.outgoingPaused(p.title, p.reason)}
              <button type="button" className="ghost" onClick={() => openChat(p.chat_id)}>
                {t.openPausedChat(p.title)}
              </button>
              <button type="button" className="ghost" onClick={() => sendPausedOut(p.chat_id)}>
                {t.sendQueued}
              </button>
            </p>
          ))}
        </section>
      )}
      {queue.length > 0 && (
        <section className="queued" aria-label={t.queuedList}>
          <p className="muted">
            {running
              ? detail?.chat.capabilities.steer
                ? t.queuedSteerNote
                : t.queuedNote
              : detail?.chat.paused_reason === "hop_cap"
                ? t.queueHeldHopCap
                : detail?.chat.paused_reason === "error"
                  ? t.queueHeldError
                  : t.queueHeld}
            {(!running || detail?.chat.capabilities.steer) && (
              <button type="button" className="ghost" onClick={sendQueue}>
                {t.sendQueued}
              </button>
            )}
          </p>
          <ol className="attachments queued-list">
            {queue.map((item) => (
              <li key={item.id} className="attachment">
                <button
                  type="button"
                  className="ghost attachment-label queued-edit"
                  aria-label={t.editQueued(item.text || item.attachments.map((a) => a.name).join(", "))}
                  onClick={() => setEditingQueued(item)}
                >
                  <Icon name="clock" />
                  {item.from_chat_id && (
                    <span className="muted">
                      {t.fromChat} {item.from_chat_title || t.deletedChat}:
                    </span>
                  )}
                  <span className="attachment-name">{item.text || item.attachments.map((a) => a.name).join(", ")}</span>
                  {item.text && item.attachments.length > 0 && (
                    <span className="muted">
                      <Icon name="paperclip" /> {item.attachments.length}
                    </span>
                  )}
                </button>
                <IconButton
                  type="button"
                  icon="x"
                  label={t.cancelQueued(item.text || item.attachments.map((a) => a.name).join(", "))}
                  tip={t.cancelQueuedTip}
                  onClick={() => cancelQueued(item)}
                />
              </li>
            ))}
          </ol>
        </section>
      )}
      {editingQueued && (
        <QueuedEditDialog
          key={editingQueued.id}
          item={editingQueued}
          canSend={!running || !!detail?.chat.capabilities.steer}
          onSave={(value, sendNow) => saveQueued(editingQueued, value, sendNow)}
          onClose={() => setEditingQueued(undefined)}
        />
      )}
      {botName && mentionsBot(text, botName) && (
        <p className="muted composer-hint" role="status">
          {t.ownBotMention(botName)}
        </p>
      )}
      <form ref={trackComposer} className="composer" onSubmit={send}>
        <div className="composer-resize" {...composer.props} />
        <input
          ref={filePicker}
          type="file"
          multiple
          hidden
          onChange={(event) => {
            void attach(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />
        <label className="sr-only" htmlFor={`${uid}-input`}>
          {t.message}
        </label>
        <span className="sr-only" id={`${uid}-send-hint`}>
          {t.sendHint}
        </span>
        <textarea
          ref={input}
          id={`${uid}-input`}
          rows={compact ? 2 : 3}
          style={{ height: composer.height }}
          placeholder={
            connector ? t.placeholder : t.connectorRemovedPlaceholder
          }
          disabled={!connector}
          readOnly={!draftLoaded}
          aria-describedby={`${uid}-send-hint`}
          value={text}
          onChange={(event) => changeText(event.target.value)}
          onSelect={() => void mentions.update()}
          onBlur={mentions.close}
          aria-autocomplete="list"
          aria-expanded={mentions.open}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onDragOver={onDragOver}
          onDrop={onDrop}
        />
        {mentions.popup}
        <div className="composer-actions">
          <div className="composer-tools">
            <IconButton
              type="button"
              className="ghost tip-up"
              data-tour="attach"
              icon="paperclip"
              label={t.attachFiles}
              disabled={!connector || uploading || pending.length >= maxAttachments}
              onClick={() => filePicker.current?.click()}
            />
            <IconButton
              type="button"
              className="ghost tip-up tip-wide"
              data-tour="files"
              data-files-toggle
              icon="folder"
              label={`${t.folder(folderLabel)} (${filesShortcut})`}
              aria-pressed={filesOpen}
              onClick={() => setFilesOpen(!filesOpen)}
            />
            <span className="tip-up" data-tip={t.chatSettings}>
              <Menu
                label={detail.chat.auto_allow ? t.autoAllowOn : t.chatSettings}
                buttonClassName="icon ghost settings-trigger"
                button={
                  <>
                    <Icon name="settings" />
                    {detail.chat.auto_allow && <span className="settings-dot" aria-hidden="true" />}
                  </>
                }
              >
                {() => (
                  <div className="chat-settings">
                    <SettingRow
                      label={t.showThinking}
                      hint={
                        connector?.kind === "claude"
                          ? t.claudeThinking
                          : connector?.kind === "codex"
                            ? t.codexThinking
                            : t.modelThinking
                      }
                      checked={detail.chat.show_thinking}
                      onChange={(show_thinking) => update({ show_thinking })}
                    />
                    <SettingRow
                      label={t.autoAllow}
                      warning
                      hint={
                        detail.chat.auto_allow
                          ? t.autoAllowHint
                          : t.askEvery
                      }
                      checked={detail.chat.auto_allow}
                      onChange={changeAutoAllow}
                    />
                  </div>
                )}
              </Menu>
            </span>
            {context && (
              <button
                type="button"
                className="context-chip tip-up"
                aria-pressed={contextOn}
                aria-label={t.share(context.label)}
                data-tip={contextOn ? t.sharing(context.label) : t.clickShare(context.label)}
                onClick={() => setContextOff(contextOn ? context.line : undefined)}
              >
                <Icon name={context.icon} />
                <span className="context-label">{context.label}</span>
                {contextOn && <Icon name="x" />}
              </button>
            )}
          </div>
          <div className="composer-send">
            <div className="composer-model">
              {!compact && <span className="muted">{connector ? connector.name : t.connectorRemoved}</span>}
              <ModelPicker
                up
                pinKind={connector?.kind}
                models={models}
                value={detail.chat.model}
                loading={modelsLoading}
                refreshing={modelsRefreshing}
                onRefresh={refreshModels}
                disabled={!connector || running}
                onChange={(model) => update({ model })}
              />
              {detail.chat.capabilities.thinking.supported && (
                <EffortPicker tip={thinkingTitle(detail.chat, running)} models={models} modelID={detail.chat.model} value={detail.chat.effort} disabled={!connector || running} onChange={(effort) => update({ effort })} />
              )}
            </div>
            {running ? (
              <>
                <button type="button" onClick={stop}>
                  <span className="spinner" aria-hidden="true" /> {t.stop}
                </button>
                <button className="primary tip-up send-tip" data-tip={t.sendHint} disabled={(!text.trim() && !pending.length) || uploading || !connector}>
                  <Icon name="clock" /> {t.queue}
                </button>
              </>
            ) : (
              <button className="primary tip-up send-tip" data-tip={t.sendHint} disabled={(!text.trim() && !pending.length) || uploading || !connector}>
                <Icon name="send" /> {t.send}
              </button>
            )}
          </div>
        </div>
      </form>
    </section>
  );
  // Always wrapped, so opening the panel doesn't remount the conversation.
  return (
    <div
      ref={measureFiles}
      className={filesOpen ? "conversation-files open" : "conversation-files"}
      style={{ "--files-width": `${filesSplitter.width}px` } as CSSProperties}
    >
      {conversation}
      {filesOpen && <div className="splitter" {...filesSplitter.props} />}
      {filesOpen && (
        <ChatFiles
          chatId={id}
          workdir={detail.chat.workdir}
          scratch={!detail.chat.folder}
          refreshKey={`${detail.messages.length}-${running}`}
          canChangeFolder={detail.messages.length === 0 && !running}
          onChangeFolder={() => setChoosingFolder(true)}
          onReveal={() => reveal(detail.chat.workdir)}
          onReference={(path) => insertLink("`" + path + "`")}
          onClose={() => setFilesOpen(false)}
        />
      )}
    </div>
  );
}

const maxAttachments = 10;
function attachmentProblem(files: File[], alreadyAttached: number) {
  const t = labels[lang()];
  if (alreadyAttached + files.length > maxAttachments) return t.attachLimit(maxAttachments);
  for (const file of files) {
    const image = imageTypes.includes(file.type);
    if (image && file.size > 10 << 20) return t.imageLarge(file.name);
    if (!image && file.size > 1 << 30) return t.textLarge(file.name);
  }
  return "";
}

const attachmentURL = (chatID: string, name: string) => `/api/chats/${chatID}/attachments/${encodeURIComponent(name)}`;

function AttachmentLabel({ attachment }: { attachment: ChatAttachment }) {
  return (
    <span className="attachment-label">
      <Icon name={attachment.kind === "image" ? "image" : "file"} />
      <span className="attachment-name">{attachment.name}</span>
      <span className="muted">{formatBytes(attachment.size)}</span>
    </span>
  );
}

function BotTag({ id }: { id: string }) {
  const [bot, setBot] = useState<Bot>();
  useEffect(() => {
    api
      .get<Bot[]>("/api/bots")
      .then((bots) => setBot(bots.find((b) => b.id === id)))
      .catch(() => setBot(undefined));
  }, [id]);
  if (!bot) return null;
  return (
    <button type="button" className="ghost bot-tag" onClick={() => navigate(`/ai/bots/${bot.id}`)}>
      <span className="bot-dot" style={{ background: bot.color || "var(--muted)" }} aria-hidden="true" />
      <span>{bot.name}</span>
    </button>
  );
}

function SettingRow({
  label,
  hint,
  checked,
  disabled,
  warning,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  warning?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="menuitemcheckbox"
      aria-checked={checked}
      disabled={disabled}
      className={warning ? "setting-row warning" : "setting-row"}
      onClick={() => onChange(!checked)}
    >
      <span className="setting-text">
        <span>{label}</span>
        <small className="muted">{hint}</small>
      </span>
      <span className="switch-track" aria-hidden="true" />
    </button>
  );
}

function thinkingTitle(chat: Chat, running: boolean) {
  const t = labels[lang()];
  const { reason } = chat.capabilities.thinking;
  if (running) return t.stopThinking;
  return [t.thinkingHint, reason].filter(Boolean).join(" ");
}

function ThinkingBlock({ text, live }: { text: string; live?: boolean }) {
  const t = useText(labels);
  return (
    <details className="thinking">
      <summary>{live ? t.thinkingLive : t.thinking}</summary>
      <p>{text}</p>
    </details>
  );
}

function timeline(detail: ChatDetail): (ChatMessage | ChatApproval)[] {
  const auto = detail.auto_approvals ?? [];
  if (!auto.length) return detail.messages;
  return [...detail.messages, ...auto].sort((a, b) => a.created_at.localeCompare(b.created_at));
}

// Memoized so typing and streamed deltas don't re-render hundreds of past messages.
const Timeline = memo(function Timeline({
  chatId,
  detail,
  onError,
}: {
  chatId: string;
  detail: ChatDetail;
  onError: (reason: unknown) => void;
}) {
  const t = useText(labels);
  async function reveal(path: string) {
    try {
      await api.post(`/api/chats/${chatId}/reveal`, { path });
      onError(undefined);
    } catch (reason) {
      onError(reason);
    }
  }
  async function revealAttachment(attachment: ChatAttachment) {
    try {
      await api.post(`/api/chats/${chatId}/attachments/${encodeURIComponent(attachment.name)}/reveal`, {});
    } catch (reason) {
      onError(reason);
    }
  }
  const [viewing, setViewing] = useState<ChatAttachment>();
  const lastReply = [...detail.messages].reverse().find((message) => message.role === "assistant" && message.content)?.id;
  return (
    <>
    {viewing && (
      <Lightbox
        src={attachmentURL(chatId, viewing.name)}
        name={viewing.name}
        onReveal={() => revealAttachment(viewing)}
        onClose={() => setViewing(undefined)}
      />
    )}
    {timeline(detail).map((message) =>
      "tool_name" in message ? (
        <ToolLine key={message.id} body={() => `${message.tool_name}\n${prettyJSON(message.input_json)}`}>
          <Icon name="check" /> <code>{t.autoAllowed} {approvalSummary(message)}</code>{" "}
          <MessageTime iso={message.created_at} />
        </ToolLine>
      ) : message.role === "tool" ? (
        <ToolLine
          key={message.id}
          body={() => prettyJSON(message.content)}
          resultURL={
            message.tool_result_size || message.tool_error
              ? `/api/chats/${message.chat_id}/messages/${message.id}/tool-result`
              : undefined
          }
        >
          <Icon name="plug" /> <code>{message.content}</code>{" "}
          {(!!message.tool_result_size || message.tool_error) && (
            <ToolResultBadge size={message.tool_result_size ?? 0} failed={!!message.tool_error} />
          )}
          <MessageTime iso={message.created_at} />
        </ToolLine>
      ) : message.role === "question" ? (
        <QuestionLine key={message.id} message={message} />
      ) : message.role === "thinking" ? (
        detail.chat.show_thinking && <ThinkingBlock key={message.id} text={message.content} />
      ) : (
        <div key={message.id} className={`message-row ${message.role}`}>
          <FromChat id={message.from_chat_id} title={message.from_chat_title} text={message.content} time={message.created_at}>
            {(message.role !== "user" || message.content) && (
              <div className={`message ${message.role}${message.id.startsWith("pending-") ? " pending" : message.id.startsWith("failed-") ? " failed" : ""}`}>
                {message.role === "assistant" || message.role === "user" ? (
                  <Markdown text={message.content} onFile={reveal} />
                ) : (
                  message.content
                )}
              </div>
            )}
            {message.id.startsWith("failed-") && (
              <span className="message-failed">{t.failed}</span>
            )}
            {message.attachments.length > 0 && (
              <ul className="attachments sent" aria-label={t.attachments}>
                {message.attachments.map((attachment) => (
                  <li key={attachment.name}>
                    <button
                      type="button"
                      className={attachment.kind === "image" ? "attachment image" : "attachment"}
                      title={attachment.kind === "image" ? undefined : t.showFolder}
                      onClick={() => (attachment.kind === "image" ? setViewing(attachment) : revealAttachment(attachment))}
                    >
                      {attachment.kind === "image" && <img src={attachmentURL(chatId, attachment.name)} alt="" loading="lazy" />}
                      <AttachmentLabel attachment={attachment} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {(message.role === "assistant" || message.role === "user") && message.content ? (
              <div className="message-meta">
                <CopyButton text={message.content} />
                {message.role === "assistant" && canSpeak && (
                  <SpeakButton text={message.content} shortcut={message.id === lastReply} />
                )}
                <MessageTime iso={message.created_at} />
              </div>
            ) : (
              <MessageTime iso={message.created_at} />
            )}
          </FromChat>
        </div>
      ),
    )}
    </>
  );
});

const openChat = (id: string) => dispatchEvent(new CustomEvent("open-chat-link", { detail: id }));

function ChatFrom({ id, title }: { id: string; title?: string }) {
  const t = useText(labels);
  return (
    <button type="button" className="ghost chat-from" onClick={() => openChat(id)}>
      <Icon name="chat" /> <span className="chat-from-title">{t.fromChat} {title || t.deletedChat}</span>
    </button>
  );
}

// Messages from other chats (handoff reports) start collapsed to one line so they don't take over the conversation.
function FromChat({ id, title, text, time, children }: { id?: string | null; title?: string; text: string; time: string; children: ReactNode }) {
  const t = useText(labels);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const toggled = useRef(false);
  const previewId = useId();
  const preview = useMemo(() => (id && text ? previewLine(text) : ""), [id, text]);
  // The toggle swaps between two buttons; keep keyboard focus on it.
  useEffect(() => {
    if (toggled.current) toggle.current?.focus();
  }, [open]);
  if (!id) return children;
  if (!text) {
    return (
      <>
        <ChatFrom id={id} title={title} />
        {children}
      </>
    );
  }
  function flip() {
    toggled.current = true;
    setOpen(!open);
  }
  return (
    <>
      <div className="chat-from-head">
        <ChatFrom id={id} title={title} />
        {open ? (
          <IconButton ref={toggle} icon="chevronUp" label={t.collapseMessage} className="ghost chat-from-toggle" aria-expanded onClick={flip} />
        ) : (
          <>
            <button
              ref={toggle}
              type="button"
              className="ghost chat-from-toggle"
              aria-expanded={false}
              aria-label={t.expandMessage}
              aria-describedby={previewId}
              data-tip={t.expandMessage}
              onClick={flip}
            >
              <span id={previewId} className="chat-from-preview">{preview}</span>
              <Icon name="chevronDown" />
            </button>
            <MessageTime iso={time} />
          </>
        )}
      </div>
      <div className={`chat-from-body${open ? " open" : ""}`} inert={!open}>
        <div>{children}</div>
      </div>
    </>
  );
}

// First readable line of the Markdown as plain text, from tokens so nothing is rendered; code is the fallback.
function previewLine(markdown: string) {
  let code = "";
  for (const token of marked.lexer(markdown)) {
    if (token.type === "code") code ||= firstLine(token.text);
    else if (firstLine(plainText(token))) return firstLine(plainText(token));
  }
  return code;
}

function firstLine(text: string) {
  return text.split("\n").map((line) => line.replace(/\s+/g, " ").trim()).find(Boolean) ?? "";
}

function plainText(token: Token): string {
  if (token.type === "br") return "\n";
  if (token.type === "html") return token.text.replace(/<[^>]*>/g, "");
  if (token.type === "list") return (token as Tokens.List).items.map(plainText).join("\n");
  if (token.type === "table") return (token as Tokens.Table).header.map((cell) => cell.text).join(" ");
  if ("tokens" in token && token.tokens) return token.tokens.map(plainText).join("");
  return "text" in token ? token.text : "";
}

// Formats the full input only when expanded; tool inputs can be 20k chars and chats have hundreds.
function ToolLine({ body, resultURL, children }: { body: () => string; resultURL?: string; children: ReactNode }) {
  const t = useText(labels);
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<string>();
  useEffect(() => {
    if (!open || !resultURL || result !== undefined) return;
    api
      .get<{ tool_result: string }>(resultURL)
      .then((data) => setResult(data.tool_result))
      .catch((reason) => setResult(t.resultLoadError(reason)));
  }, [open, resultURL, result]);
  return (
    <details className="tool-line" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>{children}</summary>
      {open && <pre>{body()}</pre>}
      {open && resultURL &&
        (result === undefined ? (
          <Loading label={t.resultLoading}>
            <SkeletonText lines={3} />
          </Loading>
        ) : (
          <pre aria-label={t.toolResult}>{prettyJSON(result)}</pre>
        ))}
    </details>
  );
}

// Results above this size are likely to crowd the model's context.
const largeToolResult = 25_000;

function ToolResultBadge({ size, failed }: { size: number; failed: boolean }) {
  const t = useText(labels);
  const label = size < 1000 ? t.chars(size) : t.charsK((size / 1000).toFixed(1));
  return (
    <span className={`tool-result-size${failed ? " failed" : size > largeToolResult ? " large" : ""}`}>
      {failed ? `${t.failed} · ${label}` : label}
    </span>
  );
}

function prettyJSON(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    // Tool lines are stored as "<tool name> <json>".
    const space = text.indexOf(" ");
    return space > 0 && text[space + 1] === "{" ? `${text.slice(0, space)}\n${prettyJSON(text.slice(space + 1))}` : text;
  }
}

function approvalSummary(approval: ChatApproval) {
  let input = approval.input_json;
  try {
    input = JSON.stringify(JSON.parse(approval.input_json));
  } catch {}
  return `${approval.tool_name} ${input.length > 80 ? `${input.slice(0, 80)}…` : input}`;
}

function ApprovalCard({ approval, onAnswer }: { approval: ChatApproval; onAnswer: (allow: boolean) => void }) {
  const t = useText(labels);
  let input = approval.input_json;
  try {
    input = JSON.stringify(JSON.parse(approval.input_json), null, 2);
  } catch {}
  return (
    <section className="panel approval" aria-label={t.approvalRequest(approval.tool_name)}>
      <p>
        <strong>{t.allow(approval.tool_name)}</strong>
      </p>
      <pre className="mcp-config">
        <code>{input}</code>
      </pre>
      <div className="connector-buttons">
        <button className="primary" onClick={() => onAnswer(true)}>
          {t.allowOnce}
        </button>
        <button onClick={() => onAnswer(false)}>{t.deny}</button>
      </div>
    </section>
  );
}

function QuestionLine({ message }: { message: ChatMessage }) {
  const t = useText(labels);
  const questions = parseQuestions(message.content);
  if (!questions.length)
    return (
      <ToolLine body={() => prettyJSON(message.content)}>
        <Icon name="plug" /> <code>ask_user</code> <MessageTime iso={message.created_at} />
      </ToolLine>
    );
  return (
    <p className="question-done muted">
      <Icon name="list" /> {questions.length === 1 ? t.askedOne : t.askedMany(questions.length)}{" "}
      {questions.map((q) => q.header).join(", ")}
    </p>
  );
}

// Docked above the composer while open; sending a normal message dismisses it (the backend closes open questions).
function QuestionCard({
  message,
  disabled,
  onAnswer,
  onDismiss,
}: {
  message: ChatMessage;
  disabled: boolean;
  onAnswer: (answers: ChatAnswer[]) => void;
  onDismiss: () => void;
}) {
  const t = useText(labels);
  const questions = parseQuestions(message.content);
  const [answers, setAnswers] = useState<ChatAnswer[]>(() =>
    questions.map((q) => ({ header: q.header, selected: [], other: "" })),
  );
  const [step, setStep] = useState(0);
  const minKey = `question-min:${message.id}`;
  const [minimized, setMinimized] = useState(() => localStorage.getItem(minKey) === "1");
  const name = useId();
  const filled = (a: ChatAnswer | undefined) => Boolean(a?.selected.length || a?.other?.trim());
  const answered = (index: number) => filled(answers[index]);
  const ready = answers.every(filled);
  const q = questions[step];
  const last = step === questions.length - 1;

  function submit(list: ChatAnswer[]) {
    const missing = list.findIndex((a) => !filled(a));
    if (missing >= 0) return setStep(missing);
    if (disabled) return;
    localStorage.removeItem(minKey);
    onAnswer(list.map((a) => ({ header: a.header, selected: a.selected, ...(a.other?.trim() ? { other: a.other.trim() } : {}) })));
  }

  function select(label: string) {
    const choose = (a: ChatAnswer) =>
      !q.multiple ? [label] : a.selected.includes(label) ? a.selected.filter((l) => l !== label) : [...a.selected, label];
    setAnswers((current) => current.map((a, i) => (i === step ? { ...a, selected: choose(a) } : a)));
  }

  // Pointer picks on single-choice questions move on; keyboard users confirm with Enter so arrow keys don't skip ahead.
  function advance(label: string) {
    const next = answers.map((a, i) => (i === step ? { ...a, selected: [label] } : a));
    setAnswers(next);
    if (last) submit(next);
    else setStep(step + 1);
  }

  function minimize(value: boolean) {
    setMinimized(value);
    if (value) localStorage.setItem(minKey, "1");
    else localStorage.removeItem(minKey);
  }

  const selected = answers[step].selected.length;
  // Minimized cards stay mounted, so picked answers survive.
  if (minimized)
    return (
      <div className="panel question-card question-min" role="status">
        <Icon name="list" />
        <span>{t.questionsWaiting(questions.length)}</span>
        <button type="button" className="ghost" onClick={() => minimize(false)}>
          <Icon name="chevronUp" /> {t.expandQuestions}
        </button>
      </div>
    );
  return (
    <form
      className="panel approval question-card"
      aria-label={t.questionsFromAssistant}
      onSubmit={(event) => {
        event.preventDefault();
        if (!last) return answered(step) && setStep(step + 1);
        submit(answers);
      }}
    >
      <div className="question-head">
        {questions.length > 1 ? (
          <div className="question-steps" role="tablist" aria-label={t.questionTabs}>
            {questions.map((item, index) => (
              <button
                key={index}
                type="button"
                role="tab"
                aria-selected={index === step}
                className={index === step ? "active" : undefined}
                onClick={() => setStep(index)}
              >
                {answered(index) && <Icon name="check" />} {item.header}
              </button>
            ))}
            <span className="muted">
              {step + 1} / {questions.length}
            </span>
          </div>
        ) : (
          <span className="muted">{t.questionsWaiting(1)}</span>
        )}
        <IconButton type="button" className="ghost" icon="chevronDown" label={t.minimizeQuestions} onClick={() => minimize(true)} />
        <IconButton type="button" className="ghost" icon="x" label={t.dismissQuestions} onClick={() => (localStorage.removeItem(minKey), onDismiss())} />
      </div>
      <fieldset key={step} disabled={disabled}>
        <legend>
          {q.question}
          {q.multiple && <span className="question-badge">{t.chooseMany}</span>}
        </legend>
        {q.multiple && (
          <span className="muted question-hint" aria-live="polite">
            {t.selectedCount(selected)}
          </span>
        )}
        {q.options.map((option) => {
          const checked = answers[step].selected.includes(option.label);
          return (
            <label
              key={option.label}
              className={`question-option${checked ? " selected" : ""}`}
              onPointerUp={() => !q.multiple && !disabled && advance(option.label)}
            >
              <input
                type={q.multiple ? "checkbox" : "radio"}
                name={`${name}-${step}`}
                checked={checked}
                onChange={() => select(option.label)}
              />
              <span>
                <span className="question-label">{option.label}</span>
                {option.description && <span className="question-description">{option.description}</span>}
              </span>
            </label>
          );
        })}
        <input
          className="question-other"
          aria-label={t.otherAnswer(q.header)}
          placeholder={t.otherOptional}
          value={answers[step].other}
          onChange={(event) =>
            setAnswers((current) => current.map((a, i) => (i === step ? { ...a, other: event.target.value } : a)))
          }
        />
      </fieldset>
      <div className="connector-buttons">
        {step > 0 && (
          <button type="button" onClick={() => setStep(step - 1)}>
            {t.back}
          </button>
        )}
        <button className="primary" type="submit" disabled={last ? !ready || disabled : !answered(step)}>
          {last ? t.sendAnswers : t.next}
        </button>
      </div>
    </form>
  );
}

function parseQuestions(content: string): ChatQuestion[] {
  try {
    const questions = (JSON.parse(content) as { questions?: ChatQuestion[] }).questions;
    return Array.isArray(questions) ? questions : [];
  } catch {
    return [];
  }
}

type BrowsedFolder = { name: string; path: string };

function FolderDialog({
  current,
  onPick,
  onClose,
  onSettings,
}: {
  current: string | null;
  onPick: (folder: string | null) => Promise<void>;
  onClose: () => void;
  onSettings: () => void;
}) {
  const t = useText(labels);
  const [roots, setRoots] = useState<AllowedFolder[]>();
  const [trail, setTrail] = useState<BrowsedFolder[]>([]);
  const [folders, setFolders] = useState<BrowsedFolder[]>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>();
  const dialog = useRef<HTMLDialogElement>(null);
  const at = trail.at(-1);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    api.get<AllowedFolder[]>("/api/settings/folders").then(setRoots).catch(setError);
  }, []);

  useEffect(() => {
    if (!at) return;
    let current = true;
    setFolders(undefined);
    api
      .get<{ folders: BrowsedFolder[] }>(`/api/settings/folders/browse?path=${encodeURIComponent(at.path)}`)
      .then((result) => current && setFolders(result.folders))
      .catch((reason) => current && setError(reason));
    return () => {
      current = false;
    };
  }, [at?.path]);

  async function pick(folder: string | null) {
    setSaving(true);
    try {
      await onPick(folder);
    } catch (reason) {
      setError(reason);
      setSaving(false);
    }
  }

  return (
    <dialog ref={dialog} className="create-dialog" aria-labelledby="folder-dialog-title" onClose={onClose}>
      <section className="panel create create-modal">
        <div className="page-heading">
          <h2 id="folder-dialog-title">{t.chooseFolder}</h2>
          <IconButton type="button" className="ghost" icon="x" label={t.close} onClick={() => dialog.current?.close()} />
        </div>
        <nav className="folder-trail" aria-label={t.folderPath}>
          <button type="button" className="ghost" aria-current={at ? undefined : "location"} onClick={() => setTrail([])}>
            {t.folders}
          </button>
          {trail.map((folder, index) => (
            <span key={folder.path}>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                className="ghost"
                title={folder.path}
                aria-current={index === trail.length - 1 ? "location" : undefined}
                onClick={() => setTrail(trail.slice(0, index + 1))}
              >
                {folder.name}
              </button>
            </span>
          ))}
        </nav>
        <ul className="folder-browser" aria-busy={at ? !folders : !roots}>
          {!at && (
            <li>
              <button type="button" className="ghost" disabled={saving} onClick={() => pick(null)}>
                <Icon name="folder" /> {t.scratchFolder}
                {current === null && <span className="muted">{t.current}</span>}
              </button>
            </li>
          )}
          {(at ? folders : roots?.map((root) => ({ name: root.path, path: root.path })))?.map((folder) => (
            <li key={folder.path}>
              <button type="button" className="ghost" onClick={() => (setError(undefined), setTrail([...trail, folder]))}>
                <Icon name="folder" /> {folder.name}
                {current === folder.path && <span className="muted">{t.current}</span>}
              </button>
            </li>
          ))}
          {at && folders?.length === 0 && <li className="muted">{t.noFolders}</li>}
        </ul>
        <small className="muted">
          {t.wantFolders}{" "}
          <a
            href="/settings"
            onClick={(event) => {
              event.preventDefault();
              dialog.current?.close();
              onSettings();
            }}
          >
            {t.addSettings}
          </a>
        </small>
        <ErrorText error={error} />
        <div className="modal-actions">
          <button type="button" onClick={() => dialog.current?.close()}>
            {t.cancel}
          </button>
          <button
            type="button"
            className="primary"
            disabled={!at || saving || at.path === current}
            onClick={() => at && pick(at.path)}
          >
            {t.useFolder}
          </button>
        </div>
      </section>
    </dialog>
  );
}

const connectorModel = (connectors: Connector[], id: string) =>
  connectors.find((c) => c.id === id && c.kind === "local")?.model ?? "";

const createChat = (body: { connector_id: string; model: string; folder: string | null; title?: string; bot_id?: string; effort?: string }) =>
  api.post<Chat>("/api/chats", body);

export async function createChatWithDefaults(connector: Connector, title?: string) {
  const defaults = await api.get<ChatDefaults>("/api/settings/defaults");
  return createChat({ connector_id: connector.id, model: startModel([connector], defaults, connector.id), folder: defaults.folder || null, title });
}

// The default model only applies to the default connector; other connectors start on their own model.
export const startModel = (connectors: Connector[], defaults: ChatDefaults | undefined, id: string) =>
  (id === defaults?.connector_id && defaults.model) || connectorModel(connectors, id);

export function NewChatDialog({
  connectors,
  title,
  inline,
  onClose,
  onCreated,
}: {
  connectors: Connector[];
  title?: string;
  // Render just the form, inside another dialog (Ask AI tab), instead of a modal of its own.
  inline?: boolean;
  onClose: () => void;
  onCreated: (chat: Chat) => void;
}) {
  const t = useText(labels);
  const [defaults, setDefaults] = useState<ChatDefaults>();
  const defaultModel = (id: string) => startModel(connectors, defaults, id);
  const [connectorID, setConnectorID] = useState(connectors[0]?.id ?? "");
  const [model, setModel] = useState(() => defaultModel(connectors[0]?.id ?? ""));
  const { models, loading: modelsLoading, refreshing: modelsRefreshing, refresh: refreshModels } = useModels(connectorID);

  useEffect(() => {
    if (!modelsLoading && model && model === defaults?.model && !models.some((m) => m.id === model)) {
      setModel(connectorModel(connectors, connectorID));
    }
  }, [models, modelsLoading]);
  const [folder, setFolder] = useState("");
  const [folders, setFolders] = useState<AllowedFolder[]>([]);
  const [bots, setBots] = useState<Bot[]>([]);
  // "none" means no bot, matching Settings → Default bot.
  const [botID, setBotID] = useState("none");
  const [effort, setEffort] = useState("");
  const [error, setError] = useState<unknown>();
  const dialog = useRef<HTMLDialogElement>(null);
  // Defaults arriving after the user picked something must not overwrite the pick.
  const picked = useRef(false);

  // A bot with its own connector starts the chat there; the user can still change it.
  function pickBot(id: string, botList = bots) {
    setBotID(id);
    const bot = botList.find((b) => b.id === id);
    if (bot?.connector_id && connectors.some((c) => c.id === bot.connector_id)) {
      setConnectorID(bot.connector_id);
      setModel(bot.model || connectorModel(connectors, bot.connector_id));
      setEffort(bot.effort);
    }
  }

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    api.get<AllowedFolder[]>("/api/settings/folders").then(setFolders).catch(setError);
    Promise.all([api.get<ChatDefaults>("/api/settings/defaults"), api.get<Bot[]>("/api/bots")])
      .then(([defaults, botList]) => {
        setDefaults(defaults);
        setBots(botList);
        if (picked.current) return;
        if (defaults.connector_id && connectors.some((c) => c.id === defaults.connector_id)) {
          setConnectorID(defaults.connector_id);
          setModel(startModel(connectors, defaults, defaults.connector_id));
        }
        if (defaults.folder) setFolder(defaults.folder);
        setEffort(defaults.effort);
        if (botList.some((b) => b.id === defaults.default_bot_id)) pickBot(defaults.default_bot_id, botList);
      })
      .catch(setError);
  }, []);

  const [starting, setStarting] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (starting) return;
    setStarting(true);
    try {
      onCreated(await createChat({ connector_id: connectorID, model, folder: folder || null, title, bot_id: botID, effort }));
    } catch (reason) {
      setError(reason);
    } finally {
      setStarting(false);
    }
  }

  const cancel = () => (inline ? onClose() : dialog.current?.close());
  const form = (
    <>
        <form onSubmit={submit}>
          <label>
            {t.bot}
            <Picker label={t.bot} options={[{ id: "none", name: t.noBot }, ...bots]} value={botID} onChange={(id) => ((picked.current = true), pickBot(id))} />
          </label>
          <label>
            {t.connector}
            <Picker
              label={t.connector}
              empty={connectors.length === 0 ? t.noConnector : undefined}
              options={connectors.map((c) => ({ id: c.id, name: `${c.name} · ${c.kind}` }))}
              value={connectorID}
              onChange={(id) => {
                picked.current = true;
                setConnectorID(id);
                setModel(defaultModel(id));
              }}
            />
          </label>
          <div className="field">
            <span className="label-row">
              {t.model}
            </span>
            <ModelPicker
              models={models}
              value={model}
              loading={modelsLoading}
              refreshing={modelsRefreshing}
              onRefresh={refreshModels}
              pinKind={connectors.find((c) => c.id === connectorID)?.kind}
              onChange={(id) => ((picked.current = true), setModel(id))}
            />
          </div>
          <EffortPicker label={t.effort} models={models} modelID={model} value={effort} onChange={(level) => ((picked.current = true), setEffort(level))} />
          <label className="wide">
            {t.folderLabel}
            <Picker
              label={t.folderLabel}
              empty={t.scratchFolder}
              options={folders.map((f) => ({ id: f.path, name: f.path }))}
              value={folder}
              onChange={(path) => ((picked.current = true), setFolder(path))}
            />
            {folders.length === 0 && <small>{t.addFolders}</small>}
          </label>
          <div className="modal-actions">
            <button type="button" onClick={cancel}>
              {t.cancel}
            </button>
            <button className="primary" disabled={!connectorID || starting}>
              {t.startChatButton}
            </button>
          </div>
        </form>
        <ErrorText error={error} />
    </>
  );
  if (inline) return <div className="create">{form}</div>;
  return (
    <dialog ref={dialog} className="create-dialog" aria-labelledby="new-chat-title" onClose={onClose}>
      <section className="panel create create-modal">
        <div className="page-heading">
          <h2 id="new-chat-title">{t.newChat}</h2>
          <IconButton type="button" className="ghost" icon="x" label={t.close} onClick={cancel} />
        </div>
        {form}
      </section>
    </dialog>
  );
}

// Starts a saved workflow in this chat: the chat becomes the first step and waits for you to say "go".
function StartWorkflowMenu({ chatID }: { chatID: string }) {
  const t = useText(labels);
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    api.get<Workflow[]>("/api/workflows").then(setWorkflows).catch(setError);
  }, []);

  if (workflows.length === 0) return error ? <ErrorText error={error} /> : null;
  return (
    <>
      <Menu label={t.startWorkflow} buttonClassName="icon ghost" button={<Icon name="workflow" />}>
        {(close) =>
          workflows.map((workflow) => (
            <button
              key={workflow.id}
              role="menuitem"
              title={workflow.description}
              onClick={() => {
                close();
                api.post(`/api/workflows/${workflow.id}/run`, { chat_id: chatID, announce: true }).then(() => setError(undefined), setError);
              }}
            >
              <Icon name="play" /> {t.startWorkflowIn(workflow.name)}
            </button>
          ))
        }
      </Menu>
      <ErrorText error={error} />
    </>
  );
}

function QueuedEditDialog({
  item,
  canSend,
  onSave,
  onClose,
}: {
  item: QueuedMessage;
  canSend: boolean;
  onSave: (text: string, sendNow: boolean) => Promise<void>;
  onClose: () => void;
}) {
  const t = useText(labels);
  const [value, setValue] = useState(item.text);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>();
  const dialog = useRef<HTMLDialogElement>(null);
  const empty = !value.trim() && item.attachments.length === 0;

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  async function save(sendNow: boolean) {
    if (empty) return setError(new Error(t.queuedEmpty));
    setSaving(true);
    try {
      await onSave(value, sendNow);
    } catch (reason) {
      setError(reason instanceof Error && reason.message === "queued message not found" ? new Error(t.queuedGone) : reason);
      setSaving(false);
    }
  }

  return (
    <dialog ref={dialog} className="create-dialog" aria-labelledby="queued-edit-title" onClose={onClose}>
      <form
        className="panel create create-modal"
        onSubmit={(event) => {
          event.preventDefault();
          void save(false);
        }}
      >
        <div className="page-heading">
          <h2 id="queued-edit-title">{t.editQueuedTitle}</h2>
          <IconButton type="button" className="ghost" icon="x" label={t.close} onClick={() => dialog.current?.close()} />
        </div>
        {item.from_chat_id && (
          <p className="muted">
            {t.fromChat} {item.from_chat_title || t.deletedChat}
          </p>
        )}
        <textarea
          aria-label={t.message}
          rows={8}
          value={value}
          autoFocus
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              void save(false);
            }
          }}
        />
        {item.attachments.length > 0 && (
          <p className="muted">
            <Icon name="paperclip" /> {item.attachments.map((a) => a.name).join(", ")}
          </p>
        )}
        <ErrorText error={error} />
        <div className="modal-actions">
          <button type="button" onClick={() => dialog.current?.close()}>
            {t.cancel}
          </button>
          {canSend && (
            <button type="button" disabled={saving || empty} onClick={() => save(true)}>
              {t.saveSendQueued}
            </button>
          )}
          <button type="submit" className="primary" disabled={saving || empty}>
            {t.saveQueued}
          </button>
        </div>
      </form>
    </dialog>
  );
}
