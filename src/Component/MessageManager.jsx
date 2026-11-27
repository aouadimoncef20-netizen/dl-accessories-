import { useEffect, useState } from "react";
import supabase from "../lib/supabase";
import { useToast } from "../Contexts/ToastContext";
import { requireWrote } from "../lib/writeGuard";

/*
 * Messages sent from the storefront contact form.
 *
 * The form writes into `contact_messages` (SUPABASE_UPGRADE.sql, section 11).
 * Until this tab existed the shop had no way to read them except the Supabase
 * dashboard, so a customer's enquiry sat unread.
 */

const TOPIC_LABELS = {
  product: "Product information",
  order: "Order tracking",
  returns: "Returns & exchanges",
  wholesale: "Wholesale",
};

function formatWhen(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function MessageManager() {
  const toast = useToast();

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);
  const [filter, setFilter] = useState("unhandled");
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("contact_messages")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setMessages(data || []);
      setTableMissing(false);
    } catch (err) {
      const message = String(err?.message || err);
      if (/does not exist|schema cache|relation/i.test(message)) {
        setTableMissing(true);
      } else {
        toast.error(`Couldn't load messages: ${message}`);
      }
      setMessages([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setHandled = async (message) => {
    setBusyId(message.id);
    try {
      // `.select()` is the proof: an UPDATE the database refuses comes back
      // with no error and no rows, and the badge would flip back on reload.
      const { data } = await supabase
        .from("contact_messages")
        .update({ handled: !message.handled })
        .eq("id", message.id)
        .select("id");

      requireWrote(data, "message");

      setMessages((rows) =>
        rows.map((row) =>
          row.id === message.id ? { ...row, handled: !message.handled } : row
        )
      );
    } catch (err) {
      toast.error(err?.message || "Couldn't update the message");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (message) => {
    if (!window.confirm(`Delete the message from ${message.name}?`)) return;

    setBusyId(message.id);
    try {
      const { data } = await supabase
        .from("contact_messages")
        .delete()
        .eq("id", message.id)
        .select("id");

      requireWrote(data, "message");

      setMessages((rows) => rows.filter((row) => row.id !== message.id));
      toast.success("Message deleted");
    } catch (err) {
      toast.error(err?.message || "Couldn't delete the message");
    } finally {
      setBusyId(null);
    }
  };

  const unhandled = messages.filter((m) => !m.handled);
  const shown = filter === "all" ? messages : filter === "handled" ? messages.filter((m) => m.handled) : unhandled;

  if (tableMissing) {
    return (
      <div className="bg-surface rounded-2xl border border-amber-300/60 bg-amber-50 p-8 text-center">
        <span className="material-symbols-outlined text-4xl text-amber-600 mb-3">database</span>
        <h2 className="font-headline-sm text-on-surface mb-2">Messages table not created yet</h2>
        <p className="text-secondary font-body-md max-w-lg mx-auto">
          Run <code className="text-amber-700">SUPABASE_UPGRADE.sql</code> (section 11,
          “Contact messages”) in the Supabase SQL editor, then reload this page.
          Until then the contact form cannot save what customers send.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-headline-sm text-headline-sm">Messages</h2>
          <p className="text-secondary font-body-md mt-1">
            {unhandled.length > 0
              ? `${unhandled.length} waiting for a reply`
              : "Everything from the contact form has been handled."}
          </p>
        </div>
        <div className="flex gap-2">
          {[
            { key: "unhandled", label: `Unhandled (${unhandled.length})` },
            { key: "handled", label: "Handled" },
            { key: "all", label: "All" },
          ].map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => setFilter(chip.key)}
              aria-pressed={filter === chip.key}
              className={`px-4 py-2 rounded-full font-label-sm uppercase tracking-wider transition-colors ${
                filter === chip.key
                  ? "bg-primary text-on-primary"
                  : "border border-outline-variant text-secondary hover:bg-surface-container"
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 bg-surface rounded-2xl" />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <div className="text-center py-20 text-secondary">
          <span className="material-symbols-outlined text-4xl mb-3">mark_email_read</span>
          <p className="font-body-md">
            {filter === "unhandled" && messages.length > 0
              ? "No unhandled messages — the inbox is clear."
              : "No messages yet."}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {shown.map((message) => (
            <li
              key={message.id}
              className={`rounded-2xl border p-5 md:p-6 ${
                message.handled
                  ? "bg-surface border-outline-variant/30"
                  : "bg-surface border-primary/30 shadow-sm"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                <div className="min-w-0">
                  <p className="font-label-md text-on-surface">
                    {message.name}
                    <span className="text-secondary font-normal"> · {message.email}</span>
                  </p>
                  <p className="text-[12px] text-secondary mt-0.5">
                    {TOPIC_LABELS[message.topic] || message.topic} · {formatWhen(message.created_at)}
                  </p>
                </div>
                {message.handled && (
                  <span className="px-3 py-1 rounded-full text-[10px] font-label-sm uppercase tracking-wider bg-green-100 text-green-800">
                    Handled
                  </span>
                )}
              </div>

              <p className="font-body-md text-on-surface-variant whitespace-pre-wrap break-words">
                {message.message}
              </p>

              <div className="flex flex-wrap items-center gap-3 mt-4">
                <a
                  href={`mailto:${message.email}?subject=${encodeURIComponent("Re: your message to DL Accessories")}`}
                  className="px-4 py-2 rounded-full bg-primary text-on-primary font-label-sm uppercase tracking-wider hover:opacity-90"
                >
                  Reply by email
                </a>
                <button
                  type="button"
                  onClick={() => setHandled(message)}
                  disabled={busyId === message.id}
                  className="px-4 py-2 rounded-full border border-outline-variant text-secondary font-label-sm uppercase tracking-wider hover:bg-surface-container disabled:opacity-50"
                >
                  {message.handled ? "Mark unhandled" : "Mark handled"}
                </button>
                <button
                  type="button"
                  onClick={() => remove(message)}
                  disabled={busyId === message.id}
                  aria-label={`Delete message from ${message.name}`}
                  className="ms-auto px-2 py-2 text-error hover:bg-error-container/30 rounded-full transition-colors disabled:opacity-50"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">delete</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
