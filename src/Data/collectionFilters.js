// The chips above the product grid on /collections.
//
// They used to be a list compiled into Collections.jsx, so hiding a category
// the shop does not stock meant a rebuild. The list is saved in
// `store_settings` now and edited in Admin → Collections; this file holds the
// built-in order that shows until the shop saves its own.

export const COLLECTION_FILTERS_SETTING_KEY = "collection_filters";

/**
 * Every chip the shop can choose from, in the order the site shipped with.
 *
 * "Promo", "Packs" and "Best Sellers" are not categories — they cut across all
 * of them (see SPECIAL_FILTERS in Collections.jsx). They are offered here
 * because they are chips on the same rail.
 */
export const BUILT_IN_COLLECTION_FILTERS = [
  "All",
  "Promo",
  "Packs",
  "Best Sellers",
  "Watches",
  "Jewelry",
  "Bracelets",
  "Rings",
  "Earrings",
  "Necklaces",
  "Nails",
  "Lashes",
  "Bags",
  "Sunglasses",
  "Scarves",
  "Belts",
  "Wallets",
  "Accessories",
];

// Kept separate from the photo lists: a chip is a label, not a picture, and
// borrowing the photo reader's `{ url, alt }` shape would be misleading.
function readArray(value) {
  if (value === null || value === undefined || value === "") return null;

  let parsed = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      return null;
    }
  }
  return Array.isArray(parsed) ? parsed : null;
}

/**
 * Read the saved rail. Returns `null` when the shop has never chosen chips (so
 * the built-in order shows), and a list otherwise.
 *
 * "All" is always first: without it a visitor who lands on a category page has
 * no chip that takes them back to the whole catalogue. The saved list is also
 * de-duplicated case-insensitively, since `/collections?cat=watches` matches
 * "Watches" regardless of how it was typed.
 */
export function parseCollectionFilters(value) {
  const raw = readArray(value);
  if (raw === null) return null;

  const seen = new Set();
  const kept = [];
  for (const entry of raw) {
    const label = String(entry ?? "").trim();
    if (!label || label.length > 40) continue;
    const key = label.toLowerCase();
    if (key === "all" || seen.has(key)) continue;
    seen.add(key);
    kept.push(label);
  }

  return ["All", ...kept];
}
