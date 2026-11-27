import { useState } from "react";
import { Link } from "react-router-dom";
import useAuthStore from "../stores/authStore";
import SEO from "../Component/SEO";
import useTranslation from "../i18n/useTranslation";

const SUPPORT_EMAIL = "dl.accessoires@gmail.com";

function ForgotPassword() {
  const { resetPassword } = useAuthStore();
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  // Only asked for when the email belongs to the account already signed in on
  // this device — the store tells us with `needs_current_password`.
  const [currentPassword, setCurrentPassword] = useState("");
  const [needsCurrent, setNeedsCurrent] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password !== confirm) {
      setError(t("forgot_mismatch"));
      return;
    }

    setLoading(true);
    try {
      await resetPassword(email, password, currentPassword);
      setDone(true);
    } catch (err) {
      if (err?.code === "needs_current_password") setNeedsCurrent(true);
      setError(err?.message || t("login_failed"));
    } finally {
      setLoading(false);
    }
  };

  const mailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    t("forgot_mail_subject")
  )}&body=${encodeURIComponent(
    t("forgot_mail_body", { email: email || t("forgot_email_ph") })
  )}`;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-margin-mobile py-32">
      <SEO title={t("forgot_seo_title")} description={t("forgot_seo_desc")} />
      <div className="w-full max-w-md">
        <Link to="/" className="block text-center mb-12">
          <span className="font-display-lg text-[28px] text-primary">DL Accessories</span>
        </Link>

        <div className="bg-surface rounded-3xl p-8 md:p-10 soft-glow">
          <h1 className="font-headline-md text-headline-md text-center mb-2">{t("forgot_title")}</h1>

          {done ? (
            <>
              <p className="text-secondary text-center mb-8 font-body-md">
                {t("forgot_done")}
              </p>
              <Link
                to="/login"
                className="block w-full text-center py-4 bg-primary text-on-primary rounded-full font-label-md uppercase tracking-widest hover:opacity-90 transition-opacity"
              >
                {t("forgot_signin")}
              </Link>
            </>
          ) : (
            <>
              <p className="text-secondary text-center mb-8 font-body-md">
                {t("forgot_intro")}
              </p>

              {error && (
                <div role="alert" className="bg-error-container/50 text-error rounded-xl p-4 mb-6 font-label-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full form-input font-body-md"
                  placeholder={t("forgot_email_ph")}
                  aria-label={t("register_email")}
                  autoComplete="email"
                  required
                />
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className={`w-full form-input font-body-md ${needsCurrent ? "" : "hidden"}`}
                  placeholder={t("forgot_current_ph")}
                  aria-label={t("forgot_current_ph")}
                  autoComplete="current-password"
                  required={needsCurrent}
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full form-input font-body-md"
                  placeholder={t("forgot_new_ph")}
                  aria-label={t("forgot_new_ph")}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
                <input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="w-full form-input font-body-md"
                  placeholder={t("forgot_repeat_ph")}
                  aria-label={t("forgot_repeat_ph")}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-primary text-on-primary rounded-full font-label-md uppercase tracking-widest hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {loading ? t("forgot_saving") : t("forgot_submit")}
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-secondary">
                {t("forgot_other")}{" "}
                <a href={mailto} className="text-primary font-label-md underline underline-offset-4">
                  {t("forgot_email_us")}
                </a>{" "}
                {t("forgot_and")}
              </p>
            </>
          )}

          <p className="mt-6 text-center text-sm text-secondary">
            <Link to="/login" className="text-primary font-label-md">{t("forgot_back")}</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;
