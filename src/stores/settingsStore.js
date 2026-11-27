import { create } from "zustand";
import supabase from "../lib/supabase";
import {
  DELIVERY_MODES,
  REGHAIA_OUTSKIRTS_DZD,
  WILAYA_HOME_PRICES,
  normalizeWilayaCode,
  stopDeskExtraFor,
} from "../lib/shipping";
import { WILAYAS } from "../lib/wilayas";
import { INSTAGRAM_SETTING_KEY, parseInstagramPhotos } from "../Data/instagram";
import {
  MOOD_BOARD_SETTING_KEY,
  parseMoodBoardPhotos,
} from "../Data/moodBoard";
import {
  COLLECTION_FILTERS_SETTING_KEY,
  parseCollectionFilters,
} from "../Data/collectionFilters";

/*
 * Delivery prices live in the database now (`delivery_zones` and
 * `store_settings`), so the admin can change them without a rebuild.
 *
 * Every wilaya carries two numbers: the door price and the stop-desk price.
 * The fallback below is the courier's printed card — what the shop shipped
 * with — used for the first paint, for a database that has not had
 * SUPABASE_UPGRADE.sql run yet, and for an offline customer.
 */

const FALLBACK_ZONES = WILAYAS.map((w) => ({
  code: w.code,
  price: WILAYA_HOME_PRICES[w.code] ?? 0,
  // Older projects have no stopdesk column; the surcharge rule still gives a
  // sane second number for the first paint.
  deskPrice: (WILAYA_HOME_PRICES[w.code] ?? 0) + stopDeskExtraFor(w.code),
}));

