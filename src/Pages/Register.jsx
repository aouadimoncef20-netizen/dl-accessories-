import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuthStore from "../stores/authStore";
import SEO from "../Component/SEO";
import useTranslation from "../i18n/useTranslation";

function Register() {
  const navigate = useNavigate();
  const { signUp } = useAuthStore();
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signUp(email, password, name);
      navigate("/account");
    } catch (err) {
      setError(err?.message || t("login_failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-margin-mobile">
      <SEO title={t("register_seo_title")} description={t("register_seo_desc")} />
      <div className="w-full max-w-md">
        <Link to="/" className="block text-center mb-12">
          <span className="font-display-lg text-[28px] text-primary">DL Accessories</span>
        </Link>

        <div className="bg-surface rounded-3xl p-8 md:p-10 soft-glow">
          <h1 className="font-headline-md text-headline-md text-center mb-2">{t("register_title")}</h1>
          <p className="text-secondary text-center mb-8 font-body-md">{t("register_sub")}</p>

          {error && (
            <div role="alert" className="bg-error-container/50 text-error rounded-xl p-4 mb-6 font-label-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="register-name" className="font-label-sm text-on-surface-variant uppercase tracking-wider mb-1 block">
                {t("register_name")}
              </label>
              <input id="register-name" type="text" value={name} onChange={(e) => setName(e.target.value)}
                autoComplete="name" className="w-full form-input font-body-md" placeholder={t("register_name_ph")} required />
            </div>
            <div>
              <label htmlFor="register-email" className="font-label-sm text-on-surface-variant uppercase tracking-wider mb-1 block">
                {t("register_email")}
              </label>
              <input id="register-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck="false"
                className="w-full form-input font-body-md" placeholder={t("forgot_email_ph")} required />
            </div>
            <div>
              <label htmlFor="register-password" className="font-label-sm text-on-surface-variant uppercase tracking-wider mb-1 block">
                {t("register_password")}
              </label>
              <input id="register-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password" className="w-full form-input font-body-md"
                placeholder={t("register_password_ph")} required minLength={6} />
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-4 bg-primary text-on-primary rounded-full font-label-md uppercase tracking-widest hover:opacity-90 transition-opacity disabled:opacity-50">
              {loading ? t("register_creating") : t("register_submit")}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-secondary">
            {t("register_have")}{" "}
            <Link to="/login" className="text-primary font-label-md">{t("register_signin")}</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;
