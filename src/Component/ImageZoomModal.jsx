import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import useTranslation from "../i18n/useTranslation";

function ImageZoomModal({ isOpen, onClose, src, alt }) {
  const { t } = useTranslation();
  // The zoom covers the page, so Escape must close it.
  useEffect(() => {
    if (!isOpen) return undefined;

    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);

    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          role="dialog"
          aria-modal="true"
          aria-label={alt || "Zoomed image"}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 md:p-10"
          onClick={onClose}
        >
          <motion.button
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute top-6 end-6 text-white/80 hover:text-white transition-colors z-10"
            aria-label={t("zoom_close")}
          >
            <span className="material-symbols-outlined text-3xl" aria-hidden="true">close</span>
          </motion.button>

          <motion.img
            src={src}
            alt={alt}
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.85, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="max-w-full max-h-full object-contain rounded-lg select-none"
            draggable={false}
            onClick={(e) => e.stopPropagation()}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default ImageZoomModal;