const useSettingsStore = create((set, get) => ({
  zones: FALLBACK_ZONES,
  reghaiaOutskirts: REGHAIA_OUTSKIRTS_DZD,
  freeDeliveryOver: 0,
  loaded: false,
  loading: false,
  // The home page's Instagram strip. `null` means "the shop has never chosen
  // photos" — Home then shows the built-in six. An array (even an empty one)
  // is the shop's own choice.
  instagramPhotos: null,
  // The home page's Inspiration wall, read from the same rows as the public
  // Gallery page — one list, two places. `null` means "the gallery table has
  // nothing to show", and Home falls back to the wall the site was built with.
  galleryPhotos: null,
  // The wall the shop built in Admin → Mood Board. `null` means it has never
  // saved one, and Home follows the Gallery photographs instead.
  moodPhotos: null,
  // The chips above the /collections grid. `null` means the shop has never
  // chosen them and the built-in rail shows.
  collectionFilters: null,

  fetchConfig: async () => {
    if (get().loading) return;
    set({ loading: true });

    try {
      // `stopdesk_dzd` only exists once SUPABASE_UPGRADE.sql has run. Asking
      // for it on an older project makes Postgres reject the whole query and
      // drops the shop back to the built-in card — so the second read is the
      // one without it, used only when the first fails.
      let zonesRes = await supabase
        .from("delivery_zones")
        .select("wilaya_code, price_dzd, stopdesk_dzd");

      if (zonesRes.error) {
        zonesRes = await supabase
          .from("delivery_zones")
          .select("wilaya_code, price_dzd");
      }

      const settingsRes = await supabase
        .from("store_settings")
        .select("key, value")
        .in("key", ["reghaia_outskirts_dzd", "free_delivery_over_dzd"]);

      if (Array.isArray(zonesRes.data) && zonesRes.data.length > 0) {
        set({
          zones: zonesRes.data.map((row) => {
            const code = normalizeWilayaCode(row.wilaya_code);
            const price = Math.max(0, Number(row.price_dzd) || 0);
            const desk =
              row.stopdesk_dzd === null || row.stopdesk_dzd === undefined
                ? price + stopDeskExtraFor(code)
                : Math.max(0, Number(row.stopdesk_dzd) || 0);
            return { code, price, deskPrice: desk };
          }),
        });
      }

      if (Array.isArray(settingsRes.data)) {
        const valueOf = (key) => {
          const row = settingsRes.data.find((r) => r.key === key);
          if (!row || row.value === null || row.value === undefined) return null;
          const n = Number(row.value);
          return Number.isFinite(n) ? Math.max(0, n) : null;
        };

        const outskirts = valueOf("reghaia_outskirts_dzd");
        const freeOver = valueOf("free_delivery_over_dzd");

        set({
          ...(outskirts !== null ? { reghaiaOutskirts: outskirts } : {}),
          ...(freeOver !== null ? { freeDeliveryOver: freeOver } : {}),
        });
      }
    } catch {
      // Keep the fallback prices — a settings outage must not close the shop.
    } finally {
      set({ loaded: true, loading: false });
    }
  },

  /**
   * The home page's Instagram strip, as the shop saved it.
   *
   * A read failure leaves `instagramPhotos` alone: the built-in photographs are
   * a complete, correct page, so a settings outage must not blank the section.
   */
  fetchInstagram: async () => {
    try {
      const { data, error } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", INSTAGRAM_SETTING_KEY)
        .maybeSingle();

      if (error) throw error;
      set({ instagramPhotos: parseInstagramPhotos(data?.value) });
    } catch {
      // Keep whatever is on screen (usually the built-in photos).
    }
  },

  /**
   * The photographs for the home page's Inspiration wall.
   *
   * They are the *same rows* the public Gallery page shows — the shop adds a
   * photo once, in Admin → Gallery, and it appears in both places. Only active
   * ones come back, in the order the admin gave them.
   *
   * An empty answer (or a failed read) leaves `galleryPhotos` at null so the
   * built-in wall keeps the home page complete.
   */
  fetchGallery: async () => {
    try {
      const { data, error } = await supabase
        .from("gallery_images")
        .select("title, image_url, sort_order")
        .eq("active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });

      if (error) throw error;

      const rows = (data || [])
        .filter((row) => row.image_url)
        .map((row) => ({ url: row.image_url, alt: row.title || "" }));

      set({ galleryPhotos: rows.length > 0 ? rows : null });
    } catch {
      // Keep whatever is on screen (usually the built-in wall).
    }
  },

  /**
   * The wall the shop built in Admin → Mood Board.
   *
   * This is the direct control: when a list is saved there, the Inspiration
   * wall shows exactly that. Until then it stays null and Home follows the
   * Gallery photographs, so a shop that never opens the tab still gets a wall.
   */
  fetchMoodBoard: async () => {
    try {
      const { data, error } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", MOOD_BOARD_SETTING_KEY)
        .maybeSingle();

      if (error) throw error;

      const photos = parseMoodBoardPhotos(data?.value);
      set({ moodPhotos: photos && photos.length > 0 ? photos : null });
    } catch {
      // Keep whatever is on screen (usually the Gallery or built-in wall).
    }
  },

  /**
   * The chips above the product grid on /collections.
   *
   * `null` (never saved, or a failed read) leaves Collections on the built-in
   * rail, so a settings outage never empties the filter bar.
   */
  fetchCollectionFilters: async () => {
    try {
      const { data, error } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", COLLECTION_FILTERS_SETTING_KEY)
        .maybeSingle();

      if (error) throw error;
      set({ collectionFilters: parseCollectionFilters(data?.value) });
    } catch {
      // Keep the built-in rail.
    }
  },

  /**
   * The price for one wilaya, or null when we do not know it.
   * `deliveryType` is 'domicile' (to the door) or 'bureau' (stop desk).
   */
  feeForWilaya: (code, deliveryType = "domicile") => {
    const wanted = normalizeWilayaCode(code);
    if (!wanted || wanted === "00") return null;

    const fromDb = get().zones.find((z) => z.code === wanted);
    if (fromDb) {
      return deliveryType === "bureau" ? fromDb.deskPrice : fromDb.price;
    }

    const fallback = FALLBACK_ZONES.find((z) => z.code === wanted);
    if (!fallback) return null;
    return deliveryType === "bureau" ? fallback.deskPrice : fallback.price;
  },

  /**
   * The same three-mode answer the checkout and the place_order() RPC use.
   * `null` means "not known yet" (for example, no wilaya chosen).
   */
  shippingFor: ({
    mode,
    wilayaCode,
    reghaiaZone,
    subtotal = 0,
    deliveryType = "domicile",
  } = {}) => {
    if (!mode) return null;

    if (mode === DELIVERY_MODES.UNIVERSITY) return 0;

    if (mode === DELIVERY_MODES.REGHAIA) {
      return reghaiaZone === "outskirts" ? get().reghaiaOutskirts : 0;
    }

    if (mode === DELIVERY_MODES.WILAYA) {
      const fee = get().feeForWilaya(wilayaCode, deliveryType);
      if (fee === null) return null;

      const freeOver = get().freeDeliveryOver;
      if (freeOver > 0 && Number(subtotal) >= freeOver) return 0;
      return fee;
    }

    return null;
  },
}));

export default useSettingsStore;
