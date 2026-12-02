import { lazy, Suspense, useEffect, useRef, useState } from "react";
import AIBadge from "./AIBadge";
import {
  api,
  type BoardData,
  type Chat,
  type Comment,
  type Connector,
  type History,
  type LinkType,
  type SearchTicket,
  type Ticket,
  type TicketLink,
  type Transition,
  type User,
} from "./api";
import { type Config, ErrorText, navigate } from "./App";
import { linkText } from "./ChatDock";
import { createChatWithDefaults, NewChatDialog, startContextKey, type PageContext } from "./Chats";
import DueBadge, { DueDateInput } from "./DueBadge";
import { Icon, IconButton } from "./icons";
import Markdown from "./Markdown";
import MarkdownEditor from "./MarkdownEditor";
import Picker from "./Picker";
import { pin } from "./pins";
import { Loading, Skeleton, SkeletonFields } from "./Skeleton";
import { confirmDialog } from "./confirm";
import { formatBytes } from "./Settings";
import { commentDraftKey, ticketAttachmentURL, type TicketAttachment } from "./attachments";
import { lang, locale, useText } from "./i18n";

const text = { en: { loading: "Loading ticket...", comments: "Comments", history: "History", transitions: "Transitions", back: "Back to board", print: "Print", exportJson: "Export JSON", exportMarkdown: "Export Markdown", newChat: "New chat", title: "Title", description: "Description", status: "Status", type: "Type", noType: "No type", dueDate: "Due date", assignee: "Assignee", unassigned: "Unassigned", created: "Created", updated: "Updated", new: "New", comment: "Comment", addComment: "Add comment", links: "Links", addLink: "Add link", removeLink: (code: string) => `Remove link to ${code}`, linkType: "Link type", ticketCode: "Ticket code", ticketCodeExample: "Ticket code, e.g. PROJ-5", link: "Link", cancel: "Cancel", blocks: "blocks", blockedBy: "is blocked by", relates: "relates to", duplicates: "duplicates", duplicatedBy: "is duplicated by", order: "Order", newest: "Newest first", oldest: "Oldest first", attachments: "Attachments", showFile: (name: string) => `Show ${name} in folder`, showInFolder: "Show in folder", previewFile: (name: string) => `Preview ${name}`, close: "Close", noPreview: "No preview for this file type.", deleteFile: (name: string) => `Delete ${name}`, confirmDeleteFile: (name: string) => `Delete ${name}? Links to it in the description or comments will break.` }, es: { loading: "Cargando ticket...", comments: "Comentarios", history: "Historial", transitions: "Transiciones", back: "Volver al tablero", print: "Imprimir", exportJson: "Exportar JSON", exportMarkdown: "Exportar Markdown", newChat: "Nuevo chat", title: "Título", description: "Descripción", status: "Estado", type: "Tipo", noType: "Sin tipo", dueDate: "Fecha de vencimiento", assignee: "Asignado a", unassigned: "Sin asignar", created: "Creado", updated: "Actualizado", new: "Nuevo", comment: "Comentario", addComment: "Agregar comentario", links: "Enlaces", addLink: "Agregar enlace", removeLink: (code: string) => `Quitar enlace a ${code}`, linkType: "Tipo de enlace", ticketCode: "Código del ticket", ticketCodeExample: "Código del ticket, p. ej. PROJ-5", link: "Enlazar", cancel: "Cancelar", blocks: "bloquea", blockedBy: "está bloqueado por", relates: "se relaciona con", duplicates: "duplica", duplicatedBy: "está duplicado por", order: "Orden", newest: "Más recientes primero", oldest: "Más antiguos primero", attachments: "Adjuntos", showFile: (name: string) => `Mostrar ${name} en la carpeta`, showInFolder: "Mostrar en la carpeta", previewFile: (name: string) => `Vista previa de ${name}`, close: "Cerrar", noPreview: "No hay vista previa para este tipo de archivo.", deleteFile: (name: string) => `Eliminar ${name}`, confirmDeleteFile: (name: string) => `¿Eliminar ${name}? Los enlaces a este archivo en la descripción o los comentarios dejarán de funcionar.` } };

