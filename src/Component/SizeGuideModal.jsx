import { useEffect } from "react";
import useTranslation from "../i18n/useTranslation";

function SizeGuideModal({ isOpen, onClose }) {
  const { t } = useTranslation();

  // A modal that covers the page has to answer Escape, or a keyboard user is
  // stuck behind it.
  useEffect(() => {
    if (!isOpen) return undefined;

    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);

    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizes = [
    { size: "4", mm: "14.8mm", guide: t("size_guide_tiny") },
    { size: "5", mm: "15.7mm", guide: t("size_guide_small") },
    { size: "6", mm: "16.5mm", guide: t("size_guide_average_slim") },
    { size: "7", mm: "17.3mm", guide: t("size_guide_average") },
    { size: "8", mm: "18.1mm", guide: t("size_guide_large") },
  ];

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/30 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t("size_guide_title")}
    >
      <div
        className="bg-surface rounded-3xl p-8 md:p-12 max-w-lg w-full max-h-[80vh] overflow-y-auto custom-scrollbar shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-8">
          <h2 className="font-headline-md text-headline-md">{t("size_guide_title")}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("size_guide_close")}
            className="w-10 h-10 flex items-center justify-center hover:bg-surface-container rounded-full transition-colors"
          >
            <span className="material-symbols-outlined" aria-hidden="true">close</span>
          </button>
        </div>

        <div className="space-y-8">
          <div>
            <h3 className="font-label-md uppercase tracking-widest mb-4">{t("size_guide_standard")}</h3>
            <div className="grid grid-cols-2 gap-3">
              {sizes.map((s) => (
                <div key={s.size} className="bg-surface-container-low rounded-xl p-4 text-center">
                  <p className="font-display-lg text-display-lg-mobile text-primary">{s.size}</p>
                  <p className="font-label-sm text-secondary" dir="ltr">{s.mm}</p>
                  <p className="text-label-sm text-on-surface-variant mt-1">{s.guide}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-primary-container/20 rounded-xl p-6">
            <h3 className="font-label-md uppercase tracking-widest mb-2 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary" aria-hidden="true">lightbulb</span>
              {t("size_guide_how")}
            </h3>
            <ol className="space-y-2 font-body-md text-secondary list-decimal list-inside">
              <li>{t("size_guide_step_1")}</li>
              <li>{t("size_guide_step_2")}</li>
              <li>{t("size_guide_step_3")}</li>
              <li>{t("size_guide_step_4")}</li>
            </ol>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-4 bg-primary text-on-primary rounded-full font-label-md uppercase tracking-widest hover:opacity-90 transition-opacity"
          >
            {t("size_guide_got_it")}
          </button>
        </div>
      </div>
    </div>
  );
}

export default SizeGuideModal;
