// Shared by every photo list the shop edits in the dashboard — the Instagram
// strip and the home page Mood Board.
//
// There is one copy of the URL rule on purpose: two copies of a sanitising
// check drift apart, and this one decides what is allowed into an <img src>.

/**
 * A photo URL is only ever shown in an <img src>. Anything that is not a web
 * address, a path on this site, or an embedded picture is dropped rather than
 * written into the page — `javascript:` and friends have no business in a
 * value that round-trips through the database.
 */
export function isSafeImageUrl(url) {
  return (
    typeof url === "string" &&
    /^(https?:\/\/|\/|data:image\/)/i.test(url.trim())
  );
}

/**
 * Read a saved list. Returns `null` when the shop has never chosen photos (so
 * the built-in set shows), and an array — possibly empty — when it has.
 * Accepts both `{ url, alt }` objects and the bare strings an older row might
 * hold.
 *
 * `defaultAlt(index)` supplies the description for a photo saved without one.
 */
export function parsePhotoList(value, defaultAlt) {
  if (value === null || value === undefined || value === "") return null;

  let parsed = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(parsed)) return null;

  return parsed
    .map((photo, index) => {
      const url = typeof photo === "string" ? photo : String(photo?.url || "");
      const alt =
        typeof photo === "object" && photo?.alt
          ? String(photo.alt)
          : defaultAlt(index);
      return { url: url.trim(), alt: alt.trim() };
    })
    .filter((photo) => isSafeImageUrl(photo.url));
}
