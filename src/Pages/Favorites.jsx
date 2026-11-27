import { Link } from "react-router-dom";
import useWishlistStore from "../stores/wishlistStore";
import ProductCard from "../Component/ProductCard";
import SEO from "../Component/SEO";
import useTranslation from "../i18n/useTranslation";

function Favorites() {
  const wishlist = useWishlistStore((s) => s.items);
  const { t } = useTranslation();

  return (
    <div className="pt-32 pb-section-gap px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
      <SEO title={t("fav_title")} description={t("fav_seo_desc")} />
      <div className="mb-12">
        <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg mb-2">{t("fav_title")}</h1>
        <p className="text-on-surface-variant font-body-md">
          {wishlist.length === 0
            ? t("fav_empty_count")
            : t("fav_saved_count", { count: wishlist.length })}
        </p>
      </div>

      {wishlist.length === 0 ? (
        <div className="text-center py-24">
          <span className="material-symbols-outlined text-6xl text-outline mb-6">favorite</span>
          <p className="font-headline-sm text-on-surface-variant mb-6">{t("fav_empty_msg")}</p>
          <Link to="/collections" className="inline-block px-10 py-4 bg-primary text-on-primary rounded-full font-label-md uppercase tracking-widest hover:opacity-90 transition-opacity">{t("fav_explore")}</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-gutter gap-y-12">
          {wishlist.map((p) => (
            <ProductCard
              key={p.id}
              id={p.id}
              name={p.name}
              category={p.category}
              // The saved item carries the price actually charged plus, when
              // it was bought on sale, the price it was cut from.
              price={p.original_price || p.price}
              salePrice={p.original_price ? p.price : undefined}
              image={p.images?.[0] || p.image}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default Favorites;
