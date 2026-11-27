import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import useAuthStore from "../stores/authStore";
import useWishlistStore from "../stores/wishlistStore";
import useProductStore from "../stores/productStore";
import useTranslation from "../i18n/useTranslation";

function Account() {
  const { user, profile, signOut, isAdmin } = useAuthStore();
  const { items: wishlist } = useWishlistStore();
  const { fetchUserOrders } = useProductStore();
  const { t } = useTranslation();
  // It used to say "0" no matter what, so a customer with three orders was
  // told they had none on their own dashboard.
  const [orderCount, setOrderCount] = useState(null);

  useEffect(() => {
    let cancelled = false;
    if (!user?.id) {
      setOrderCount(0);
      return () => { cancelled = true; };
    }
    fetchUserOrders(user.id).then((orders) => {
      if (!cancelled) setOrderCount(Array.isArray(orders) ? orders.length : 0);
    });
    return () => { cancelled = true; };
  }, [user?.id, fetchUserOrders]);

  const sideLink = (active) =>
    `flex items-center gap-3 px-4 py-3 rounded-xl font-body-md transition-colors ${
      active ? "bg-primary-container/30 text-primary" : "text-secondary hover:bg-surface-container"
    }`;

  // "Profile Settings" used to be `<Link to="#">`, which jumped to the top of
  // the page. The profile is shown further down this same page, so the row
  // now scrolls to it.
  const sidebar = [
    { label: t("account_dashboard"), icon: "dashboard", to: "/account", active: true },
    { label: t("account_orders"), icon: "receipt_long", to: "/my-orders" },
    { label: t("account_wishlist"), icon: "favorite", to: "/favorites" },
    { label: t("account_profile_settings"), icon: "settings", href: "#profile" },
  ];

  return (
    <div className="pt-32 pb-section-gap px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
      <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg mb-12">{t("account_title")}</h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
        {/* Sidebar */}
        <div className="lg:col-span-3 space-y-2">
          {sidebar.map((item) =>
            item.href ? (
              <a key={item.label} href={item.href} className={sideLink(item.active)}>
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{item.icon}</span>
                {item.label}
              </a>
            ) : (
              <Link key={item.label} to={item.to} className={sideLink(item.active)}>
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{item.icon}</span>
                {item.label}
              </Link>
            )
          )}
          <button
            type="button"
            onClick={signOut}
            className="flex items-center gap-3 px-4 py-3 rounded-xl font-body-md text-secondary hover:bg-surface-container transition-colors w-full text-start mt-8"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">logout</span>
            {t("account_sign_out")}
          </button>

          {isAdmin && (
            <Link
              to="/admin"
              className="flex items-center gap-3 px-4 py-3 rounded-xl font-body-md text-primary bg-primary-container/30 hover:bg-primary-container/50 transition-colors w-full text-start mt-2"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">admin_panel_settings</span>
              {t("account_admin")}
            </Link>
          )}
        </div>

        {/* Main */}
        <div className="lg:col-span-9">
          <div className="bg-surface rounded-3xl p-8 md:p-10 soft-glow">
            <h2 className="font-headline-sm text-headline-sm mb-6">{t("account_dashboard")}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
              {[
                { label: t("account_orders_stat"), value: orderCount === null ? "—" : String(orderCount), icon: "shopping_bag" },
                { label: t("account_wishlist_stat"), value: String(wishlist.length), icon: "favorite" },
                {
                  label: t("account_member_since"),
                  value: user?.created_at ? new Date(user.created_at).toLocaleDateString() : "—",
                  icon: "calendar_today",
                },
              ].map((stat) => (
                <div key={stat.label} className="bg-surface-container-low rounded-xl p-6 text-center">
                  <span className="material-symbols-outlined text-primary text-3xl mb-2" aria-hidden="true">{stat.icon}</span>
                  <p className="font-display-lg text-[24px] text-primary">{stat.value}</p>
                  <p className="font-label-sm text-secondary uppercase tracking-wider">{stat.label}</p>
                </div>
              ))}
            </div>

            <h3 id="profile" className="scroll-mt-32 font-headline-sm text-headline-sm mb-4">{t("account_profile_info")}</h3>
            <div className="bg-surface-container-low rounded-xl p-6 space-y-3 font-body-md">
              <div className="flex justify-between gap-4 border-b border-outline-variant/20 pb-3">
                <span className="text-secondary">{t("account_name")}</span>
                <span className="text-on-surface text-end">{profile?.full_name || user?.user_metadata?.full_name || "—"}</span>
              </div>
              <div className="flex justify-between gap-4 border-b border-outline-variant/20 pb-3">
                <span className="text-secondary">{t("account_email")}</span>
                <span className="text-on-surface text-end break-all">{user?.email || "—"}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-secondary">{t("account_id")}</span>
                <span className="text-on-surface text-sm">{user?.id?.slice(0, 16)}...</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Account;
