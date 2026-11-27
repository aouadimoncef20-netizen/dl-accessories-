import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import useAuthStore from "../stores/authStore";
import SEO from "../Component/SEO";
import useTranslation from "../i18n/useTranslation";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn } = useAuthStore();
  const { t } = useTranslation();
  const from = location.state?.from?.pathname || "/account";
  const isAdminLogin = from.startsWith("/admin");
  // The admin email used to be pre-filled here and printed under the title.
  // Anyone who opens this page can read it, and it is the one account that
  // can see every order — so it is typed by the owner, never shown.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signIn(email, password);
      // Someone who signs in with the store-admin account from the generic
      // login page belongs on the dashboard, not on the customer account page.
      const signedInAsAdmin = useAuthStore.getState().isAdmin;
      navigate(signedInAsAdmin && from === "/account" ? "/admin" : from, {
        replace: true,
      });
    } catch (err) {
      setError(err?.message || t("login_failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-margin-mobile">
      <SEO title={t("login_seo_title")} description={t("login_seo_desc")} />
      <div className="w-full max-w-md">
        <Link to="/" className="block text-center mb-12">
          <span className="font-display-lg text-[28px] text-primary">DL Accessories</span>
        </Link>

        <div className="bg-surface rounded-3xl p-8 md:p-10 soft-glow">
          <h1 className="font-headline-md text-headline-md text-center mb-2">
            {isAdminLogin ? t("login_admin_title") : t("login_welcome")}
          </h1>
          <p className="text-secondary text-center font-body-md mb-8">
            {isAdminLogin ? t("login_admin_sub") : t("login_sub")}
          </p>

          {error && (
            <div role="alert" className="bg-error-container/50 text-error rounded-xl p-4 mb-6 font-label-sm">
              <p>{error}</p>
              <p className="mt-2 text-secondary">{t("login_check_typo")}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="login-email" className="font-label-sm text-on-surface-variant uppercase tracking-wider mb-1 block">
                {t("login_email")}
              </label>
              <input id="login-email" type="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)}
                autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck="false"
                className="w-full form-input font-body-md" placeholder="you@example.com" required />
            </div>
            <div>
              <label htmlFor="login-password" className="font-label-sm text-on-surface-variant uppercase tracking-wider mb-1 block">
                {t("login_password")}
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck="false"
                  className="w-full form-input font-body-md pe-12"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? t("login_hide") : t("login_show")}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 end-0 flex w-12 items-center justify-center rounded-e-lg text-secondary hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-4 bg-primary text-on-primary rounded-full font-label-md uppercase tracking-widest hover:opacity-90 transition-opacity disabled:opacity-50">
              {loading ? t("login_signing") : t("login_submit")}
            </button>
          </form>

          <div className="mt-6 text-center space-y-3">
            <Link to="/forgot-password" className="text-sm text-primary underline underline-offset-4 hover:opacity-80 transition-opacity block">
              {t("login_forgot")}
            </Link>
            <p className="text-sm text-secondary">
              {t("login_no_account")}{" "}
              <Link to="/register" className="text-primary font-label-md">{t("login_create")}</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
