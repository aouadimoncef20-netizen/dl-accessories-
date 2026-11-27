import { useCallback, useEffect, useRef, useState } from "react";
import supabase from "../lib/supabase";
import { useToast } from "../Contexts/ToastContext";
import { isSafeImageUrl } from "../Data/photoList";

/*
 * The photo lists the home page shows — the Instagram strip and the
 * Inspiration wall — are ordered lists saved in `store_settings` (the same
 * table the delivery prices use, so nothing new has to be created in
 * Supabase). They were compiled into the site once, which meant changing a
 * photograph needed a rebuild.
 *
 * Both lists behave identically: add by upload or by pasted address, describe,
 * reorder, remove, save. This component is that behaviour, once; the two
 * admin tabs are thin wrappers that supply the setting key, the built-in
 * photographs, the parser and their own wording.
 */

const DEFAULTS = {
  title: "Photos",
  intro: "",
  loadingText: "Loading photos…",
  addHeading: "Add a photo",
  uploadLabel: "Upload image",
  uploadingLabel: "Uploading…",
  urlPlaceholder: "Paste an image URL (https://…)",
  addLabel: "Add",
  listLabel: "Photos",
  emptyText: "No photos yet.",
  saveLabel: "Save photos",
  builtInLabel: "Use built-in photos",
  builtInSavedMessage: "Back to the built-in photos",
  builtInNotice: "",
  dirtyText:
    "You have unsaved changes — the home page still shows the last saved photos.",
  altPlaceholder: "Describe the photo",
  storageFolder: "photos",
  tableMissingTitle: "Shop settings aren't in the database yet.",
  tableMissingText:
    "Run SUPABASE_UPGRADE.sql in the Supabase SQL editor. Until then the home page keeps showing the photos the site was built with.",
  maxEmbedBytes: 200 * 1024,
  embedNotice: "Photo embedded — run SUPABASE_MIGRATION.sql for proper uploads",
  savedMessage: (count) => `${count} photo${count === 1 ? "" : "s"} saved`,
};

