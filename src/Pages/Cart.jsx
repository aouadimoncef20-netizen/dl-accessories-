import { Link } from "react-router-dom";
import useCartStore from "../stores/cartStore";
import PageTransition from "../Component/PageTransition";
import CartItem from "../Component/CartItem";
import OrderSummary from "../Component/OrderSummary";
import SEO from "../Component/SEO";
import useTranslation from "../i18n/useTranslation";

function Cart() {
  const items = useCartStore((s) => s.items);
  const removeItem = useCartStore((s) => s.removeItem);
  const updateQty = useCartStore((s) => s.updateQty);
  const subtotal = useCartStore((s) => s.subtotal());
  const giftWrap = useCartStore((s) => s.giftWrap);
  const setGiftWrap = useCartStore((s) => s.setGiftWrap);
  const { t } = useTranslation();

  // Pieces, not rows: a bag holding one ring line of qty 3 is "3 items", not
  // "1 item" — the lines exist because of colour choices, not quantity.
  const pieceCount = items.reduce((sum, i) => sum + (Number(i.qty) || 0), 0);

  return (
    <PageTransition>
    <div className="pt-32 pb-section-gap px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
      <SEO title={t("cart_title")} description={t("cart_seo_desc")} />
      <div className="mb-12">
        <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg mb-2">{t("cart_title")}</h1>
        <p className="text-on-surface-variant font-body-md">
          {t("cart_items_in", { count: pieceCount })}
        </p>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-24">
          <span className="material-symbols-outlined text-5xl text-outline mb-4">shopping_bag</span>
          <p className="font-headline-sm text-on-surface-variant mb-2">{t("cart_empty_title")}</p>
          <Link to="/collections" className="inline-block mt-6 px-10 py-4 bg-primary text-on-primary rounded-full font-label-md uppercase tracking-widest hover:opacity-90">{t("cart_shop_now")}</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter items-start">
          <div className="lg:col-span-8 space-y-8">
            <div className="space-y-0">
              {items.map((item) => (
                // The key is the line, not the product: two colours of the
                // same bracelet must stay two rows.
                <CartItem
                  key={item.lineId || `${item.id}::${item.variant || ""}`}
                  id={item.lineId || `${item.id}::${item.variant || ""}`}
                  name={item.name}
                  image={item.images?.[0] || item.image}
                  price={item.price}
                  originalPrice={item.original_price}
                  variant={item.variant}
                  qty={item.qty}
                  onUpdateQty={updateQty}
                  onRemove={removeItem}
                />
              ))}
            </div>
            <div className="bg-primary-container/20 p-4 md:p-6 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-primary-container/40">
              <div className="flex items-center gap-4">
                <span className="material-symbols-outlined text-primary text-[28px] shrink-0">redeem</span>
                <div>
                  <p className="font-label-md text-primary">{t("cart_gift_wrap")}</p>
                  <p className="text-on-surface-variant text-label-sm">{t("cart_gift_desc")}</p>
                </div>
              </div>
              <button onClick={() => setGiftWrap(!giftWrap)} className={`px-4 py-2 rounded-full font-label-sm border transition-all active:scale-95 ${giftWrap ? "bg-primary text-white border-primary" : "bg-white border-outline-variant/20 hover:shadow-sm"}`}>{giftWrap ? t("cart_gift_added") : t("cart_gift_add")}</button>
            </div>
          </div>
          <aside className="lg:col-span-4 space-y-6">
            <OrderSummary subtotal={subtotal} />
            <div className="bg-surface-container p-6 rounded-xl flex flex-col items-center text-center">
              <p className="font-label-md mb-2">{t("cart_need_help")}</p>
              <p className="text-on-surface-variant text-label-sm mb-4">{t("cart_help_desc")}</p>
              <Link to="/contact" className="text-primary font-label-md underline underline-offset-4 decoration-primary-container hover:text-on-primary-container transition-colors">{t("cart_contact_concierge")}</Link>
            </div>
          </aside>
        </div>
      )}
    </div>
    </PageTransition>
  );
}

export default Cart;
