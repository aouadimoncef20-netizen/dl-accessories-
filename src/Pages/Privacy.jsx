import SEO from "../Component/SEO";
import useTranslation from "../i18n/useTranslation";

const SUPPORT_EMAIL = "dl.accessoires@gmail.com";

function Privacy() {
  const { t } = useTranslation();
  const [contactLead] = t("privacy_contact_body").split("{email}");

  return (
    <div className="pt-32 pb-section-gap px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
      <SEO title={t("privacy_seo_title")} description={t("privacy_seo_desc")} />
      <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg mb-8">{t("privacy_title")}</h1>
      <div className="prose prose-gray max-w-3xl font-body-md text-secondary space-y-6">
        <p>{t("privacy_updated")}</p>
        <h2 className="font-headline-sm text-on-surface mt-8">{t("privacy_collect_title")}</h2>
        <p>{t("privacy_collect_body")}</p>
        <h2 className="font-headline-sm text-on-surface mt-8">{t("privacy_use_title")}</h2>
        <p>{t("privacy_use_body")}</p>
        <h2 className="font-headline-sm text-on-surface mt-8">{t("privacy_protect_title")}</h2>
        <p>{t("privacy_protect_body")}</p>
        <h2 className="font-headline-sm text-on-surface mt-8">{t("privacy_contact_title")}</h2>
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

export default Privacy;