export default function PhotoListManager({
  settingKey,
  builtInPhotos,
  parse,
  refresh,
  copy: overrides,
}) {
  const copy = { ...DEFAULTS, ...overrides };
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [photos, setPhotos] = useState(builtInPhotos);
  // `null` means "never saved" — the built-in photographs are what shows.
  const [saved, setSaved] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [tableMissing, setTableMissing] = useState(false);
  const [urlInput, setUrlInput] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", settingKey)
        .maybeSingle();

      if (error) throw error;

      const stored = parse(data?.value);
      setSaved(stored);
      setPhotos(stored ?? builtInPhotos);
      setTableMissing(false);
    } catch (err) {
      const message = String(err?.message || err);
      if (/does not exist|schema cache|relation/i.test(message)) {
        setTableMissing(true);
      } else {
        toast.error(`Couldn't load these photos: ${message}`);
      }
      setSaved(null);
      setPhotos(builtInPhotos);
    } finally {
      setLoading(false);
    }
  }, [builtInPhotos, parse, settingKey, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const current = saved ?? builtInPhotos;
  const dirty =
    photos.length !== current.length ||
    photos.some((p, i) => p.url !== current[i]?.url || p.alt !== current[i]?.alt);

  const addPhoto = (photo) => {
    setPhotos((list) => [...list, photo]);
  };

  const addUrl = () => {
    const url = urlInput.trim();
    if (!url) return;
    if (!isSafeImageUrl(url)) {
      toast.error("Paste an image address that starts with https://");
      return;
    }
    addPhoto({ url, alt: "" });
    setUrlInput("");
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!/^image\//.test(file.type)) {
      toast.error("Choose an image file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5MB");
      return;
    }

    setUploading(true);

    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
      const path = `${copy.storageFolder}/${Date.now()}-${safeName}`;
      const { error } = await supabase.storage
        .from("product-images")
        .upload(path, file, { upsert: true });

      if (!error) {
        const { data } = supabase.storage.from("product-images").getPublicUrl(path);
        if (data?.publicUrl) {
          addPhoto({ url: data.publicUrl, alt: "" });
          toast.success("Photo uploaded");
          setUploading(false);
          return;
        }
      }

      if (error) {
        toast.error(
          /bucket not found/i.test(error.message)
            ? "Storage not set up — run SUPABASE_MIGRATION.sql, or paste an image URL."
            : `Upload failed: ${error.message}`
        );
        setUploading(false);
        return;
      }
    } catch (err) {
      toast.error(`Upload failed: ${err?.message || err}`);
      setUploading(false);
      return;
    }

    // Storage answered but gave back no public URL — the list is small, so an
    // embedded picture is fine here (unlike a product row, it is not repeated
    // on every card).
    if (file.size > copy.maxEmbedBytes) {
      toast.error("Upload failed — run SUPABASE_MIGRATION.sql, or paste an image URL.");
      setUploading(false);
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      addPhoto({ url: event.target.result, alt: "" });
      toast.info(copy.embedNotice);
      setUploading(false);
    };
    reader.onerror = () => {
      toast.error("Could not read that image file");
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const move = (index, delta) => {
    setPhotos((list) => {
      const next = [...list];
      const target = index + delta;
      if (target < 0 || target >= next.length) return list;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const remove = (index) => {
    setPhotos((list) => list.filter((_, i) => i !== index));
  };

  const setAlt = (index, value) => {
    setPhotos((list) => list.map((p, i) => (i === index ? { ...p, alt: value } : p)));
  };

  const write = async (list, message) => {
    setSaving(true);
    try {
      const { error } = await supabase.from("store_settings").upsert(
        {
          key: settingKey,
          value: list === null ? "" : JSON.stringify(list),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );
      if (error) throw error;

      setSaved(list);
      setPhotos(list ?? builtInPhotos);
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
        <p className="font-body-md text-secondary">{copy.loadingText}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg mb-1">
          {copy.title}
        </h1>
        <p className="font-body-md text-secondary">{copy.intro}</p>
      </div>

      {tableMissing && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-300/60 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800/50 p-5 text-sm text-amber-900 dark:text-amber-200"
        >
          <p className="font-semibold mb-1">{copy.tableMissingTitle}</p>
          <p>{copy.tableMissingText}</p>
        </div>
      )}

      {saved === null && !tableMissing && copy.builtInNotice && (
        <div className="rounded-2xl border border-outline-variant/30 bg-surface-container-low p-4 text-sm text-secondary">
          {copy.builtInNotice}
        </div>
      )}

      {/* ── Add a photo ── */}
      <div className="bg-surface rounded-2xl p-5 md:p-6 soft-glow space-y-4">
        <h2 className="font-headline-sm text-headline-sm">{copy.addHeading}</h2>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            className="hidden"
            onChange={handleUpload}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || tableMissing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-outline-variant/40 px-5 py-3 font-label-md text-secondary transition-colors hover:border-primary/50 hover:bg-primary-container/5 disabled:opacity-50"
          >
            {uploading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            ) : (
              <span className="material-symbols-outlined text-[20px] text-primary">cloud_upload</span>
            )}
            {uploading ? copy.uploadingLabel : copy.uploadLabel}
          </button>

          <div className="flex flex-1 gap-2">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addUrl();
                }
              }}
              placeholder={copy.urlPlaceholder}
              aria-label="Image URL"
              className="form-input w-full font-body-md"
            />
            <button
              type="button"
              onClick={addUrl}
              disabled={tableMissing}
              className="shrink-0 rounded-xl bg-surface-container px-5 py-3 font-label-md text-on-surface transition-colors hover:bg-surface-container-high disabled:opacity-50"
            >
              {copy.addLabel}
            </button>
          </div>
        </div>
      </div>

      {/* ── The list ── */}
      <div className="bg-surface rounded-2xl p-5 md:p-6 soft-glow">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-headline-sm text-headline-sm">
            {copy.listLabel} ({photos.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => write(null, copy.builtInSavedMessage)}
              disabled={saving || saved === null || tableMissing}
              className="rounded-xl border border-outline-variant/40 px-4 py-2 text-sm font-semibold text-secondary transition-colors hover:bg-surface-container disabled:opacity-50"
            >
              {copy.builtInLabel}
            </button>
            <button
              type="button"
              onClick={() => write(photos, copy.savedMessage(photos.length))}
              disabled={saving || !dirty || tableMissing}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {saving && (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
              )}
              {copy.saveLabel}
            </button>
          </div>
        </div>

        {photos.length === 0 ? (
          <p className="py-10 text-center font-body-md text-secondary">
            {copy.emptyText}
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            {photos.map((photo, index) => (
              <div
                key={`${photo.url}-${index}`}
                className="overflow-hidden rounded-2xl border border-outline-variant/20 bg-surface-container-low"
              >
                <div className="relative aspect-square">
                  <img
                    src={photo.url}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      e.target.src = "/placeholder-product.svg";
                    }}
                  />
                  <span className="absolute start-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-label-sm uppercase tracking-wider text-white">
                    {index + 1}
                  </span>
                </div>
                <div className="space-y-2 p-2.5">
                  <input
                    type="text"
                    value={photo.alt}
                    onChange={(e) => setAlt(index, e.target.value)}
                    placeholder={copy.altPlaceholder}
                    aria-label={`Description for photo ${index + 1}`}
                    className="form-input w-full py-1.5 text-xs"
                  />
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => move(index, -1)}
                      disabled={index === 0}
                      aria-label={`Move photo ${index + 1} earlier`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-container transition-colors hover:bg-surface-container-high disabled:opacity-40"
                    >
                      <span className="material-symbols-outlined text-[16px] rtl:rotate-180">arrow_back</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => move(index, 1)}
                      disabled={index === photos.length - 1}
                      aria-label={`Move photo ${index + 1} later`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-container transition-colors hover:bg-surface-container-high disabled:opacity-40"
                    >
                      <span className="material-symbols-outlined text-[16px] rtl:rotate-180">arrow_forward</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      aria-label={`Remove photo ${index + 1}`}
                      className="ms-auto flex h-8 w-8 items-center justify-center rounded-lg bg-error/5 text-error transition-colors hover:bg-error/10"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {dirty && (
          <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
            {copy.dirtyText}
          </p>
        )}
      </div>
    </div>
  );
}
