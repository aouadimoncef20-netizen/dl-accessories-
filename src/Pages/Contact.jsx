import { useState } from "react";
import PageTransition from "../Component/PageTransition";
import SEO from "../Component/SEO";
import ScrollReveal from "../Component/ScrollReveal";
import useTranslation from "../i18n/useTranslation";
import supabase from "../lib/supabase";

const SUPPORT_EMAIL = "dl.accessoires@gmail.com";

const EMPTY = { name: "", email: "", topic: "product", message: "" };

function Contact() {
  const { t } = useTranslation();
  const [form, setForm] = useState(EMPTY);
  // "idle" → "sending" → "sent", or "failed" with a reason. The form used to
  // flip straight to "Message Sent" without sending anything anywhere, so
  // every enquiry — returns, wholesale, a wrong order — vanished while the
  // customer believed it had arrived.
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  const setField = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  // What the customer can still do if the database refuses the insert.
  const mailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    `[${form.topic}] ${t("contact_title")}`
  )}&body=${encodeURIComponent(`${form.message}\n\n— ${form.name} (${form.email})`)}`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setStatus("sending");

    try {
      const { error: dbError } = await supabase.from("contact_messages").insert({
        name: form.name.trim(),
        email: form.email.trim(),
        topic: form.topic,
        message: form.message.trim(),
      });
      if (dbError) throw dbError;

      setStatus("sent");
      setForm(EMPTY);
    } catch (err) {
      setStatus("failed");
      setError(String(err?.message || err));
    }
  };

  return (
    <PageTransition>
    <main className="pt-32">
      <SEO title={t("nav_contact")} description={t("contact_title")} />
      <section className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto mb-section-gap">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter items-center">
          <div className="space-y-6">
            <ScrollReveal>
              <span className="font-label-md text-primary uppercase tracking-widest block">{t("contact_label")}</span>
              <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg text-on-background">{t("contact_title")}</h1>
            </ScrollReveal>
            <ScrollReveal delay={0.15}>
              <p className="font-body-lg text-on-surface-variant max-w-lg">{t("contact_desc")}</p>
            </ScrollReveal>
          </div>
          <ScrollReveal direction="right" distance={40} delay={0.1}>
            <div className="relative group h-[400px] md:h-[500px] rounded-xl overflow-hidden soft-glow-shadow">
              <img className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt={t("contact_studio")} loading="lazy"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuBqzVclMmTiHdRUaZCJgKa5_MmpFPg9yiHNqpUpr7ANB06lrU9IKk_ZDHsba9pUOPBvzU9xdiZKP6Wopu5tLbezyrYD_j0UXbgnGyrlRJr4ni34ottixOYiglZu-_wtbm_fj40MEqB6H99VsKjD7iXQPeX_9IiGyQDsJiArIhMlnWIYbFtumloROzHWAzi74_uIIK0MuFSv0I2jAWNuvAIY37iXPJJ_EnfG2Y_JbgI3gaaLdL584Dja" />
            </div>
          </ScrollReveal>
        </div>
      </section>

      <section className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto mb-section-gap">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
          <ScrollReveal direction="left" distance={30}>
            <div className="lg:col-span-4 space-y-12">
              <div className="space-y-4">
                <h3 className="font-headline-sm text-on-background">{t("contact_studio")}</h3>
                <p className="font-body-md text-on-surface-variant whitespace-pre-line">{t("contact_address")}</p>
              </div>
              <div className="space-y-4">
                <h3 className="font-headline-sm text-on-background">{t("contact_details")}</h3>
                <div className="space-y-2">
                  <a href={`mailto:${SUPPORT_EMAIL}`} className="font-body-md text-on-surface-variant flex items-center gap-3 hover:text-primary transition-colors">
                    <span className="material-symbols-outlined text-primary">mail</span>
                    {SUPPORT_EMAIL}
                  </a>
                  {/* The phone number here was a template placeholder
                      (+213 555 00 00 00) that reached nobody. Until the shop
                      gives us the real one, say how to reach them instead of
                      printing a number that rings out. */}
                  <p className="font-body-md text-on-surface-variant flex items-center gap-3">
                    <span className="material-symbols-outlined text-primary">chat</span>
                    {t("contact_instagram_note")}
                  </p>
                  <p className="font-body-md text-on-surface-variant flex items-center gap-3">
                    <span className="material-symbols-outlined text-primary">schedule</span>
                    {t("contact_hours")}
                  </p>
                </div>
              </div>
              <div className="space-y-4">
                <h3 className="font-headline-sm text-on-background">{t("contact_follow")}</h3>
                <div className="flex gap-4">
                  <a href="https://www.instagram.com/dl.accessoires.reghaia/" target="_blank" rel="noopener noreferrer"
                    className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary-container hover:bg-primary-container transition-colors duration-300" aria-label="Instagram">
                    <span className="material-symbols-outlined">photo_camera</span>
                  </a>
                </div>
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal direction="right" distance={30} delay={0.1}>
          <div className="lg:col-span-8 bg-surface-container-lowest rounded-3xl p-8 md:p-12 soft-glow-shadow">
            {status === "sent" ? (
              <div className="text-center py-12 space-y-4" role="status">
                <span className="material-symbols-outlined text-[48px] text-primary">mark_email_read</span>
                <h2 className="font-headline-sm text-headline-sm">{t("contact_form_sent")}</h2>
                <p className="font-body-md text-on-surface-variant max-w-md mx-auto">
                  {t("contact_form_sent_note")}
                </p>
                <button
                  type="button"
                  onClick={() => setStatus("idle")}
                  className="mt-4 px-8 py-3 rounded-full border border-outline-variant font-label-md hover:bg-surface-container transition-colors"
                >
                  {t("contact_form_another")}
                </button>
              </div>
            ) : (
            <form className="space-y-8" onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label htmlFor="contact-name" className="font-label-md text-on-surface-variant">{t("contact_form_name")}</label>
                  <input id="contact-name" value={form.name} onChange={setField("name")}
                    className="w-full bg-white border border-outline-variant rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all duration-300"
                    placeholder={t("contact_form_name_ph")} type="text" autoComplete="name" required />
                </div>
                <div className="space-y-2">
                  <label htmlFor="contact-email" className="font-label-md text-on-surface-variant">{t("contact_form_email")}</label>
                  <input id="contact-email" value={form.email} onChange={setField("email")}
                    className="w-full bg-white border border-outline-variant rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all duration-300"
                    placeholder={t("contact_form_email_ph")} type="email" autoComplete="email" required />
                </div>
              </div>
              <div className="space-y-2">
                <label htmlFor="contact-topic" className="font-label-md text-on-surface-variant">{t("contact_form_type")}</label>
                <div className="relative">
                  {/* A native select with `appearance-none` has no arrow of
                      its own — without this chevron the field looks like a
                      text box and customers don't know it opens a menu. */}
                  <select id="contact-topic" value={form.topic} onChange={setField("topic")}
                    className="w-full bg-white border border-outline-variant rounded-lg ps-4 pe-10 py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none appearance-none transition-all duration-300">
                    <option value="product">{t("contact_form_type_product")}</option>
                    <option value="order">{t("contact_form_type_order")}</option>
                    <option value="returns">{t("contact_form_type_returns")}</option>
                    <option value="wholesale">{t("contact_form_type_wholesale")}</option>
                  </select>
                  <span aria-hidden="true" className="material-symbols-outlined pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
                    expand_more
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <label htmlFor="contact-message" className="font-label-md text-on-surface-variant">{t("contact_form_msg")}</label>
                <textarea id="contact-message" value={form.message} onChange={setField("message")}
                  className="w-full bg-white border border-outline-variant rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all duration-300 resize-none"
                  placeholder={t("contact_form_msg_ph")} rows="5" required />
              </div>

              {status === "failed" && (
                <div role="alert" className="rounded-xl bg-error-container/40 p-4 text-sm text-error space-y-2">
                  <p className="font-semibold">{t("contact_form_failed")}</p>
                  <p className="opacity-80 break-words">{error}</p>
                  {/* Never a dead end: the message is still in the box above,
                      and this opens the customer's mail app with it written. */}
                  <a href={mailto} className="inline-block font-label-md underline underline-offset-4">
                    {t("contact_form_email_us")}
                  </a>
                </div>
              )}

              <button
                className="w-full md:w-auto px-12 py-4 rounded-full font-label-md bg-primary-container text-on-primary-fixed-variant hover:shadow-lg hover:shadow-primary/20 active:scale-95 transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed"
                type="submit"
                disabled={status === "sending"}
              >
                {status === "sending" ? t("contact_form_sending") : t("contact_form_send")}
              </button>
            </form>
            )}
          </div>
          </ScrollReveal>
        </div>
      </section>
    </main>
    </PageTransition>
  );
}

export default Contact;
