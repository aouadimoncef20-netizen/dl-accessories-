/**
 * PostgREST reports a refused UPDATE or DELETE as success.
 *
 * A row-level security policy does not raise an error when it filters a row
 * away — the statement simply matches nothing. So `delete().eq("id", x)` on a
 * row the policy hides answers `{ data: null, error: null }`, and the dashboard
 * cheerfully toasts "removed" while the row is still in the database.
 *
 * Asking for the touched rows back (`.select("id")`) is what makes the
 * database tell the truth: an empty answer is the refusal.
 *
 *   const { data, error } = await supabase
 *     .from("coupons").delete().eq("code", code).select("code");
 *   if (error) throw error;
 *   requireWrote(data, "coupon");
 */

export const REFUSED_MESSAGE =
  "The database refused this change — nothing was saved. Sign in with your " +
  "Supabase admin account (zaki1@dlaccessories.com); the offline admin " +
  "password can look but not save.";

/**
 * Throws when a write touched no rows. `what` names the thing in the error so
 * the toast reads "The database refused this change: product".
 */
export function requireWrote(rows, what = "change") {
  if (Array.isArray(rows) && rows.length > 0) return rows;

  const err = new Error(REFUSED_MESSAGE);
  err.code = "refused";
  err.what = what;
  throw err;
}

/**
 * An UPDATE written with `.single()` on a row the policy hides comes back as
 * PGRST116 ("JSON object requested, multiple (or no) rows returned"). The
 * column-retry ladders in the product store treat every error as "this
 * database is old" — so without this check a refusal would be retried three
 * times and then surfaced as a JSON parsing message.
 */
export function isNoRowsError(error) {
  if (!error) return false;
  if (error.code === "PGRST116") return true;
  return /multiple \(or no\) rows|0 rows|no rows returned/i.test(
    String(error.message || "")
  );
}
