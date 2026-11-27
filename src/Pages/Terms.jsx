import SEO from "../Component/SEO";
import useTranslation from "../i18n/useTranslation";

const SUPPORT_EMAIL = "dl.accessoires@gmail.com";

function Terms() {
  const { t } = useTranslation();
  const [contactLead] = t("terms_contact_body").split("{email}");

  return (
    <div className="pt-32 pb-section-gap px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
      <SEO title={t("terms_seo_title")} description={t("terms_seo_desc")} />
      <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg mb-8">{t("terms_title")}</h1>
      <div className="prose prose-gray max-w-3xl font-body-md text-secondary space-y-6">
        <p>{t("terms_updated")}</p>
        <h2 className="font-headline-sm text-on-surface mt-8">{t("terms_general_title")}</h2>
        <p>{t("terms_general_body")}</p>
        <h2 className="font-headline-sm text-on-surface mt-8">{t("terms_products_title")}</h2>
        <p>{t("terms_products_body")}</p>
        <h2 className="font-headline-sm text-on-surface mt-8">{t("terms_orders_title")}</h2>
        <p>{t("terms_orders_body")}</p>
        <h2 className="font-headline-sm text-on-surface mt-8">{t("terms_ip_title")}</h2>
        <p>{t("terms_ip_body")}</p>
        <h2 className="font-headline-sm text-on-surface mt-8">{t("terms_contact_title")}</h2>
        <p>
          {contactLead}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="text-primary underline" dir="ltr">
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </div>
    </div>
  );
}

export default Terms;