const Preview = lazy(() => import("./FileViewer").then((module) => ({ default: module.Preview })));

const orderKey = "ticket-activity-order";
type Order = "newest" | "oldest";
const ordered = <T,>(items: T[], order: Order) => (order === "newest" ? [...items].reverse() : items);

const sendShortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘↵" : "Ctrl+↵";

function date(value: string | null) { return value ? new Date(value).toLocaleString(locale()) : locale().startsWith("es") ? "Nunca" : "Never"; }

export default function TicketDetail({
  id,
  config,
  refresh,
}: {
  id: string;
  config: Config;
  refresh: number;
}) {
  const t = useText(text);
  const [ticket, setTicket] = useState<Ticket>();
  const [board, setBoard] = useState<BoardData>();
  const [history, setHistory] = useState<History[]>([]);
  const [transitions, setTransitions] = useState<Transition[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [links, setLinks] = useState<TicketLink[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState<unknown>();
  const [form, setForm] = useState({
    title: "",
    description: "",
    type: "",
    dueDate: "",
    status: "",
    assignee: "",
  });
  const [tab, setTab] = useState<"comments" | "history" | "transitions">(
    "comments",
  );
  const [order, setOrderState] = useState<Order>(() => (localStorage.getItem(orderKey) === "oldest" ? "oldest" : "newest"));
  function setOrder(value: Order) {
    setOrderState(value);
    localStorage.setItem(orderKey, value);
  }
  const [chatConnectors, setChatConnectors] = useState<Connector[]>();
  const startingChat = useRef(false);
  const previous = useRef({ id, showHidden: config.show_hidden, refresh });
  // An upload can save and reload after the user opened another ticket; drop those stale loads.
  const shownId = useRef(id);
  shownId.current = id;
  // Overlapping loads (live refresh, save reload) can resolve out of order; only the newest applies.
  const loadSeq = useRef(0);
  // Ticket the form text came from; a live refresh can supersede a ticket's first load.
  const formId = useRef<string>(undefined);
  async function load(preserveForm = false) {
    if (shownId.current !== id) return;
    const seq = ++loadSeq.current;
    const stale = () => shownId.current !== id || seq !== loadSeq.current;
    try {
      const current = await api.get<Ticket>(`/api/tickets/${id}`);
      if (stale()) return;
      const [boardData, ticketHistory, ticketTransitions, ticketComments, ticketLinks] = await Promise.all([
        api.get<BoardData>(`/api/boards/${current.board_id}/data`),
        api.get<History[]>(`/api/tickets/${current.id}/history`),
        api.get<Transition[]>(`/api/tickets/${current.id}/transitions`),
        api.get<Comment[]>(`/api/tickets/${current.id}/comments`),
        api.get<TicketLink[]>(`/api/tickets/${current.id}/links`),
      ]);
      if (stale()) return;
      // Set together with its board, comments and links so a new ticket never shows the previous one's.
      setTicket(current);
      // Title and description save on blur, so keep in-progress text on live refresh.
      const keep = preserveForm && formId.current === current.id;
      formId.current = current.id;
      setForm((prev) => ({
        title: keep ? prev.title : current.title,
        description: keep ? prev.description : current.description,
        type: current.ticket_type_id || "",
        dueDate: current.due_date?.slice(0, 10) || "",
        status: current.status_id,
        assignee: current.assignee_id || "",
      }));
      setBoard(boardData);
      setHistory(ticketHistory);
      setTransitions(ticketTransitions);
      setComments(ticketComments);
      setLinks(ticketLinks);
      if (config.show_hidden) {
        const users = await api.get<User[]>("/api/users");
        if (!stale()) setUsers(users);
      }
    } catch (reason) {
      if (!stale()) setError(reason);
    }
  }
  useEffect(() => {
    // Show loading instead of the previous ticket so edits can't target it.
    if (previous.current.id !== id) setTicket(undefined);
    const preserveForm =
      previous.current.id === id &&
      previous.current.showHidden === config.show_hidden &&
      previous.current.refresh !== refresh;
    previous.current = { id, showHidden: config.show_hidden, refresh };
    load(preserveForm);
  }, [id, config.show_hidden, refresh]);
  // Saves run one at a time so a slow earlier save (e.g. a description with upload placeholders)
  // can't land after a newer one. The reload keeps the form text, which is already the newest.
  const saving = useRef(Promise.resolve());
  function save(patch: unknown) {
    if (!ticket) return;
    const ticketId = ticket.id;
    saving.current = saving.current.then(async () => {
      try {
        await api.put(`/api/tickets/${ticketId}`, patch);
        await load(true);
      } catch (reason) {
        setError(reason);
      }
    });
  }
  // One connector: create right away; several: let the user pick in the New chat dialog.
  async function newChat() {
    if (!ticket || startingChat.current) return;
    startingChat.current = true;
    try {
      const connectors = await api.get<Connector[]>("/api/connectors");
      if (connectors.length === 1) {
        await openTicketChat(await createChatWithDefaults(connectors[0], chatTitle(ticket)));
      } else {
        setChatConnectors(connectors);
        startingChat.current = false;
      }
    } catch (reason) {
      setError(reason);
      startingChat.current = false;
    }
  }
  async function openTicketChat(chat: Chat) {
    try {
      if (!ticket) return;
      const context: PageContext = {
        icon: "ticket",
        label: ticket.code,
        line: `Working on ticket [${linkText(chatTitle(ticket))}](/tickets/${ticket.id})`,
      };
      localStorage.setItem(startContextKey(chat.id), JSON.stringify(context));
      const current = await api.get<Ticket>(`/api/tickets/${ticket.id}`);
      const description = addChatLink(current.description, chat.title, chat.id);
      if (description !== current.description) await api.put(`/api/tickets/${ticket.id}`, { description });
      // Open it pinned in the side panel; with every pin slot taken, open the chat view instead.
      if (!pin(chat.id)) return navigate(`/ai/chats/${chat.id}`);
      dispatchEvent(new CustomEvent("open-chat-link", { detail: chat.id }));
      await load();
    } catch (reason) {
      setError(reason);
    } finally {
      startingChat.current = false;
    }
  }
  if (!ticket)
    return error ? (
      <ErrorText error={error} />
    ) : (
      <Loading label={t.loading} className="ticket-page">
        <Skeleton width={120} />
        <section className="panel ticket-shell">
          <Skeleton width={80} />
          <div className="ticket-layout">
            <div className="ticket-main">
              <Skeleton height={34} width="60%" />
              <div className="skeleton-field">
                <Skeleton width={90} />
                <Skeleton shape="block" height={220} />
              </div>
            </div>
            <div className="ticket-side">
              <SkeletonFields count={3} />
            </div>
          </div>
        </section>
      </Loading>
    );
  const tabs = [
    ["comments", t.comments],
    ["history", t.history],
    ["transitions", t.transitions],
  ] as const;
  return (
    <div className="ticket-page">
      <button
        className="back"
        onClick={() => navigate(`/boards/${ticket.board_id}`)}
      >
        <Icon name="arrowLeft" /> {t.back}
      </button>
      <ErrorText error={error} />
      <section className="panel ticket-shell">
        <div className="ticket-top">
          <span className="ticket-code">{ticket.code}</span>
          <div className="ticket-links">
            <a
              href={`/print/tickets/${ticket.id}`}
              onClick={(event) => {
                event.preventDefault();
                navigate(`/print/tickets/${ticket.id}`);
              }}
            >
              <Icon name="printer" /> {t.print}
            </a>
            <a href={`/api/tickets/${ticket.id}/export?format=json`} download="">
              <Icon name="download" /> {t.exportJson}
            </a>
            <a href={`/api/tickets/${ticket.id}/export?format=md`} download="">
              <Icon name="download" /> {t.exportMarkdown}
            </a>
            <button type="button" data-tour="ticket-chat" onClick={newChat}>
              <Icon name="chat" /> {t.newChat}
            </button>
          </div>
        </div>
        <div className="ticket-layout">
          <div className="ticket-main">
            <input
              className="title-input"
              aria-label={t.title}
              value={form.title}
              onChange={(event) =>
                setForm({ ...form, title: event.target.value })
              }
              onBlur={() => save({ title: form.title })}
            />
            <div className="field" data-tour="ticket-description">
              {t.description}
              <MarkdownEditor
                key={ticket.id}
                label={t.description}
                value={form.description}
                ticketId={ticket.id}
                field="description"
                onChange={(description) => setForm((prev) => ({ ...prev, description }))}
                onBlur={(description) => save({ description })}
              />
            </div>
            <Links ticket={ticket} links={links} onReload={load} onError={setError} />
            <Attachments ticket={ticket} onReload={load} onError={setError} />
          </div>
          <aside className="ticket-side">
            <div className="field">
              {t.status}
              <Picker
                label={t.status}
                options={board?.statuses ?? []}
                value={form.status}
                onChange={(status) => {
                  setForm({ ...form, status });
                  save({ status_id: status });
                }}
              />
            </div>
            <div className="ticket-details">
              <div className="field">
                {t.type}
                <Picker
                  label={t.type}
                  empty={t.noType}
                  options={board?.ticket_types ?? []}
                  value={form.type}
                  onChange={(type) => {
                    setForm({ ...form, type });
                    save({ ticket_type_id: type || null });
                  }}
                />
              </div>
              <label data-tour="due">
                {t.dueDate}
                <DueDateInput
                  value={form.dueDate}
                  onChange={(dueDate) => {
                    setForm({ ...form, dueDate });
                    save({ due_date: dueDate || null });
                  }}
                />
                {form.dueDate &&
                  board?.statuses.find((status) => status.id === form.status)?.type !== "temporary" && (
                    <DueBadge date={form.dueDate} />
                  )}
              </label>
              {config.show_hidden && (
                <label>
                  {t.assignee}
                  <Picker
                    label={t.assignee}
                    empty={t.unassigned}
                    options={users.map((user) => ({
                      id: user.id,
                      name: `${user.name} ${user.last_name}${user.is_ai ? " (AI)" : ""}`,
                    }))}
                    value={form.assignee}
                    onChange={(assignee) => {
                      setForm({ ...form, assignee });
                      save({ assignee_id: assignee || null });
                    }}
                  />
                </label>
              )}
              <dl>
                <dt>{t.created}</dt>
                <dd>{date(ticket.created_at)}</dd>
                <dt>{t.updated}</dt>
                <dd>{date(ticket.updated_at)}</dd>
              </dl>
            </div>
          </aside>
        </div>
        <div className="tab-bar" data-tour="activity-order">
          <div className="tabs" role="tablist">
            {tabs.map(([key, label]) => (
              <button
                key={key}
                role="tab"
                id={`tab-${key}`}
                aria-selected={tab === key}
                aria-controls="ticket-tabpanel"
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <Picker
            label={t.order}
            options={[
              { id: "newest", name: t.newest },
              { id: "oldest", name: t.oldest },
            ]}
            value={order}
            onChange={(value) => setOrder(value as Order)}
          />
        </div>
        <div
          className="tabpanel"
          role="tabpanel"
          id="ticket-tabpanel"
          aria-labelledby={`tab-${tab}`}
        >
          {tab === "comments" && (
            <Comments key={ticket.id} ticketId={ticket.id} comments={ordered(comments, order)} onReload={load} />
          )}
          {tab === "history" &&
            ordered(history, order).map((item) => (
              <div className="timeline" key={item.id}>
                <strong>
                  {item.user_name} <AIBadge isAI={item.user_is_ai} />
                </strong>
                <span>{date(item.created_at)}</span>
                <p>{item.content}</p>
              </div>
            ))}
          {tab === "transitions" &&
            ordered(transitions, order).map((item) => (
              <div className="transition" key={item.id}>
                <strong>
                  {item.from_status_name || t.new} → {item.to_status_name}
                </strong>
                <span>
                  {item.user_name} <AIBadge isAI={item.user_is_ai} /> ·{" "}
                  {date(item.moved_at)}
                </span>
              </div>
            ))}
        </div>
      </section>
      {chatConnectors && (
        <NewChatDialog
          connectors={chatConnectors}
          title={chatTitle(ticket)}
          onClose={() => setChatConnectors(undefined)}
          onCreated={(chat) => {
            setChatConnectors(undefined);
            startingChat.current = true;
            openTicketChat(chat);
          }}
        />
      )}
    </div>
  );
}

function Comments({
  ticketId,
  comments,
  onReload,
}: {
  ticketId: string;
  comments: Comment[];
  onReload: () => void;
}) {
  const t = useText(text);
  const draftKey = commentDraftKey(ticketId);
  const [content, setContentState] = useState(() => localStorage.getItem(draftKey) ?? "");
  function setContent(value: string) {
    setContentState(value);
    if (value) localStorage.setItem(draftKey, value);
    else localStorage.removeItem(draftKey);
  }
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  async function add() {
    // Wait for pasted files to finish uploading so their links, not placeholders, are posted.
    if (!content.trim() || content.includes("](pending:") || sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    try {
      await api.post(`/api/tickets/${ticketId}/comments`, {
        content,
      });
      setContent("");
      onReload();
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }
  return (
    <section className="comments">
      <MarkdownEditor label={t.comment} value={content} onChange={setContent} onSubmit={add} ticketId={ticketId} field="comment" />
      <button className="primary" onClick={add} disabled={sending} title={sendShortcut}>
        <Icon name="send" /> {t.addComment}
      </button>
      {comments.map((comment) => (
        <div className="comment" key={comment.id}>
          <strong>
            {comment.user_name} <AIBadge isAI={comment.user_is_ai} />
          </strong>
          <span>{date(comment.created_at)}</span>
          <Markdown text={comment.content} />
        </div>
      ))}
    </section>
  );
}

// Inverse labels are stored as the other ticket's outgoing link.
const linkChoices: { key: "blocks" | "blockedBy" | "relates" | "duplicates" | "duplicatedBy"; type: LinkType; inverse: boolean }[] = [
  { key: "blocks", type: "blocks", inverse: false },
  { key: "blockedBy", type: "blocks", inverse: true },
  { key: "relates", type: "relates", inverse: false },
  { key: "duplicates", type: "duplicates", inverse: false },
  { key: "duplicatedBy", type: "duplicates", inverse: true },
];

function Links({
  ticket,
  links,
  onReload,
  onError,
}: {
  ticket: Ticket;
  links: TicketLink[];
  onReload: () => void;
  onError: (reason: unknown) => void;
}) {
  const t = useText(text);
  const [choice, setChoice] = useState(0);
  const [code, setCode] = useState("");
  const [adding, setAdding] = useState(false);
  const [tickets, setTickets] = useState<SearchTicket[]>();
  const listID = `ticket-link-options-${ticket.id}`;
  async function loadTickets() {
    if (tickets) return;
    try {
      setTickets(await api.get<SearchTicket[]>("/api/tickets/search?sort=updated"));
    } catch (reason) {
      onError(reason);
    }
  }
  async function add() {
    const other = code.trim();
    if (!other) return;
    const { type, inverse } = linkChoices[choice];
    try {
      if (inverse) await api.post(`/api/tickets/${encodeURIComponent(other)}/links`, { to_ticket_id: ticket.id, type });
      else await api.post(`/api/tickets/${ticket.id}/links`, { to_ticket_id: other, type });
      setCode("");
      onReload();
    } catch (reason) {
      onError(reason);
    }
  }
  async function remove(link: TicketLink) {
    try {
      await api.delete(`/api/ticket-links/${link.id}`);
      onReload();
    } catch (reason) {
      onError(reason);
    }
  }
  const labels = [...new Set(links.map((link) => link.label))];
  return (
    <section className="ticket-link-section" aria-labelledby={`${listID}-title`}>
      <div className="ticket-link-head">
        <h2 id={`${listID}-title`}>
          {t.links} {links.length > 0 && <span className="muted">{links.length}</span>}
        </h2>
        {!adding && (
          <button type="button" className="ghost ticket-link-add" onClick={() => setAdding(true)}>
            <Icon name="plus" /> {t.addLink}
          </button>
        )}
      </div>
      {labels.map((label) => (
        <div key={label} className="ticket-link-group">
          <h3 className="ticket-link-label">{label}</h3>
          <ul className="panel skill-list ticket-link-list">
            {links
              .filter((link) => link.label === label)
              .map((link) => (
                <li key={link.id}>
                  <a
                    className="ticket-link-item"
                    href={`/tickets/${link.other_ticket_id}`}
                    onClick={(event) => {
                      event.preventDefault();
                      navigate(`/tickets/${link.other_ticket_id}`);
                    }}
                  >
                    <span className="ticket-row-code">{link.other_code}</span>
                    <span className="ticket-link-title">{link.other_title}</span>
                  </a>
                  <span className="run-label">{link.status}</span>
                  <IconButton
                    className="ghost ticket-link-remove"
                    icon="trash"
                     label={t.removeLink(link.other_code)}
                    onClick={() => remove(link)}
                  />
                </li>
              ))}
          </ul>
        </div>
      ))}
      {adding && (
        <form
          className="ticket-link-form"
          onSubmit={(event) => {
            event.preventDefault();
            add();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setAdding(false);
          }}
        >
          <select aria-label={t.linkType} value={choice} onChange={(event) => setChoice(Number(event.target.value))}>
            {linkChoices.map((item, index) => (
              <option key={item.key} value={index}>
                {text[lang()][item.key]}
              </option>
            ))}
          </select>
          <input
            aria-label={t.ticketCode}
            placeholder={t.ticketCodeExample}
            autoFocus
            list={listID}
            value={code}
            onFocus={loadTickets}
            onChange={(event) => setCode(event.target.value)}
          />
          <datalist id={listID}>
            {tickets
              ?.filter((item) => item.id !== ticket.id)
              .map((item) => (
                <option key={item.id} value={item.code}>
                  {item.title}
                </option>
              ))}
          </datalist>
          <button type="submit" className="primary" disabled={!code.trim()}>
            {t.link}
          </button>
          <button type="button" onClick={() => setAdding(false)}>
            {t.cancel}
          </button>
        </form>
      )}
    </section>
  );
}

function Attachments({ ticket, onReload, onError }: { ticket: Ticket; onReload: () => void; onError: (reason: unknown) => void }) {
  const t = useText(text);
  const [viewing, setViewing] = useState<TicketAttachment>();
  const attachments = ticket.attachments ?? [];
  if (!attachments.length) return null;
  const url = (attachment: TicketAttachment) => ticketAttachmentURL(ticket.id, attachment.name);
  const reveal = (attachment: TicketAttachment) => api.post(`${url(attachment)}/reveal`, {}).catch(onError);
  async function remove(attachment: TicketAttachment) {
    if (!(await confirmDialog(t.confirmDeleteFile(attachment.original_name)))) return;
    try {
      await api.delete(url(attachment));
      onReload();
    } catch (reason) {
      onError(reason);
    }
  }
  return (
    <section className="ticket-link-section" aria-labelledby={`ticket-attachments-${ticket.id}`}>
      <div className="ticket-link-head">
        <h2 id={`ticket-attachments-${ticket.id}`}>
          {t.attachments} <span className="muted">{attachments.length}</span>
        </h2>
      </div>
      <ul className="panel skill-list ticket-link-list">
        {attachments.map((attachment) => (
          <li key={attachment.name}>
            <button
              type="button"
              className="ghost ticket-link-item"
              aria-label={t.previewFile(attachment.original_name)}
              onClick={() => setViewing(attachment)}
            >
              <Icon name={attachment.kind === "image" ? "image" : "file"} />
              <span className="ticket-link-title">{attachment.original_name}</span>
              <span className="muted">{formatBytes(attachment.size)}</span>
            </button>
            <IconButton className="ghost ticket-link-remove" icon="folder" label={t.showFile(attachment.original_name)} onClick={() => reveal(attachment)} />
            <IconButton className="ghost ticket-link-remove" icon="trash" label={t.deleteFile(attachment.original_name)} onClick={() => remove(attachment)} />
          </li>
        ))}
      </ul>
      {viewing && <AttachmentPreview attachment={viewing} url={url(viewing)} onReveal={() => reveal(viewing)} onClose={() => setViewing(undefined)} />}
    </section>
  );
}

function AttachmentPreview({ attachment, url, onReveal, onClose }: { attachment: TicketAttachment; url: string; onReveal: () => void; onClose: () => void }) {
  const t = useText(text);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="file-viewer attachment-preview"
      aria-labelledby="attachment-preview-title"
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && dialog.current.close()}
    >
      <header className="file-viewer-head">
        <h2 className="attachment-name" id="attachment-preview-title" title={attachment.original_name}>
          {attachment.original_name}
        </h2>
        <span className="muted">{formatBytes(attachment.size)}</span>
        <IconButton type="button" className="ghost" icon="folder" label={t.showInFolder} onClick={onReveal} />
        <IconButton type="button" className="ghost" icon="x" label={t.close} onClick={() => dialog.current?.close()} />
      </header>
      <div className="file-viewer-body">
        <Suspense fallback={null}>
          <Preview
            url={url}
            name={attachment.name}
            fallback={
              <p className="file-viewer-note">
                {t.noPreview}{" "}
                <button type="button" className="ghost" onClick={onReveal}>
                  <Icon name="folder" /> {t.showInFolder}
                </button>
              </p>
            }
          />
        </Suspense>
      </div>
    </dialog>
  );
}

const chatTitle = (ticket: Ticket) => `${ticket.code}: ${ticket.title}`;

// Adds a chat link to the description's first links line (`**Repo:** … · **Chat:** …`), as the ticket-chat-link skill does.
function addChatLink(description: string, title: string, chatID: string) {
  const href = `/ai/chats/${chatID}`;
  if (description.includes(`(${href})`)) return description;
  const link = `[${linkText(title)}](${href})`;
  const newline = description.indexOf("\n");
  const first = newline < 0 ? description : description.slice(0, newline);
  const rest = newline < 0 ? "" : description.slice(newline);
  if (!/^\*\*[^*\n]+:\*\*/.test(first)) return `**Chat:** ${link}${description ? `\n\n${description}` : ""}`;
  const parts = first.split(" · ");
  const chat = parts.findIndex((part) => part.startsWith("**Chat:**"));
  if (chat >= 0) parts[chat] += `, ${link}`;
  else parts.splice(1, 0, `**Chat:** ${link}`);
  return parts.join(" · ") + rest;
}
