import { useCallback, useEffect, useMemo, useState } from "react";
import supabase from "../lib/supabase";
import useSettingsStore from "../stores/settingsStore";
import { useToast } from "../Contexts/ToastContext";
import {
  BUILT_IN_COLLECTION_FILTERS,
  COLLECTION_FILTERS_SETTING_KEY,
  parseCollectionFilters,
} from "../Data/collectionFilters";

/*
 * Admin → Collections. The chips above the product grid on /collections are a
 * saved list: this screen decides which of them exist, and in what order.
 *
 * Hiding a chip does not delete a category or touch a product — it only takes
 * the button off the rail. A visitor can still reach that category from a
 * category tile or a link; they just cannot pick it here.
 *
 * "All" is pinned first and cannot be hidden: it is the only way back to the
 * whole catalogue from a category page.
 */

const keyOf = (label) => String(label).trim().toLowerCase();

export default function CollectionFiltersManager() {
  const toast = useToast();
  const refresh = useSettingsStore((s) => s.fetchCollectionFilters);

  const [shown, setShown] = useState(BUILT_IN_COLLECTION_FILTERS);
  // `null` means "never saved" — the built-in rail is what is live.
  const [saved, setSaved] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tableMissing, setTableMissing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", COLLECTION_FILTERS_SETTING_KEY)
        .maybeSingle();

      if (error) throw error;

      const stored = parseCollectionFilters(data?.value);
      setSaved(stored);
      setShown(stored ?? BUILT_IN_COLLECTION_FILTERS);
      setTableMissing(false);
    } catch (err) {
      const message = String(err?.message || err);
      if (/does not exist|schema cache|relation/i.test(message)) {
        setTableMissing(true);
      } else {
        toast.error(`Couldn't load the categories: ${message}`);
      }
      setSaved(null);
      setShown(BUILT_IN_COLLECTION_FILTERS);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const current = saved ?? BUILT_IN_COLLECTION_FILTERS;
  const dirty =
    shown.length !== current.length || shown.some((label, i) => label !== current[i]);

  // Everything the shop can put on the rail: the categories the site shipped
  // with, whatever is saved now, and anything already on the rail.
  const pool = useMemo(() => {
    const seen = new Set();
    const labels = [];
    for (const label of [...BUILT_IN_COLLECTION_FILTERS, ...(saved || []), ...shown]) {
      const key = keyOf(label);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      labels.push(String(label).trim());
    }
    return labels;
  }, [saved, shown]);

  const hidden = pool.filter(
    (label) => keyOf(label) !== "all" && !shown.some((s) => keyOf(s) === keyOf(label))
  );

  const move = (index, delta) => {
    setShown((list) => {
      const target = index + delta;
      // The first chip is always "All", and nothing may take its place.
      if (index < 1 || target < 1 || target >= list.length) return list;
      const next = [...list];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const hide = (index) => {
    if (index < 1) return;
    setShown((list) => list.filter((_, i) => i !== index));
  };

  const show = (label) => {
    setShown((list) => [...list, label]);
  };

  const write = async (list, message) => {
    setSaving(true);
    try {
      const { error } = await supabase.from("store_settings").upsert(
        {
          key: COLLECTION_FILTERS_SETTING_KEY,
          value: list === null ? "" : JSON.stringify(list),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );
      if (error) throw error;

      setSaved(list);
      setShown(list ?? BUILT_IN_COLLECTION_FILTERS);
      await refresh();
      toast.success(message);
    } catch (err) {
      toast.error(`Couldn't save: ${String(err?.message || err)}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="font-body-md text-secondary">Loading the categories…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg mb-1">
          Collections
        </h1>
        <p className="font-body-md text-secondary">
          The filter buttons above the product grid on the Collections page.
          Hide a category you don’t sell and it disappears from the shop; move
          one up and it appears first. No product is changed either way.
        </p>
      </div>

      {tableMissing && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-300/60 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800/50 p-5 text-sm text-amber-900 dark:text-amber-200"
        >
          <p className="font-semibold mb-1">Shop settings aren't in the database yet.</p>
          <p>
            Run <code className="font-mono">SUPABASE_UPGRADE.sql</code> in the
            Supabase SQL editor. Until then the Collections page keeps the
            buttons the site was built with.
          </p>
        </div>
      )}

      {saved === null && !tableMissing && (
        <div className="rounded-2xl border border-outline-variant/30 bg-surface-container-low p-4 text-sm text-secondary">
          The page is showing the buttons the site was built with. Hide or
          reorder them and press{" "}
          <span className="font-semibold text-on-surface">Save buttons</span> to
          use your own.
        </div>
      )}

      {/* ── What the shop shows ── */}
      <div className="bg-surface rounded-2xl p-5 md:p-6 soft-glow">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-headline-sm text-headline-sm">
            Shown on the Collections page ({shown.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => write(null, "Back to the buttons the site was built with")}
              disabled={saving || saved === null || tableMissing}
              className="rounded-xl border border-outline-variant/40 px-4 py-2 text-sm font-semibold text-secondary transition-colors hover:bg-surface-container disabled:opacity-50"
            >
              Restore the default buttons
            </button>
            <button
              type="button"
              onClick={() =>
                write(
                  shown,
                  `${shown.length} button${shown.length === 1 ? "" : "s"} saved`
                )
              }
              disabled={saving || !dirty || tableMissing}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {saving && (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
              )}
              Save buttons
            </button>
          </div>
        </div>

        <ol className="space-y-2">
          {shown.map((label, index) => (
            <li
              key={`${label}-${index}`}
              className="flex items-center gap-3 rounded-xl border border-outline-variant/20 bg-surface-container-low px-3 py-2.5"
            >
              <span className="w-6 shrink-0 text-center font-label-sm text-secondary">
                {index + 1}
              </span>
              <span className="flex-1 truncate font-body-md text-on-surface">
                {label}
              </span>

              {index === 0 ? (
                <span className="text-xs text-secondary">Always shown</span>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 1}
                    aria-label={`Move ${label} earlier`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-container transition-colors hover:bg-surface-container-high disabled:opacity-40"
                  >
                    <span className="material-symbols-outlined text-[16px]">arrow_upward</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === shown.length - 1}
                    aria-label={`Move ${label} later`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-container transition-colors hover:bg-surface-container-high disabled:opacity-40"
                  >
                    <span className="material-symbols-outlined text-[16px]">arrow_downward</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => hide(index)}
                    aria-label={`Hide ${label}`}
                    className="flex h-8 items-center justify-center gap-1 rounded-lg bg-error/5 px-3 text-xs font-semibold text-error transition-colors hover:bg-error/10"
                  >
                    <span className="material-symbols-outlined text-[16px]">visibility_off</span>
                    Hide
                  </button>
                </>
              )}
            </li>
          ))}
        </ol>

        {dirty && (
          <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
            You have unsaved changes — the shop still shows the last saved
            buttons.
          </p>
        )}
      </div>

      {/* ── What it could show ── */}
      <div className="bg-surface rounded-2xl p-5 md:p-6 soft-glow">
        <h2 className="font-headline-sm text-headline-sm mb-1">
          Not shown ({hidden.length})
        </h2>
        <p className="mb-4 text-sm text-secondary">
          These categories still exist and still hold their products — they just
          have no button on the Collections page.
        </p>

        {hidden.length === 0 ? (
          <p className="py-6 text-center font-body-md text-secondary">
            Every category is on the page.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {hidden.map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => show(label)}
                className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant/50 px-4 py-2 font-label-sm uppercase tracking-[0.14em] text-on-surface-variant transition-colors hover:border-primary/50 hover:text-primary"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
