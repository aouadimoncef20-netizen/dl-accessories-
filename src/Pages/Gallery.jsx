import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PageTransition from "../Component/PageTransition";
import SEO from "../Component/SEO";
import ScrollReveal from "../Component/ScrollReveal";
import useTranslation from "../i18n/useTranslation";
import { useToast } from "../Contexts/ToastContext";
import supabase from "../lib/supabase";

/*
 * The six photographs below are the fallback: they are what the page shows
 * while the database answers, and what it keeps showing if the gallery has
 * not been set up yet (or the network is down). The shop's own images live in
 * `gallery_images` and are managed from Admin → Gallery.
 */
const galleryData = [
  { title: "The Morning Glow", desc: "Capturing the soft transition of light at dawn, where golden accessories meet delicate skin.", category: "Collection 01", image: "https://lh3.googleusercontent.com/aida-public/AB6AXuC0fdVuaWHrMYmk9n0WEFAviDMkQNrKUBWgqh28DdGj_7NovCkd4wuIRGYyULhO1fee3AoaC-GOQw1H7p1sfhBN_dBfvCUW6NkpGXI8gtmL9onBbYPPcVmm5XH2UV_cGc-KCSVKAqOtWx2x5VBCQ3BvR9wdABPl1UdFzqlAsvhFjp7rUuYYF6pFY631OoSaP-yzN6hKAkLwr0AbXtd0uC_dnDd4KBTyXoSz6fIrn66WOHIgpmpN7_tB" },
  { title: "Precision", desc: "A study in horological excellence. Minimalist design meets Swiss-inspired engineering.", category: "Watches", image: "https://lh3.googleusercontent.com/aida-public/AB6AXuCn31R8u_ygpvxbF9yi0c37Gt1xeUMZ1JyXhLQZHcsD3a81A6Zl0LH9KZykV-FYRkRTq7HVy3bjxImdzRce8dPubbV74g-CAK_9-bqctS8D3cEfHdoTx-4Yrg7r9bj55JJ7KVGfl0FpWXfgcBiQiUYKBKgp55H3PKz48ga5KgnrAv5-yEjpQaDn4K0_8ne440Fdn61eJ2jEwELL2pudel1Q_vpXwsLkV6E6FIdSyyJfIzkqVv4KNc7c" },
  { title: "Vanity Details", desc: "The quiet moments of preparation. A curated space for reflection and adornment.", category: "Lifestyle", image: "https://lh3.googleusercontent.com/aida-public/AB6AXuBHQ_8SKZFP_-1axnUzjZ9oyTS8RGXSZLeNYNvX_Syb80Jom7vHzXBrUNrBlu40Tg91MpkHipboQCGKC6nGpdHK-NRur7jBaJEhDs2J7MP451J5rIlNOKotZiw7wLkeWpRQ1K_rUsf09vtrDIJxHlUgnk873kbWLgCXwtEqPgvywGMPeGOipEzTwejF9A_UAmewnDt8669JNeBL6v4xta0qJJm8M7fDINd7iFmLsRXRD47L-uaGwfNd" },
  { title: "Silk & Gold", desc: "A tactile exploration of premium materials. Silk and 18k gold in perfect harmony.", category: "Editorial", image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAVr3H3-xtjVcouO-I3J6e54gD2P4UUnDOz2-jHuaELwdonqzJQfZfmk2EFHNGjvniJAwYFYd6WiMhwpVIWQT540E040eyW4AyATRUeKfVL0N614f3ETf51aoZqs5O7YxF7lUCaIVOf3U8iPjNxVvj7_7aB6aJBdr8YqyYDzakqLfDcaj8TAG4Xeug6AuUVv5UUEznMFBOmtZfpxcJu6uW4M9pi0a3CKZ3MM4Ewh4fazsikdTDVpOvx" },
  { title: "Art of Lashes", desc: "Defining beauty through precision. Our tools are designed for professional results at home.", category: "Beauty", image: "https://lh3.googleusercontent.com/aida-public/AB6AXuBKDHGyjeyoG12YBdsW2FEER2DMrGaYJz48bhsPNTHEMrWHwXCWNnU08ODTpxFFSxohBU_06aw2DR_8cdr9asDZBpJjTZe6xDO0bcVNHAujz1x84CKXhLGWu3QBXl5u5QdvDgQzEmZYW62V2RqP4-PXcnTRSkCB_ng-VHeKRSVgtwsqnPvPafumJ9NIRcTB3oaVidemLcFZ9s3vAGMDh2vV0RIXbfksriFv-pnvGqaZoYdinnitpL7H" },
  { title: "City Wander", desc: "Effortless luxury for the modern nomad. Accessories that move with you.", category: "Outerwear", image: "https://lh3.googleusercontent.com/aida-public/AB6AXuBvTFUvj9XlSb8gywEbJvKr6NDpGbN4ea-8kfrZQTBgi7QMoDssLHXHtbr_FEGuEvId1nfK1nxaWJJAQQ38BZjqIEMcASSiBOdDVqtAeRL9Ety-4J69cmaHHjLAEncSXd0O4PocCs3oZguOnP7w86v9PKhtcDstFF0Qg0St0bgL7gE47URfUC-w4DdtulAwmHA0dWIhzctUiJlLRwKOs4vB4cC5tePJlRvfw8T61z_whgDfd1TbA_06" },
];

function Gallery() {
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [images, setImages] = useState(galleryData);
  const { t } = useTranslation();
  const toast = useToast();
  const openLightbox = (index) => setLightboxIndex(index);
  const closeLightbox = () => setLightboxIndex(null);

  // The lightbox covers the page, so Escape has to close it — otherwise the
  // only way out is the small close button.
  useEffect(() => {
    if (lightboxIndex === null) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setLightboxIndex(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [lightboxIndex]);

  // Sharing a photograph — the heart here used to be a button with no handler
  // on something that is not a product and cannot be saved.
  const shareImage = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success(t("share_copied"));
    } catch (err) {
      if (err?.name === "AbortError") return;
      toast.error(t("share_failed"));
    }
  };

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        const { data, error } = await supabase
          .from("gallery_images")
          .select("title, description, category, image_url, sort_order")
          .eq("active", true)
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: false });

        if (error) throw error;
        if (!alive || !Array.isArray(data) || data.length === 0) return;

        setImages(
          data
            .filter((row) => row.image_url)
            .map((row) => ({
              title: row.title || "",
              desc: row.description || "",
              category: row.category || "",
              image: row.image_url,
            }))
        );
      } catch {
        // Keep the built-in photographs — a gallery outage must not leave the
        // page empty.
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  // The lightbox index belongs to the old list if the database answer
  // replaced it while a photo was open.
  const current = lightboxIndex !== null ? images[lightboxIndex] : null;

  return (
    <>
      <PageTransition>
      <main className="pt-32 pb-section-gap overflow-x-hidden">
        <SEO title={t("nav_gallery")} description={t("gallery_desc")} />
        <header className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto mb-20">
          <div className="max-w-2xl">
            <ScrollReveal>
              <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg mb-6 leading-tight">
                {t("gallery_title_1")} <br />
                <span className="italic font-normal">{t("gallery_title_2")}</span>
              </h1>
            </ScrollReveal>
            <ScrollReveal delay={0.15}>
              <p className="font-body-lg text-body-lg text-on-surface-variant max-w-xl">{t("gallery_desc")}</p>
            </ScrollReveal>
          </div>
        </header>

        <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
          <div className="masonry-grid">
            {images.map((item, index) => (
              <ScrollReveal key={index} delay={index * 0.1} direction="up" distance={30} className="masonry-item">
              <div className="gallery-item group cursor-pointer" onClick={() => openLightbox(index)}>
                <div className="relative overflow-hidden bg-surface-container-low rounded-lg custom-shadow">
                  <img className="w-full h-auto object-cover transform scale-100 group-hover:scale-105 transition-transform duration-700" src={item.image} alt={item.title} />
                  <div className="gallery-overlay absolute inset-0 bg-primary/10 opacity-0 transition-opacity duration-500 flex flex-col justify-end p-8">
                    <span className="font-label-md text-label-md text-white tracking-widest uppercase">{item.title}</span>
                  </div>
                </div>
                <div className="mt-4 px-2">
                  <p className="font-label-sm text-label-sm text-outline tracking-wider uppercase">{item.category}</p>
                </div>
              </div>
              </ScrollReveal>
            ))}
          </div>
        </div>

        <section className="mt-section-gap bg-surface-container-low py-24 px-margin-mobile md:px-margin-desktop overflow-hidden">
          <div className="max-w-container-max mx-auto grid grid-cols-1 md:grid-cols-2 gap-gutter items-center">
            <ScrollReveal direction="left" distance={40}>
              <div className="relative">
                <div className="w-full aspect-[4/5] bg-surface overflow-hidden rounded-lg custom-shadow">
                  <img className="w-full h-full object-cover" alt="Editorial" src="https://lh3.googleusercontent.com/aida-public/AB6AXuD7J_FTr_jw7bsz2M1nDPQeo-HoI8kwOyMQSHgWA3b5mbhV2OyaeskmBwPhRY_qTcow79Uim-86786Su54vHWATyRbXqkkDMt7J2fZeMEwm5fALeQTqMGQePsJYGTIWH0sN-fyjidv8wFoI5MQ59FPORXLeiJc7ZlZ2lXG679Syrfgx2pAQlIeRpRyvjG-UrMxGIljPuCTK2g-IOQ3h_gQmnK_hDxf770tQo8QFuOCX11cImDN9AN4Z" />
                </div>
              </div>
            </ScrollReveal>
            <ScrollReveal direction="right" distance={40} delay={0.15}>
              <div className="md:ps-12">
                <h2 className="font-display-lg text-display-lg-mobile md:text-display-lg mb-8 leading-tight">
                  {t("gallery_cta_title_1")} <br />{t("gallery_cta_title_2")}
                </h2>
                <p className="font-body-lg text-body-lg text-on-surface-variant mb-12">{t("gallery_cta_desc")}</p>
                <Link to="/collections" className="inline-block px-10 py-4 bg-primary text-on-primary rounded-full font-label-md text-label-md hover:opacity-90 transition-all custom-shadow active:scale-95">
                  {t("gallery_cta_btn")}
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </section>
      </main>
      </PageTransition>

      {current && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.title || t("nav_gallery")}
          className="fixed inset-0 z-[100] bg-white/95 backdrop-blur-sm flex items-center justify-center p-4 md:p-8"
          onClick={closeLightbox}
        >
          <button
            type="button"
            aria-label={t("gallery_close")}
            className="absolute top-8 end-8 text-on-surface hover:opacity-50 transition-opacity z-10"
            onClick={closeLightbox}
          >
            <span className="material-symbols-outlined text-4xl" aria-hidden="true">close</span>
          </button>
          <div className="max-w-4xl w-full h-full flex flex-col md:flex-row items-center gap-6 md:gap-12 overflow-y-auto md:overflow-hidden py-8 md:py-12" onClick={(e) => e.stopPropagation()}>
            <div className="w-full md:w-2/3 h-full flex items-center justify-center">
              <img className="max-w-full max-h-full object-contain rounded-sm custom-shadow" src={current.image} alt={current.title} />
            </div>
            <div className="w-full md:w-1/3 text-start">
              <h3 className="font-headline-md text-headline-md mb-4 text-primary">{current.title}</h3>
              <p className="font-body-md text-body-md text-on-surface-variant mb-8">{current.desc}</p>
              <div className="flex items-center gap-4">
                <Link to="/collections" className="flex-1 px-8 py-3 bg-primary text-on-primary rounded-full font-label-md text-label-md text-center">
                  {t("gallery_shop_item")}
                </Link>
                <button
                  type="button"
                  onClick={shareImage}
                  aria-label={t("share")}
                  className="p-3 border border-outline-variant rounded-full hover:bg-surface-container transition-colors"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">share</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Gallery;
