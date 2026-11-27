import { Link } from "react-router-dom";
import useTranslation from "../i18n/useTranslation";
import { useToast } from "../Contexts/ToastContext";

const INSTAGRAM = "https://www.instagram.com/dl.accessoires.reghaia/";

function Footer() {
  const { t } = useTranslation();
  const toast = useToast();

  // These two buttons were `aria-label="Website"` / `"Share"` with no handler
  // — tapping them did nothing at all. Now one opens the shop's Instagram and
  // the other really shares the page (or copies its link where the browser has
  // no share sheet, as on most desktops).
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: "DL Accessories", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success(t("share_copied"));
    } catch (err) {
      if (err?.name === "AbortError") return;
      toast.error(t("share_failed"));
    }
  };

  return (
    <footer className="bg-surface-container-low w-full py-section-gap px-margin-mobile md:px-margin-desktop">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-gutter max-w-container-max mx-auto">
        {/* Column 1: Brand */}
        <div className="space-y-6 md:col-span-1">
          <div className="font-display-lg-mobile text-display-lg-mobile text-primary">
            DL Accessories
          </div>
          <p className="font-body-md text-body-md text-secondary">
            {t("footer_desc")}
          </p>
          <div className="flex gap-4">
            <a
              href={INSTAGRAM}
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-primary hover:bg-primary hover:text-white transition-all duration-300"
              aria-label="Instagram"
            >
              <span className="material-symbols-outlined text-sm" aria-hidden="true">photo_camera</span>
            </a>
            <button
              type="button"
              onClick={share}
              className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-primary hover:bg-primary hover:text-white transition-all duration-300"
              aria-label={t("share")}
            >
              <span className="material-symbols-outlined text-sm" aria-hidden="true">share</span>
            </button>
          </div>
        </div>

        {/* Column 2: Shop */}
        <div className="space-y-6">
          <h5 className="font-label-md text-primary uppercase tracking-widest">
            {t("footer_shop")}
          </h5>
          <ul className="space-y-4 font-body-md text-secondary">
            <li>
              <Link to="/collections" className="hover:text-primary transition-colors duration-300">
                {t("footer_new_arrivals")}
              </Link>
            </li>
            <li>
              <Link to="/collections?cat=Best%20Sellers" className="hover:text-primary transition-colors duration-300">
                {t("footer_bestsellers")}
              </Link>
            </li>
            <li>
              <Link to="/collections?cat=Watches" className="hover:text-primary transition-colors duration-300">
                {t("footer_watches")}
              </Link>
            </li>
            <li>
              <Link to="/collections?cat=Packs" className="hover:text-primary transition-colors duration-300">
                {t("footer_jewelry_sets")}
              </Link>
            </li>
          </ul>
        </div>

        {/* Column 3: Company */}
        <div className="space-y-6">
          <h5 className="font-label-md text-primary uppercase tracking-widest">
            {t("footer_company")}
          </h5>
          <ul className="space-y-4 font-body-md text-secondary">
            <li>
              <Link to="/contact" className="hover:text-primary transition-colors duration-300">
                {t("footer_our_story")}
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-primary transition-colors duration-300">
                {t("footer_contact_us")}
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="hover:text-primary transition-colors duration-300">
                {t("footer_privacy")}
              </Link>
            </li>
          </ul>
        </div>

        {/* Column 4: Support */}
        <div className="space-y-6">
          <h5 className="font-label-md text-primary uppercase tracking-widest">
            {t("footer_support")}
          </h5>
          <ul className="space-y-4 font-body-md text-secondary">
            <li>
              <Link to="/track-order" className="hover:text-primary transition-colors duration-300">
                {t("order_track")}
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-primary transition-colors duration-300">
                {t("footer_contact_us")}
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="hover:text-primary transition-colors duration-300">
                {t("footer_privacy_policy")}
              </Link>
            </li>
            <li>
              <Link to="/terms" className="hover:text-primary transition-colors duration-300">
                {t("footer_terms")}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="max-w-container-max mx-auto mt-20 pt-8 border-t border-outline/10 text-center md:text-left">
        <p className="font-body-md text-body-md text-secondary opacity-60">
          {t("footer_copyright", { year: new Date().getFullYear() })}
        </p>
      </div>
    </footer>
  );
}

export default Footer;
